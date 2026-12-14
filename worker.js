// Cloudflare Worker: giữ token ở máy chủ, cấp key 36 giờ, xác nhận key và khóa theo thiết bị.
// Biến cần tạo trong Cloudflare: SECRET, TOKEN_LINK4M, TOKEN_LAYMA, TOKEN_AZLINK (Secret),
// PAGE_URL, ALLOWED_ORIGIN (Text) và KV binding tên KEYS.
const PREFIX = 'TZUY', TTL_HOURS = 36, MIN_SECONDS = 20, CLAIM_WINDOW = 7200;

const SERVICES = {
  link4m: { tok: 'TOKEN_LINK4M', api: (t, u) => `https://link4m.co/api-shorten/v2?api=${t}&url=${u}`, ok: d => d.status === 'success' ? d.shortenedUrl : null },
  layma:  { tok: 'TOKEN_LAYMA',  api: (t, u) => `https://api.layma.net/quicklink?tokenUser=${t}&format=json&url=${u}`, ok: d => d.success ? d.html : null },
  azlink: { tok: 'TOKEN_AZLINK', api: (t, u) => `https://azlink.io/api?api=${t}&url=${u}`, ok: d => d.status === 'success' ? d.shortenedUrl : null },
};

const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', enc = new TextEncoder();
const code = (b, n) => Array.from(b.slice(0, n), x => A[x % 32]).join(''); // 256 chia hết cho 32 nên phân bố đều
const now = () => Math.floor(Date.now() / 1000);
const same = (a, b) => a.length === b.length && [...a].reduce((r, c, i) => r | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;
const mac = async (secret, msg) => {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
};

async function shorten(s, token, dest) {
  try {
    const r = await fetch(s.api(encodeURIComponent(token), encodeURIComponent(dest)), { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const l = s.ok((await r.json()) || {});
    return /^https?:\/\//i.test(l || '') ? l : null;
  } catch (e) { return null; }
}

async function verify(key, hwid, env) {
  key = (key || '').toUpperCase();
  if (key.length !== 28 || !/^[A-Z0-9]+$/.test(key) || !key.startsWith(PREFIX)) return { valid: false, msg: 'invalid_format' };
  const body = key.slice(0, -8);
  if (!same(key.slice(-8), code(await mac(env.SECRET, 'k:' + body), 8))) return { valid: false, msg: 'invalid_key' };
  const exp = parseInt(key.slice(4, 9), 36) * 60, t = now();
  if (exp <= t) return { valid: false, msg: 'expired' };
  if (!hwid) return { valid: false, msg: 'hwid_required' };
  const k = 'h:' + key, cur = await env.KEYS.get(k);
  if (cur === null) await env.KEYS.put(k, hwid, { expirationTtl: Math.max(60, exp - t + 60) }); // gắn key với thiết bị ở lần dùng đầu
  else if (cur !== hwid) return { valid: false, msg: 'hwid_mismatch' };
  return { valid: true, msg: 'ok', expires: exp, remaining: exp - t };
}

export default {
  async fetch(req, env) {
    // ALLOWED_ORIGIN có thể gồm nhiều địa chỉ cách nhau bằng dấu phẩy; dấu / ở cuối được bỏ qua
    const allowed = (env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
    const origin = req.headers.get('Origin');
    const H = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : (allowed[0] || '*'), 'Vary': 'Origin', 'Cache-Control': 'no-store' };
    const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H });
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...H, 'Access-Control-Allow-Methods': 'GET' } });

    const url = new URL(req.url), p = url.pathname, q = url.searchParams;
    // Mở địa chỉ Worker trên trình duyệt để kiểm tra: mọi mục trong "has" phải là true
    if (p === '/') return out({ ok: true, msg: 'alive', has: { SECRET: !!env.SECRET, PAGE_URL: !!env.PAGE_URL, ALLOWED_ORIGIN: allowed.length > 0, KEYS: !!env.KEYS, TOKEN_LINK4M: !!env.TOKEN_LINK4M, TOKEN_LAYMA: !!env.TOKEN_LAYMA, TOKEN_AZLINK: !!env.TOKEN_AZLINK } });
    if (!env.SECRET || !env.PAGE_URL) return out({ ok: false, msg: 'missing_config' }, 500);
    if ((p === '/start' || p === '/claim') && origin && allowed.length && !allowed.includes(origin)) return out({ ok: false, msg: 'forbidden' }, 403);

    if (p === '/start') { // tạo link rút gọn dẫn về trang, kèm mã có chữ ký
      const s = SERVICES[q.get('m')];
      if (!s || !env[s.tok]) return out({ ok: false, msg: 'bad_method' });
      const base = now() + '.' + code(crypto.getRandomValues(new Uint8Array(16)), 16);
      const t = base + '.' + code(await mac(env.SECRET, 't:' + base), 16);
      const link = await shorten(s, env[s.tok], env.PAGE_URL + '?t=' + t);
      return link ? out({ ok: true, url: link }) : out({ ok: false, msg: 'shorten_failed' }, 502);
    }

    if (p === '/claim') { // người dùng quay về từ link rút gọn
      const [t0, r, m] = (q.get('t') || '').split('.');
      if (!m || !same(m, code(await mac(env.SECRET, `t:${t0}.${r}`), 16))) return out({ ok: false, msg: 'invalid_link' });
      const age = now() - Number(t0);
      if (age < MIN_SECONDS) return out({ ok: false, msg: 'too_fast' });
      if (age > CLAIM_WINDOW) return out({ ok: false, msg: 'link_expired' });
      const expMin = Math.floor(Number(t0) / 60) + TTL_HOURS * 60;
      const body = PREFIX + expMin.toString(36).toUpperCase().padStart(5, '0') + code(await mac(env.SECRET, 'r:' + r), 11);
      const key = body + code(await mac(env.SECRET, 'k:' + body), 8); // gọi lại cùng link sẽ ra cùng một key
      return out({ ok: true, key, exp: expMin * 60 });
    }

    if (p === '/verify') { // script gọi: /verify?key=...&hwid=...
      if (!env.KEYS) return out({ valid: false, msg: 'missing_kv' }, 500);
      return out({ ok: true, ...(await verify(q.get('key'), (q.get('hwid') || '').slice(0, 128), env)) });
    }

    return out({ ok: false, msg: 'not_found' }, 404);
  },
};
