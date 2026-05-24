/**
 * Builds a large pool of geolocated “attack source” IPs from open blocklists.
 * Feodo alone is tiny (~5 entries); ET + FireHOL provide hundreds/thousands.
 *
 * Geolocation: ip-api.com batch (free, non-commercial — see README).
 */

const FEODO_URL =
  'https://feodotracker.abuse.ch/downloads/ipblocklist.json';
const ET_COMPROMISED_URL =
  'https://rules.emergingthreats.net/blockrules/compromised-ips.txt';
const FIREHOL_L1_URL =
  'https://raw.githubusercontent.com/firehol/blocklist-ipsets/master/firehol_level1.netset';

const IP_API_BATCH =
  'https://ip-api.com/batch?fields=status,countryCode,lat,lon,query';

export const SENSOR_TARGETS = [
  { country: 'US', latitude: 38.9072, longitude: -77.0369 },
  { country: 'US', latitude: 37.7749, longitude: -122.4194 },
  { country: 'US', latitude: 40.7128, longitude: -74.006 },
  { country: 'DE', latitude: 50.1109, longitude: 8.6821 },
  { country: 'GB', latitude: 51.5074, longitude: -0.1278 },
  { country: 'FR', latitude: 48.8566, longitude: 2.3522 },
  { country: 'NL', latitude: 52.3676, longitude: 4.9041 },
  { country: 'JP', latitude: 35.6762, longitude: 139.6503 },
  { country: 'SG', latitude: 1.3521, longitude: 103.8198 },
  { country: 'AU', latitude: -33.8688, longitude: 151.2093 },
  { country: 'BR', latitude: -23.5505, longitude: -46.6333 },
  { country: 'CA', latitude: 45.5017, longitude: -73.5673 },
  { country: 'IN', latitude: 19.076, longitude: 72.8777 },
  { country: 'KR', latitude: 37.5665, longitude: 126.978 },
  { country: 'IT', latitude: 41.9028, longitude: 12.4964 },
  { country: 'ES', latitude: 40.4168, longitude: -3.7038 },
  { country: 'PL', latitude: 52.2297, longitude: 21.0122 },
  { country: 'SE', latitude: 59.3293, longitude: 18.0686 },
];

const COUNTRY_CENTROIDS = {
  US: [39.8283, -98.5795],
  CN: [35.8617, 104.1954],
  RU: [61.524, 105.3188],
  DE: [51.1657, 10.4515],
  FR: [46.2276, 2.2137],
  GB: [55.3781, -3.436],
  BR: [-14.235, -51.9253],
  IN: [20.5937, 78.9629],
  NL: [52.1326, 5.2913],
  UA: [48.3794, 31.1656],
  KR: [35.9078, 127.7669],
  JP: [36.2048, 138.2529],
  VN: [14.0583, 108.2772],
  IR: [32.4279, 53.688],
  RO: [45.9432, 24.9668],
  PL: [51.9194, 19.1451],
  IT: [41.8719, 12.5674],
  ES: [40.4637, -3.7492],
  CA: [56.1304, -106.3468],
  AU: [-25.2744, 133.7751],
  CI: [7.54, -5.55],
  HK: [22.3193, 114.1694],
  TW: [23.6978, 120.9605],
  ID: [-0.7893, 113.9213],
  TR: [38.9637, 35.2433],
  MX: [23.6345, -102.5528],
};

let poolCache = { sources: [], fetchedAt: 0, feeds: [] };

function hashIp(ip) {
  let h = 0;
  for (let i = 0; i < ip.length; i++) h = (h * 31 + ip.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function centroidForCountry(code) {
  const c = COUNTRY_CENTROIDS[code?.toUpperCase()];
  if (!c) return null;
  return {
    country: code.toUpperCase(),
    latitude: c[0],
    longitude: c[1],
  };
}

function parseIpLine(line) {
  const t = line.trim();
  if (!t || t.startsWith('#')) return null;
  const ip = t.split('/')[0].trim();
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return null;
  if (ip.startsWith('0.') || ip.startsWith('127.') || ip.startsWith('255.')) {
    return null;
  }
  return ip;
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { Accept: 'text/plain,*/*' } });
  if (!res.ok) throw new Error(`${url} HTTP ${res.status}`);
  return res.text();
}

