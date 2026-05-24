import AttackArc from './AttackArc';
import { colorForCountry } from './countryColors';
import { angularDistanceDeg, surfaceRadius } from './geo';

const POOL_URL = '/api/attacks?mode=pool';
const POOL_REFRESH_MS = 90_000;
const SPAWN_EVERY_MS = 220;
const MAX_ACTIVE = 50;
const MIN_ARC_DEG = 12;
const MAX_ARC_DEG = 110;

export default class AttackFeed {
  constructor(planet, { radius } = {}) {
    this.planet = planet;
    this.baseRadius = radius;
    this.sources = [];
    this.targets = [];
    this.active = new Map();
    this.spawnAccum = 0;
    this.poolTimer = null;
    this.loadingPool = false;
  }

  start() {
    this.useFallbackPool('starting');
    this.refreshPool();
    this.poolTimer = setInterval(() => this.refreshPool(), POOL_REFRESH_MS);
  }

  useFallbackPool(reason) {
    this.sources = FALLBACK_SOURCES;
    this.targets = FALLBACK_TARGETS;
    console.info(`Attack pool: demo arcs (${reason}) until live pool loads`);
  }

  stop() {
    if (this.poolTimer) clearInterval(this.poolTimer);
    for (const arc of this.active.values()) arc.dispose();
    this.active.clear();
  }

  /** Radius in planet local space (planet.scale is applied by Three.js parent) */
  getSurfaceRadius() {
    return surfaceRadius(this.baseRadius);
  }

  onGlobeResized() {
    for (const arc of this.active.values()) arc.dispose();
    this.active.clear();
  }

  async refreshPool() {
    if (this.loadingPool) return;
    this.loadingPool = true;
    try {
      const res = await fetch(POOL_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`pool HTTP ${res.status}`);
      const data = await res.json();
      if (data.sources?.length) {
        this.sources = data.sources;
        this.targets =
          data.targets?.length > 0 ? data.targets : FALLBACK_TARGETS;
        console.info(
          `Attack pool loaded: ${this.sources.length} sources (${(data.feeds || []).join(', ')})`
        );
      } else {
        console.warn('Attack pool: empty response — using demo sources');
        this.useFallbackPool('empty API response');
      }
    } catch (err) {
      console.warn('Attack pool:', err.message);
      this.useFallbackPool(err.message);
    } finally {
      this.loadingPool = false;
    }
  }

  tick(deltaMs) {
    for (const [id, arc] of this.active) {
      if (arc.update(deltaMs)) {
        arc.dispose();
        this.active.delete(id);
      }
    }

    if (!this.sources.length || !this.targets.length) return;

    this.spawnAccum += deltaMs;
    while (this.spawnAccum >= SPAWN_EVERY_MS) {
      this.spawnAccum -= SPAWN_EVERY_MS;
      if (this.active.size >= MAX_ACTIVE) break;
      this.spawnRandom();
    }
  }

  spawnRandom() {
    const source = this.sources[(Math.random() * this.sources.length) | 0];
    const surfaceR = this.getSurfaceRadius();

    for (let attempt = 0; attempt < 12; attempt++) {
      const target = this.targets[(Math.random() * this.targets.length) | 0];
      const deg = angularDistanceDeg(source, target);
      if (deg < MIN_ARC_DEG || deg > MAX_ARC_DEG) continue;

      const id = `${source.ip}-${target.country}-${Date.now()}-${(Math.random() * 1e6) | 0}`;
      const color = colorForCountry(source.country);
      const arc = new AttackArc({
        source,
        destination: target,
        radius: surfaceR,
        color,
        duration: 1600 + Math.random() * 1000,
      });
      this.planet.add(arc.group);
      this.active.set(id, arc);
      return true;
    }
    return false;
  }
}

const FALLBACK_TARGETS = [
  { country: 'US', latitude: 38.9, longitude: -77.0 },
  { country: 'DE', latitude: 50.11, longitude: 8.68 },
  { country: 'GB', latitude: 51.5, longitude: -0.12 },
  { country: 'JP', latitude: 35.68, longitude: 139.69 },
  { country: 'AU', latitude: -33.87, longitude: 151.21 },
  { country: 'BR', latitude: -23.55, longitude: -46.63 },
];

const FALLBACK_SOURCES = [
  { country: 'CN', latitude: 39.9, longitude: 116.4, ip: 'demo-cn' },
  { country: 'RU', latitude: 55.75, longitude: 37.62, ip: 'demo-ru' },
  { country: 'BR', latitude: -23.55, longitude: -46.63, ip: 'demo-br' },
  { country: 'IN', latitude: 19.08, longitude: 72.88, ip: 'demo-in' },
  { country: 'IR', latitude: 35.69, longitude: 51.39, ip: 'demo-ir' },
  { country: 'VN', latitude: 21.03, longitude: 105.85, ip: 'demo-vn' },
  { country: 'US', latitude: 40.71, longitude: -74.0, ip: 'demo-us' },
  { country: 'NL', latitude: 52.37, longitude: 4.9, ip: 'demo-nl' },
];
