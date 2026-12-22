// svm-katya-netlify — серверное хранилище сайта СВМ (Netlify Functions v2, Netlify Blobs).
// Хранит: сообщения со страницы «Написать мне» (svm_inbox) и кабинеты клиентов (svm_rooms).
// Секретов в коде нет: вход тренера проверяется по SHA-256-хешам паролей (как в trainer-auth.js).
// Действия (?action=...):
//   POST login         {email, pass} -> {token, user}             (только учётка тренера/автора)
//   POST inbox_add     {id,kind,name,contact,text,plan,date} -> {ok,id}   (публично)
//   GET  inbox         (заголовок X-SVM-Token) -> {items}
//   POST inbox_update  (X-SVM-Token) {id, ans} -> {ok}
//   POST inbox_del     (X-SVM-Token) {id} -> {ok}
//   POST room_get      {email, key} -> {room}   (key — секрет аккаунта сайта, см. SVMAuth.secret())
//   POST room_save     {email, key, room} -> {ok, room}  (клиент сохраняет свой кабинет)
//   POST room_admin    (X-SVM-Token) {email, patch} -> {ok, room}  (тренер меняет любой кабинет)
//   POST room_del      (X-SVM-Token) {email} -> {ok}
//   GET  all           (X-SVM-Token) -> {items: [room,...]}
//   GET  ping          -> {ok:true}

import { getStore } from '@netlify/blobs';

const ORIGIN_RE = /^https:\/\/proxor69\.github\.io$|^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;
const TRAINER = { email: 'pronator69@tutamail.com', name: 'Прохор', role: 'Автор' };
const TRAINER_SALT = 'svm69tr';
const TRAINER_HASHES = [
  '694e5a526e525992b6e909c56b22e418a0be6d729641853653d0733c7dc8552d',
  'e76b19ada6ab9f9fd068e854e268326df5da5b10d78c43f45ecf35898337eda0'
];
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const hits = new Map();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_IP = 40;
const RATE_GLOBAL = 1200;

function limited(ip) {
  const now = Date.now();
  let arr = hits.get(ip) || [];
  arr = arr.filter((t) => now - t < RATE_WINDOW_MS);
  if (arr.length >= RATE_IP) { hits.set(ip, arr); return true; }
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 3000) {
    for (const [k, v] of hits) {
      if (!v.length || now - v[v.length - 1] > RATE_WINDOW_MS) hits.delete(k);
    }
  }
  let total = 0;
  for (const v of hits.values()) total += v.length;
  return total > RATE_GLOBAL;
}

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin || 'https://proxor69.github.io',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-SVM-Token',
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

async function sha256hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map((b) => ('0' + b.toString(16)).slice(-2)).join('');
}

