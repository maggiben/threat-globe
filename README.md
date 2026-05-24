# Globex

3D globe visualization built with Vite and Three.js. Land masses are rendered as a TopoJSON-derived point cloud with country borders, wireframe shell, and live attack arcs.

World geography comes from [world-atlas](https://github.com/topojson/world-atlas) (`50m` resolution), bundled at `public/data/world-50m.json` (~730 KB).

## Live attack arcs

The globe pulls a **pool of ~300 geolocated malicious IPs** from open blocklists, then spawns **~3–4 arcs per second** at random (source → honeypot-style destination). Arc color = dominant **source country** flag color.

| Role | Source (free) |
|------|----------------|
| IP blocklists | [Emerging Threats compromised IPs](https://rules.emergingthreats.net/blockrules/compromised-ips.txt), [FireHOL level1](https://github.com/firehol/blocklist-ipsets), [Feodo Tracker](https://feodotracker.abuse.ch/) |
| Geolocation (server) | [ip-api.com](http://ip-api.com/docs/api:batch) batch API — free tier, **non-commercial** only |
| Destinations | Simulated global sensors (not real victims) |

`GET /api/attacks?mode=pool` builds the pool server-side (Vite middleware in dev, Vercel function in prod). First load can take **10–20 seconds** while IPs are geolocated; then the client spawns continuously for ~90s until refresh.

### Why it felt empty before

Feodo Tracker currently lists only a handful of C2 IPs, and the app was polling slowly (3 arcs every 18s). The new pipeline uses **hundreds of IPs** from ET + FireHOL and spawns continuously.

### Free upgrades (optional API keys)

For **true high-volume, real src→dst** flows (not blocklist → sensor), consider:

| Service | Notes |
|---------|--------|
| [GreyNoise Community](https://www.greynoise.io/) | Free API key, scanner context |
| [AlienVault OTX](https://otx.alienvault.com/) | Free key, large pulse/IOC volume |
| [SikkerAPI TAXII](https://sikkerapi.com/) | Free tier honeypot-derived STIX feed |
| [HoneyLabs](https://honeylabs.net/) | Honeypot telemetry (API key for volume) |
| Self-hosted [T-Pot](https://github.com/telekom-security/tpotce) / [GreedyBear](https://github.com/honeynet/GreedyBear) | Real honeypot → your own `/api/attacks` |

abuse.ch **URLhaus / ThreatFox** APIs now require auth; Feodo JSON remains open but is small.

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Watch the console for `Attack pool loaded: N sources`.

## Deploy to Vercel

```bash
npm run build
```

`vercel.json` sets `api/attacks` to 60s max duration for pool builds.

## Globe alignment with the background photo

Tune `src/Globe/backgroundLayout.js` — `globeCenter`, `globeRadius`.

## Test

```bash
npm run dev -- --port 5175
npm run test:webgl
```
