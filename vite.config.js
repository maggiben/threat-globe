import { defineConfig } from 'vite';
import { getAttackPool } from './server/attacks-handler.js';

export default defineConfig({
  build: {
    outDir: 'dist',
  },
  plugins: [
    {
      name: 'globex-attacks-api',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (!req.url?.startsWith('/api/attacks')) return next();
          try {
            const url = new URL(req.url, 'http://localhost');
            const mode = new URL(req.url, 'http://localhost').searchParams.get('mode');
            const data =
              mode === 'pool'
                ? await getAttackPool({
                    maxIps: Math.min(
                      parseInt(
                        new URL(req.url, 'http://localhost').searchParams.get('maxIps') || '320',
                        10
                      ),
                      400
                    ),
                  })
                : await getAttackPool({ maxIps: 80 });
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(JSON.stringify(data));
          } catch (err) {
            res.statusCode = 502;
            res.end(JSON.stringify({ error: err.message, attacks: [] }));
          }
        });
      },
    },
  ],
});
