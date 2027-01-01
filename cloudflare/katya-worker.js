// svm-katya — CORS-прокси Cloudflare Worker для Кати (Cloudflare Workers AI, Llama).
// Секретов в коде нет: используется привязка Workers AI (binding "AI").
// Разрешённые Origin: https://proxor69.github.io и локальные адреса разработки.

const ALLOWED_MODELS = {
  '70b': '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '8b': '@cf/meta/llama-3.1-8b-instruct-fp8-fast'
};
const DEFAULT_MODEL = ALLOWED_MODELS['70b'];
const MAX_MESSAGES = 24;
const MAX_TOTAL_CHARS = 48000;
const MAX_TOKENS = 900;

const ORIGIN_RE = /^https:\/\/proxor69\.github\.io$|^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin || 'https://proxor69.github.io',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

const hits = new Map();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 600;

function limited(ip) {
  const now = Date.now();
  let arr = hits.get(ip) || [];
  arr = arr.filter((t) => now - t < RATE_WINDOW_MS);
  if (arr.length >= RATE_MAX) { hits.set(ip, arr); return true; }
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 2000) {
    for (const [k, v] of hits) {
      if (!v.length || now - v[v.length - 1] > RATE_WINDOW_MS) hits.delete(k);
    }
  }
  return false;
}

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, headers || {})
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (origin && !ORIGIN_RE.test(origin)) return json({ error: 'origin not allowed' }, 403, {});
    const h = cors(origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405, h);
    const proxyToken = env.SVM_KATYA_PROXY_TOKEN || '';
    if (proxyToken.length < 32 || request.headers.get('X-SVM-Proxy-Token') !== proxyToken) {
      return json({ error: 'unauthorized' }, 401, h);
    }

    let body;
    try { body = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400, h); }
    const messages = Array.isArray(body && body.messages) ? body.messages : null;
    if (!messages || !messages.length) return json({ error: 'messages required' }, 400, h);
    if (messages.length > MAX_MESSAGES) return json({ error: 'too many messages' }, 400, h);

    let total = 0;
    const clean = [];
    for (const m of messages) {
      if (!m || (m.role !== 'user' && m.role !== 'assistant' && m.role !== 'system')) continue;
      const content = String(m.content == null ? '' : m.content);
      total += content.length;
      if (total > MAX_TOTAL_CHARS) return json({ error: 'message too long' }, 413, h);
      clean.push({ role: m.role, content: content });
    }
    if (!clean.length) return json({ error: 'messages required' }, 400, h);

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (limited(ip)) return json({ error: 'rate limit' }, 429, h);

    const model = ALLOWED_MODELS[body.model] || DEFAULT_MODEL;
    const maxTokens = Math.min(Math.max(parseInt(body.max_tokens, 10) || 500, 30), MAX_TOKENS);
    let temperature = Number(body.temperature);
    if (!isFinite(temperature)) temperature = 0.6;
    temperature = Math.min(Math.max(temperature, 0), 1);

    try {
      const out = await env.AI.run(model, { messages: clean, max_tokens: maxTokens, temperature: temperature });
      const text = (out && (out.response || (out.choices && out.choices[0] && out.choices[0].message && out.choices[0].message.content))) || '';
      if (!text) return json({ error: 'empty response' }, 502, h);
      return json({ content: String(text).trim(), model: model }, 200, h);
    } catch (e) {
      return json({ error: 'ai error', detail: String((e && e.message) || e).slice(0, 200) }, 502, h);
    }
  }
};