function b64urlEncode(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  try {
    const pad = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
    const bin = atob(pad);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (e) { return null; }
}

function getSecret() {
  return process.env.SVM_TOKEN_SECRET || 'svm-store-2026-12-token-secret';
}

async function signToken(payload) {
  const body = b64urlEncode(payload);
  const sig = await sha256hex(getSecret() + '|' + body);
  return body + '.' + sig;
}

async function verifyToken(token) {
  const t = String(token || '');
  const i = t.lastIndexOf('.');
  if (i <= 0) return null;
  const body = t.slice(0, i), sig = t.slice(i + 1);
  const exp = await sha256hex(getSecret() + '|' + body);
  if (exp !== sig) return null;
  const p = b64urlDecode(body);
  if (!p || !p.e || Date.now() - Number(p.iat || 0) > TOKEN_TTL_MS) return null;
  return p;
}

async function trainerLogin(email, pass) {
  if (String(email || '').trim().toLowerCase() !== TRAINER.email) return null;
  const h = await sha256hex(TRAINER_SALT + '|' + String(pass || '').trim().toLowerCase());
  if (!TRAINER_HASHES.includes(h)) return null;
  const token = await signToken({ e: TRAINER.email, n: TRAINER.name, r: TRAINER.role, iat: Date.now() });
  return { token, user: { email: TRAINER.email, name: TRAINER.name, role: TRAINER.role } };
}

function store(name) {
  return getStore({ name, consistency: 'strong' });
}

const R = 'svm_rooms';
const IN = 'svm_inbox';
const normEmail = (email) => String(email || '').trim().toLowerCase();
const roomKey = (email) => { const e = normEmail(email); return e ? 'r_' + e : ''; };
const msgKey = (id) => 'm_' + String(id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);

const clean = (v, n) => String(v == null ? '' : v).slice(0, n);
const TIERS = [0, 500, 1000, 1500, 5000];

function sanitizeQa(q) {
  q = q && typeof q === 'object' ? q : {};
  return {
    id: clean(q.id, 40) || ('q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
    week: clean(q.week, 20),
    q: clean(q.q, 3000),
    ans: clean(q.ans, 4000),
    date: clean(q.date, 20),
    ansDate: clean(q.ansDate, 20)
  };
}

function mergeQa(serverQa, incQa) {
  const inc = {};
  (Array.isArray(incQa) ? incQa : []).forEach((q) => { const n = sanitizeQa(q); inc[n.id] = n; });
  const out = [];
  const seen = {};
  (Array.isArray(serverQa) ? serverQa : []).forEach((sq) => {
    const s = sanitizeQa(sq);
    const i = inc[s.id];
    if (i) { s.q = i.q || s.q; s.ans = s.ans || i.ans; }
    out.push(s);
    seen[s.id] = 1;
  });
  Object.keys(inc).forEach((id) => { if (!seen[id]) out.push(inc[id]); });
  return out.slice(-120);
}

function sanitizeRoom(r) {
  r = r && typeof r === 'object' ? r : {};
  const tier = Number(r.tier);
  return {
    email: clean(r.email, 120).trim().toLowerCase(),
    name: clean(r.name, 60),
    tier: TIERS.includes(tier) ? tier : 0,
    program: clean(r.program, 300),
    week: Math.max(1, Math.min(520, parseInt(r.week, 10) || 1)),
    streak: Math.max(0, Math.min(100000, parseInt(r.streak, 10) || 0)),
    age: clean(r.age, 10), sex: clean(r.sex, 10), weight: clean(r.weight, 10),
    goal: clean(r.goal, 1000), equip: clean(r.equip, 1000), inj: clean(r.inj, 1000),
    log: Array.isArray(r.log) ? r.log.slice(-500).map((x) => ({ date: clean(x && x.date, 20), st: clean(x && x.st, 12) })) : [],
    weights: Array.isArray(r.weights) ? r.weights.slice(-300).map((v) => Number(v) || 0) : [],
    tod: Array.isArray(r.tod) ? r.tod.slice(-80).map((x) => ({ text: clean(x && x.text, 4000), date: clean(x && x.date, 20) })) : [],
    qa: Array.isArray(r.qa) ? r.qa.slice(-120).map(sanitizeQa) : [],
    published: Array.isArray(r.published) ? r.published.slice(-100).map((x) => ({ text: clean(x && x.text, 300), date: clean(x && x.date, 20), hidden: !!(x && x.hidden) })) : [],
    updated: Number(r.updated) || 0,
    updatedBy: r.updatedBy === 'trainer' ? 'trainer' : 'client'
  };
}

// Клиент сохраняет свой кабинет: прогресс — его, уровень/программа/тренировка — тренера, ответы на вопросы — не затираются.
function mergeClientRoom(cur, inc) {
  cur = cur && typeof cur === 'object' ? cur : {};
  inc = inc && typeof inc === 'object' ? inc : {};
  const out = Object.assign({}, cur, inc);
  out.tier = Number(cur.tier) >= 500 ? Number(cur.tier) : Number(inc.tier) || 0;
  if (cur.program) out.program = cur.program;
  if (Array.isArray(cur.tod) && cur.tod.length) out.tod = cur.tod;
  out.qa = mergeQa(cur.qa, inc.qa);
  out.updated = Date.now();
  out.updatedBy = 'client';
  return out;
}

async function authClient(s, email, key) {
  const k = roomKey(email);
  const rec = await s.get(k, { type: 'json' }).catch(() => null);
  if (!rec || !rec.auth) return null;
  const h = await sha256hex('room|' + k + '|' + String(key || ''));
  return h === rec.auth ? rec : null;
}

export default async (req) => {
  const origin = req.headers.get('origin') || '';
  if (origin && !ORIGIN_RE.test(origin)) return json({ error: 'origin not allowed' }, 403, '');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });

  const url = new URL(req.url);
  const action = url.searchParams.get('action') || '';
  const ip = req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || 'unknown';
  if (limited(ip)) return json({ error: 'rate limit' }, 429, origin);

  let body = {};
  if (req.method === 'POST') {
    const raw = await req.text();
    if (raw.length > 250000) return json({ error: 'too big' }, 413, origin);
    try { body = JSON.parse(raw || '{}'); } catch (e) { return json({ error: 'bad json' }, 400, origin); }
  } else if (req.method !== 'GET') {
    return json({ error: 'method not allowed' }, 405, origin);
  }

  const getToken = async () => {
    const t = req.headers.get('x-svm-token') || body.token || '';
    return (await verifyToken(t)) || null;
  };

  try {
    if (action === 'ping') return json({ ok: true }, 200, origin);

    if (action === 'login') {
      if (req.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
      const res = await trainerLogin(body.email, body.pass);
      if (!res) return json({ error: 'bad credentials' }, 401, origin);
      return json(res, 200, origin);
    }

    if (action === 'inbox_add') {
      if (req.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
      const rec = {
        id: clean(body.id, 60).replace(/[^a-zA-Z0-9_-]/g, '') || (Date.now() + '-' + Math.random().toString(36).slice(2, 7)),
        kind: clean(body.kind, 60) || 'Вопрос',
        name: clean(body.name, 80),
        contact: clean(body.contact, 160),
        text: clean(body.text, 5000),
        plan: body.plan && typeof body.plan === 'object' ? Object.fromEntries(Object.entries(body.plan).slice(0, 20).map(([k, v]) => [clean(k, 40), clean(v, 300)])) : null,
        date: clean(body.date, 40) || new Date().toLocaleString('ru-RU'),
        ts: Date.now(),
        ans: ''
      };
      if (!rec.name || !rec.contact) return json({ error: 'name and contact required' }, 400, origin);
      await store(IN).setJSON(msgKey(rec.id), rec);
      return json({ ok: true, id: rec.id }, 200, origin);
    }

    if (action === 'inbox') {
      if (!(await getToken())) return json({ error: 'unauthorized' }, 401, origin);
      const s = store(IN);
      const { blobs } = await s.list();
      const items = (await Promise.all(blobs.map((b) => s.get(b.key, { type: 'json' }).catch(() => null)))).filter(Boolean);
      items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
      return json({ items }, 200, origin);
    }

    if (action === 'inbox_update' || action === 'inbox_del') {
      if (!(await getToken())) return json({ error: 'unauthorized' }, 401, origin);
      const s = store(IN);
      const k = msgKey(body.id || url.searchParams.get('id'));
      const rec = await s.get(k, { type: 'json' }).catch(() => null);
      if (!rec) return json({ error: 'not found' }, 404, origin);
      if (action === 'inbox_del') { await s.delete(k); return json({ ok: true }, 200, origin); }
      rec.ans = clean(body.ans, 5000);
      rec.ansAt = Date.now();
      await s.setJSON(k, rec);
      return json({ ok: true }, 200, origin);
    }

    if (action === 'room_get') {
      if (req.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
      const email = normEmail(body.email);
      if (!email) return json({ error: 'email required' }, 400, origin);
      const s = store(R);
      const rec = await authClient(s, email, body.key);
      if (!rec) return json({ error: 'bad credentials' }, 401, origin);
      return json({ room: rec.room || mergeClientRoom({ email, tier: 0 }, {}) }, 200, origin);
    }

    if (action === 'room_save') {
      if (req.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
      const email = normEmail(body.email);
      const key = String(body.key || '');
      if (!email || !key) return json({ error: 'email and key required' }, 400, origin);
      const s = store(R);
      const k = roomKey(email);
      let rec = await authClient(s, email, key);
      if (!rec) {
        // новый кабинет: ключ аккаунта сайта (хеш из SVMAuth) проверяем по повторному сохранению
        const existing = await s.get(k, { type: 'json' }).catch(() => null);
        if (existing && existing.auth) return json({ error: 'bad credentials' }, 401, origin);
        rec = { email, auth: await sha256hex('room|' + k + '|' + key), room: {}, created: Date.now() };
      }
      const inc = sanitizeRoom(Object.assign({}, body.room || {}, { email }));
      rec.room = sanitizeRoom(mergeClientRoom(rec.room || {}, inc));
      rec.room.email = email;
      rec.updated = Date.now();
      await s.setJSON(k, rec);
      return json({ ok: true, room: rec.room }, 200, origin);
    }

    if (action === 'room_admin') {
      if (!(await getToken())) return json({ error: 'unauthorized' }, 401, origin);
      if (req.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
      const email = normEmail(body.email);
      if (!email) return json({ error: 'email required' }, 400, origin);
      const s = store(R);
      const k = roomKey(email);
      let rec = await s.get(k, { type: 'json' }).catch(() => null);
      if (!rec) rec = { email, room: { email }, created: Date.now() };
      const cur = sanitizeRoom(Object.assign({}, rec.room || {}, { email }));
      const patch = sanitizeRoom(Object.assign({}, cur, body.patch || {}, { email }));
      // тренер сохраняет вопросы вместе с ответами целиком
      if (Array.isArray(body.patch && body.patch.qa)) patch.qa = body.patch.qa.slice(-120).map(sanitizeQa);
      patch.email = email;
      patch.updated = Date.now();
      patch.updatedBy = 'trainer';
      rec.room = patch;
      rec.updated = Date.now();
      await s.setJSON(k, rec);
      return json({ ok: true, room: patch }, 200, origin);
    }

    if (action === 'room_del') {
      if (!(await getToken())) return json({ error: 'unauthorized' }, 401, origin);
      if (req.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
      await store(R).delete(roomKey(body.email));
      return json({ ok: true }, 200, origin);
    }

    if (action === 'all') {
      if (!(await getToken())) return json({ error: 'unauthorized' }, 401, origin);
      const s = store(R);
      const { blobs } = await s.list();
      const items = [];
      for (const b of blobs) {
        const rec = await s.get(b.key, { type: 'json' }).catch(() => null);
        if (rec && rec.room) items.push(rec.room);
      }
      items.sort((a, b) => (b.updated || 0) - (a.updated || 0));
      return json({ items }, 200, origin);
    }

    return json({ error: 'unknown action' }, 400, origin);
  } catch (e) {
    return json({ error: 'server error', detail: String((e && e.message) || e).slice(0, 200) }, 500, origin);
  }
};
