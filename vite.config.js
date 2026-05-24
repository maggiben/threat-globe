import { defineConfig } from 'vite';
import { getAttackPool } from './server/attacks-handler.js';

async function handleAttacksRequest(req, res) {
  if (!req.url?.startsWith('/api/attacks')) return false;
  try {
    const url = new URL(req.url, 'http://localhost');
    const mode = url.searchParams.get('mode');
    const data =
      mode === 'pool'
        ? await getAttackPool({
            maxIps: Math.min(
              parseInt(url.searchParams.get('maxIps') || '320', 10),
              400
            ),
          })
        : await getAttackPool({ maxIps: 80 });
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify(data));
  } catch (err) {
    res.statusCode = 502;
    res.end(JSON.stringify({ error: err.message, sources: [], targets: [] }));
  }
  return true;
}

function attacksApiMiddleware() {
  return async (req, res, next) => {
    if (await handleAttacksRequest(req, res)) return;
    next();
  };
}

export default defineConfig({
  build: {
    outDir: 'dist',
  },
  plugins: [
    {
      name: 'globex-attacks-api',
      configureServer(server) {
        server.middlewares.use(attacksApiMiddleware());
      },
      configurePreviewServer(server) {
        server.middlewares.use(attacksApiMiddleware());
      },
    },
  ],
});