async function collectIps() {
  const feeds = [];
  const set = new Set();
  const countryHints = new Map();

  const add = (ip, countryHint) => {
    if (ip && !set.has(ip)) {
      set.add(ip);
      if (countryHint) countryHints.set(ip, countryHint);
    }
  };

  try {
    const feodo = await fetch(FEODO_URL).then((r) => r.json());
    for (const row of feodo) add(row.ip_address, row.country);
    feeds.push(`feodo:${feodo.length}`);
  } catch (e) {
    feeds.push(`feodo:error:${e.message}`);
  }

  try {
    const et = await fetchText(ET_COMPROMISED_URL);
    for (const line of et.split('\n')) {
      const ip = parseIpLine(line);
      if (ip) add(ip);
    }
    feeds.push('emergingthreats:compromised');
  } catch (e) {
    feeds.push(`et:error:${e.message}`);
  }

  try {
    const fh = await fetchText(FIREHOL_L1_URL);
    let n = 0;
    for (const line of fh.split('\n')) {
      const ip = parseIpLine(line);
      if (ip) {
        add(ip);
        n++;
        if (n >= 2500) break;
      }
    }
    feeds.push('firehol:level1');
  } catch (e) {
    feeds.push(`firehol:error:${e.message}`);
  }

  return { ips: [...set], feeds, countryHints };
}

async function geolocateBatch(ips) {
  const res = await fetch(IP_API_BATCH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ips),
  });
  if (!res.ok) throw new Error(`ip-api batch HTTP ${res.status}`);
  return res.json();
}

function locFromResult(row, ip, countryHint) {
  if (row?.status === 'success' && row.lat != null) {
    return {
      ip,
      country: row.countryCode || countryHint || 'XX',
      latitude: row.lat,
      longitude: row.lon,
    };
  }
  const fb = centroidForCountry(countryHint) || SENSOR_TARGETS[hashIp(ip) % SENSOR_TARGETS.length];
  return {
    ip,
    country: countryHint || fb.country,
    latitude: fb.latitude,
    longitude: fb.longitude,
  };
}

async function buildSourcePool(maxIps = 320) {
  const { ips, feeds, countryHints } = await collectIps();
  const shuffled = ips.sort(() => Math.random() - 0.5).slice(0, maxIps);
  const sources = [];

  for (let i = 0; i < shuffled.length; i += 100) {
    const chunk = shuffled.slice(i, i + 100);
    let rows;
    try {
      rows = await geolocateBatch(chunk);
    } catch {
      for (const ip of chunk) {
        const hint = countryHints.get(ip);
        sources.push(locFromResult(null, ip, hint));
      }
      continue;
    }
    chunk.forEach((ip, j) => {
      sources.push(locFromResult(rows[j], ip, countryHints.get(ip)));
    });
    if (i + 100 < shuffled.length) await delay(250);
  }

  return { sources, feeds };
}

export async function getAttackPool({ maxIps = 320, cacheMs = 90_000 } = {}) {
  const now = Date.now();
  if (now - poolCache.fetchedAt < cacheMs && poolCache.sources.length > 50) {
    return poolCache;
  }

  const { sources, feeds } = await buildSourcePool(maxIps);
  poolCache = {
    sources,
    targets: SENSOR_TARGETS,
    fetchedAt: now,
    feeds,
    sourceCount: sources.length,
  };
  console.info(`Attack pool: ${sources.length} geolocated sources`);
  return poolCache;
}

/** Legacy shape for older clients */
export async function getRecentAttacks({ limit = 20 } = {}) {
  const pool = await getAttackPool({ maxIps: Math.max(limit, 80) });
  const attacks = [];
  for (let i = 0; i < limit; i++) {
    const source = pool.sources[i % pool.sources.length];
    const target = pool.targets[hashIp(source.ip + i) % pool.targets.length];
    attacks.push({
      id: `${source.ip}-${target.country}-${i}`,
      source,
      destination: target,
      malware: 'blocklist',
    });
  }
  return { attacks, fetchedAt: pool.fetchedAt, source: pool.feeds.join(',') };
}

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
