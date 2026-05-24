# Globex

A full-screen **3D threat globe** built with [Vite](https://vitejs.dev/) and [Three.js](https://threejs.org/). Land masses render as a TopoJSON-derived point cloud; animated arcs show simulated cyber-attack traffic from real blocklisted IPs toward global sensor targets.

Designed for dashboards and demos: one HTML page, transparent WebGL canvas over a photographic background, orbit + pan controls, and a serverless-friendly attack-data API.

---

## Features

| Area | Behavior |
|------|----------|
| **Globe** | ~150k+ land points from [world-atlas](https://github.com/topojson/world-atlas) 50m TopoJSON (`public/data/world-50m.json`, ~730 KB) |
| **Visuals** | Country borders, inner ocean shell, wireframe icosahedron, latitude ticks, particle burst |
| **Background** | CSS `background.jpg` with WebGL globe aligned via `backgroundLayout.js` |
| **Attack arcs** | Great-circle paths on the sphere; color from source country flag palette |
| **Controls** | Orbit (drag), pan (right-drag), fixed camera distance, slow auto-rotate |
| **Data** | Server-built IP pool from open blocklists + batch geolocation |

---

## How it works

```mermaid
flowchart LR
  subgraph client [Browser]
    Main --> Globe
    Globe --> Maps
    Globe --> AttackFeed
    AttackFeed --> AttackArc
    Globe --> Stage
  end
  subgraph server [Server]
    API["/api/attacks"]
    Handler["attacks-handler.js"]
    API --> Handler
    Handler --> Blocklists
    Handler --> IpApi["ip-api.com batch"]
  end
  AttackFeed -->|fetch pool| API
```

1. **`Main.js`** mounts `Globe` on `#stage`.
2. **`Maps.js`** loads TopoJSON, rasterizes land/borders, builds a `THREE.Points` cloud on a sphere.
3. **`backgroundLayout.js`** scales and offsets the planet so it matches the background photo.
4. **`AttackFeed.js`** fetches `/api/attacks?mode=pool`, then spawns `AttackArc` instances on the planet (~4/sec, max 50 active).
5. **`attacks-handler.js`** (shared by Vite dev middleware and Vercel) aggregates IPs from blocklists, geolocates them, and pairs sources with fixed sensor destinations.

### Important: what the arcs represent

Arcs are **not** live packet captures between two real endpoints. They show:

- **Sources** — public malicious/blocklisted IPv4 addresses (Feodo, Emerging Threats compromised list, FireHOL level1).
- **Destinations** — predefined “sensor” cities (`SENSOR_TARGETS` in `server/attacks-handler.js`), chosen for visual spread.

This is intentional for a free, zero-auth demo. For real src→dst telemetry, plug in your own feed (see [Extending the data pipeline](#extending-the-data-pipeline)).

---

## Project structure

```
globex/
├── api/
│   └── attacks.js          # Vercel serverless entry (wraps attacks-handler)
├── public/
│   ├── data/world-50m.json # Bundled world atlas (TopoJSON)
│   └── images/             # background.jpg, sprites, skybox (legacy)
├── server/
│   └── attacks-handler.js  # Blocklist fetch, geolocation, pool cache
├── src/
│   ├── Main.js             # App entry
│   ├── common/
│   │   └── Stage.js        # Renderer, camera, OrbitControls
│   └── globe/              # All globe logic (lowercase — safe on Linux/GitHub)
│       ├── Globe.js        # Scene setup, render loop, resize
│       ├── Maps.js         # Atlas → point cloud
│       ├── AttackFeed.js   # Pool polling + arc spawning
│       ├── AttackArc.js    # Great-circle line + traveling head
│       ├── geo.js          # lat/lng → Vector3, spherical interpolation
│       ├── backgroundLayout.js
│       ├── countryColors.js
│       ├── Widgets.js      # Wireframe / ticks / particles
│       └── …               # Label, Marker, Path (legacy helpers)
├── dev.config.js           # DEV_PORT (3000) — shared by Vite and tests
├── vite.config.js          # Dev + preview middleware for /api/attacks
├── vercel.json
└── tests/webgl-smoke.mjs
```

Legacy folders (`src/Rings`, `src/Charts`, old `server/index.js`) may exist locally but are **not** part of the active app.

---

## Attack data API

### `GET /api/attacks?mode=pool`

Builds (or returns cached) a geolocated source pool and sensor targets.

| Query param | Default | Description |
|-------------|---------|-------------|
| `mode` | — | Must be `pool` for the full pool |
| `maxIps` | `320` | Cap sources (max 400) |

**Response (abbreviated):**

```json
{
  "sources": [{ "ip": "1.2.3.4", "country": "DE", "latitude": 50.11, "longitude": 8.68 }],
  "targets": [{ "country": "US", "latitude": 38.9, "longitude": -77.0 }],
  "feeds": ["feodo:5", "emergingthreats:compromised", "firehol:level1"],
  "fetchedAt": 1710000000000,
  "sourceCount": 320
}
```

| Environment | How `/api/attacks` is served |
|-------------|------------------------------|
| `npm run dev` | Vite plugin in `vite.config.js` → `http://localhost:3000/api/attacks` |
| `npm run preview` | Same middleware → `http://localhost:3000/api/attacks` |
| Vercel | `api/attacks.js` (60s max duration in `vercel.json`) |
| Static host only | **No API** — client uses built-in demo sources |

**Timing:** First pool build can take **10–20 seconds** (batch geolocation). The client shows **demo arcs immediately**, then swaps to live data when the pool loads. Pool is refreshed every **90s** on the server; the client re-fetches on the same interval.

**Console messages:**

- `Attack pool: demo arcs (starting) until live pool loads`
- `Attack pool loaded: N sources (feodo:…, …)`

### Data sources

| Role | Source |
|------|--------|
| Blocklists | [Feodo Tracker](https://feodotracker.abuse.ch/), [ET compromised IPs](https://rules.emergingthreats.net/blockrules/compromised-ips.txt), [FireHOL level1](https://github.com/firehol/blocklist-ipsets) |
| Geolocation | [ip-api.com](https://ip-api.com/docs/api:batch) HTTPS batch API |
| Destinations | Hard-coded `SENSOR_TARGETS` in `server/attacks-handler.js` |

**License note:** ip-api’s free tier is **[non-commercial](https://ip-api.com/docs/legal)** only. Use a commercial geocoder or self-hosted GeoIP for production/commercial deployments.

---

## Configuration

### Background ↔ globe alignment

Edit `src/globe/backgroundLayout.js`:

| Constant | Purpose |
|----------|---------|
| `BACKGROUND_IMAGE.globeCenter` | Normalized (0–1) center of the globe in the photo |
| `BACKGROUND_IMAGE.globeRadius` | Normalized radius of the globe in the photo |
| `CAMERA_DISTANCE` | Fixed camera distance (OrbitControls min/max match this) |

Background image: `public/images/background.jpg` (referenced from `index.html`).

### Attack arc tuning

| File | Constants |
|------|-----------|
| `src/globe/AttackFeed.js` | `SPAWN_EVERY_MS`, `MAX_ACTIVE`, `POOL_REFRESH_MS`, `MIN_ARC_DEG`, `MAX_ARC_DEG` |
| `src/globe/AttackArc.js` | `duration`, head size, opacity |
| `src/globe/geo.js` | `peakAltitude` (arc lift above surface), `SURFACE_OFFSET` |

### Globe appearance

| File | What to change |
|------|----------------|
| `src/globe/Maps.js` | `GLOBE_COLORS`, point `size`, atlas URI (`ATLAS_URI`) |
| `src/globe/Globe.js` | `AUTO_ROTATE_SPEED`, world `radius` (default 500) |

### URL view offsets (optional)

Pass query params for multi-view layouts: `fullWidth`, `fullHeight`, `x`, `y` (see `Main.js`).

---

## Development

**Requirements:** Node.js 18+

### Port

Local **`npm run dev`** and **`npm run preview`** both use port **3000**, defined in [`dev.config.js`](dev.config.js) (`DEV_PORT`). `vite.config.js` and the WebGL smoke test import that value so docs and tooling stay aligned.

| Command | URL |
|---------|-----|
| `npm run dev` | http://localhost:3000 |
| `npm run preview` | http://localhost:3000 |
| Attack API (local) | http://localhost:3000/api/attacks?mode=pool |

To change the default port, edit `DEV_PORT` in `dev.config.js` and restart the dev server.

One-off override: `npm run dev -- --port 3001`, then  
`WEBGL_TEST_URL=http://localhost:3001 npm run test:webgl`.

### Setup

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm run build      # output → dist/
npm run preview    # dist/ on port 3000 + /api/attacks middleware
```

### WebGL smoke test

With `npm run dev` running on port 3000:

```bash
npm run test:webgl
```

Headless Chromium captures the canvas; fails if the scene is all black or console errors occur. Override the target with `WEBGL_TEST_URL` if you used a non-default port.

### macOS / GitHub path casing

Source lives under **`src/globe/`** (lowercase). macOS disks are often case-insensitive, which can create duplicate `Globe` vs `globe` index entries. Always use lowercase in imports and `git mv` via a temp name when renaming:

```bash
git mv src/Globe src/globe-tmp && git mv src/globe-tmp src/globe
```

---

## Deploy to Vercel

1. Connect the repo to Vercel.
2. Framework preset: **Vite** (or use `vercel.json` as committed).
3. Build: `npm run build` → `dist/`
4. Ensure `api/attacks.js` deploys as a serverless function (`maxDuration: 60`).

```bash
npm run build
vercel
```

Static assets come from `dist/`; attack pool builds run on the server at request time (with in-memory cache in `attacks-handler.js`).

---

## Extending the data pipeline

To show **real** honeypot or SOC flows instead of blocklist → sensor:

| Option | Notes |
|--------|--------|
| [GreyNoise Community](https://www.greynoise.io/) | Free API key, scanner context |
| [AlienVault OTX](https://otx.alienvault.com/) | Large IOC/pulse volume |
| [SikkerAPI TAXII](https://sikkerapi.com/) | Honeypot-derived STIX |
| Self-hosted [T-Pot](https://github.com/telekom-security/tpotce) / [GreedyBear](https://github.com/honeynet/GreedyBear) | Point your own handler at `GET /api/attacks` |

Replace or extend `buildSourcePool()` in `server/attacks-handler.js`. Keep the response shape `{ sources, targets }` so `AttackFeed.js` stays unchanged.

abuse.ch **URLhaus / ThreatFox** now require authentication; Feodo JSON remains open but lists few IPs.

---

## Tech stack

| Layer | Libraries |
|-------|-----------|
| Build | Vite 7 |
| 3D | Three.js r180, `@tweenjs/tween.js` |
| Geography | d3 (projection), topojson-client, turf |
| HTTP (atlas fetch) | axios |
| Test | Playwright, pngjs |

---

## License

Project license not specified in-repo. Third-party data and APIs (world-atlas, blocklists, ip-api.com) have their own terms—review before commercial use.
