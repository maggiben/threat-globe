import { getAttackPool, getRecentAttacks } from '../server/attacks-handler.js';

export default async function handler(request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  try {
    const url = new URL(request.url);
    const mode = url.searchParams.get('mode') || 'pool';

    if (mode === 'pool') {
      const maxIps = Math.min(parseInt(url.searchParams.get('maxIps') || '320', 10), 400);
      const data = await getAttackPool({ maxIps });
      return jsonResponse(data, 120);
    }

    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20', 10), 50);
    const data = await getRecentAttacks({ limit });
    return jsonResponse(data, 30);
  } catch (err) {
    return jsonResponse({ error: err.message, sources: [], targets: [] }, 502);
  }
}

function jsonResponse(data, cacheSec) {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(),
      'Cache-Control': `public, max-age=${cacheSec}`,
    },
  });
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
  };
}
