// svm-katya-netlify — прокси Кати для Netlify Functions (v2).
// Принимает запросы с сайта СВМ и пересылает их в Cloudflare Worker svm-katya
// (Cloudflare Workers AI, Llama). Секретов в коде нет.

const WORKER_URL = 'https://svm-katya.proxor69.workers.dev/';
const WORKER_ORIGIN = 'https://proxor69.github.io';
const ORIGIN_RE = /^https:\/\/proxor69\.github\.io$|^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;
const MAX_BODY_CHARS = 160000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 40;

const hits = new Map();

function limited(ip) {
  const now = Date.now();
  let arr = hits.get(ip) || [];
  arr = arr.filter((t) => now - t < RATE_WINDOW_MS);
  if (arr.length >= RATE_MAX) { hits.set(ip, arr); return true; }
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 3000) {
    for (const [k, v] of hits) {
      if (!v.length || now - v[v.length - 1] > RATE_WINDOW_MS) hits.delete(k);
    }
  }
  return false;
}

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin || WORKER_ORIGIN,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
    'Cache-Control': 'no-store'
  };
}

function json(obj, status, origin) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors(origin))
  });
}

export default async (req) => {
  const origin = req.headers.get('origin') || '';
  if (origin && !ORIGIN_RE.test(origin)) return json({ error: 'origin not allowed' }, 403, '');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405, origin);

  const ip = req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || 'unknown';
  if (limited(ip)) return json({ error: 'rate limit' }, 429, origin);

  const raw = await req.text();
  if (!raw || raw.length > MAX_BODY_CHARS) return json({ error: 'message too long' }, 413, origin);
  let body;
  try { body = JSON.parse(raw); } catch (e) { return json({ error: 'bad json' }, 400, origin); }
  if (!body || !Array.isArray(body.messages) || !body.messages.length) return json({ error: 'messages required' }, 400, origin);

  try {
    const workerToken = process.env.SVM_KATYA_PROXY_TOKEN || '';
    if (workerToken.length < 32) return json({ error: 'AI proxy is not configured' }, 503, origin);
    const r = await fetch(WORKER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': WORKER_ORIGIN,
        'X-SVM-Proxy-Token': workerToken
      },
      body: JSON.stringify(body)
    });
    const text = await r.text();
    if (!r.ok) {
      let detail = '';
      try { detail = (JSON.parse(text) || {}).error || ''; } catch (e) { detail = ''; }
      return json({ error: detail || 'backend error', status: r.status }, r.status === 429 ? 429 : 502, origin);
    }
    return new Response(text, {
      status: 200,
      headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors(origin))
    });
  } catch (e) {
    return json({ error: 'network error' }, 502, origin);
  }
};
