// Orbit Share hub.
//   MODE=lan    (default) — runs on your computer; every device on the Wi-Fi sees each other. Works offline.
//   MODE=public — hosted on the internet; devices on the same network auto-discover,
//                 anyone else connects with a 6-digit pairing code.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const QRCode = require('qrcode');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  const score = ip => ip.startsWith('192.168.') ? 3 : ip.startsWith('10.') ? 2 : ip.startsWith('172.') ? 1 : 0;
  return out.sort((a, b) => score(b) - score(a));
}

function startHub(opts = {}) {
  const mode = opts.mode || process.env.MODE || 'lan';
  const port = opts.port ?? Number(process.env.PORT || 8765);
  const webDir = opts.webDir || path.join(__dirname, '..', 'web');
  const publicUrl = (opts.publicUrl || process.env.PUBLIC_URL || '').replace(/\/+$/, '');
  const trustProxy = opts.trustProxy ?? process.env.TRUST_PROXY === '1';
  const maxBytes = Number(process.env.MAX_FILE_MB || (mode === 'public' ? 1024 : 0)) * 1024 * 1024; // 0 = unlimited
  const tmpDir = opts.tmpDir || fs.mkdtempSync(path.join(os.tmpdir(), 'orbit-share-'));

  const devices = new Map();   // id -> device
  const tokens = new Map();    // session token -> device id
  const rooms = new Map();     // room -> Set(device id)
  const pairs = new Map();     // code -> { room, created }
  const transfers = new Map(); // id -> transfer

  const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex');
  const pub = d => ({ id: d.id, name: d.name, kind: d.kind, color: d.color, via: d.via });

  function clientIp(req) {
    let ip = (trustProxy && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '';
    ip = ip.replace(/^::ffff:/, '');
    if (ip.includes(':')) ip = ip.split(':').slice(0, 4).join(':'); // group IPv6 by /64
    return ip;
  }

  function join(d, room) { if (!rooms.has(room)) rooms.set(room, new Set()); rooms.get(room).add(d.id); d.rooms.add(room); }
  function leaveAll(d) { for (const r of d.rooms) { const s = rooms.get(r); if (s) { s.delete(d.id); if (!s.size && !r.startsWith('p:')) rooms.delete(r); } } d.rooms.clear(); }
  function visible(d) {
    const out = new Map();
    for (const r of d.rooms) for (const id of rooms.get(r) || []) {
      const o = devices.get(id);
      if (o && o.id !== d.id && o.res) out.set(id, { ...pub(o), via: r.startsWith('p:') ? 'code' : 'network' });
    }
    return [...out.values()];
  }
  const canReach = (a, b) => [...a.rooms].some(r => b.rooms.has(r));
  const send = (d, ev, data) => { if (d && d.res) d.res.write(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`); };
  const pushRosters = () => { for (const d of devices.values()) if (d.res) send(d, 'roster', visible(d)); };

  setInterval(() => { for (const d of devices.values()) if (d.res) d.res.write(': ping\n\n'); }, 15000).unref();
  setInterval(() => {
    const now = Date.now();
    for (const t of transfers.values()) if (t.created < now - 3600e3) drop(t);
    for (const [c, p] of pairs) if (p.created < now - 15 * 60e3) { pairs.delete(c); }
    for (const [id, d] of devices) if (!d.res && d.lastSeen < now - 3600e3) { leaveAll(d); devices.delete(id); }
  }, 60e3).unref();

  function drop(t) { transfers.delete(t.id); fs.rm(t.file, { force: true }, () => {}); }

  const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  const body = req => new Promise((ok, bad) => {
    let s = ''; req.on('data', c => { s += c; if (s.length > 1e5) req.destroy(); });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { bad(e); } }); req.on('error', bad);
  });
  const auth = req => { const id = tokens.get(req.headers['x-token'] || new URL(req.url, 'http://x').searchParams.get('token')); return id && devices.get(id); };

  const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Token');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    const url = new URL(req.url, 'http://x'), p = url.pathname, q = url.searchParams;

    try {
      if (p === '/api/info') return json(res, 200, { app: 'orbit-share', mode, addresses: mode === 'lan' ? lanAddresses() : [], port: server.address().port, publicUrl, maxBytes });

      // ---- live connection ----
      if (p === '/api/events') {
        const id = String(q.get('id') || '').slice(0, 64), secret = q.get('secret') || '';
        if (!id || !secret) return json(res, 400, { error: 'id and secret required' });
        let d = devices.get(id);
        if (d && d.secret !== hash(secret)) return json(res, 403, { error: 'id in use' });
        if (!d) { d = { id, secret: hash(secret), rooms: new Set() }; devices.set(id, d); }
        if (d.res) { try { d.res.end(); } catch {} }
        if (d.token) tokens.delete(d.token);
        d.token = crypto.randomBytes(18).toString('base64url'); tokens.set(d.token, id);
        Object.assign(d, {
          name: String(q.get('name') || 'Device').slice(0, 40), kind: String(q.get('kind') || 'device').slice(0, 12),
          color: /^#[0-9a-f]{6}$/i.test(q.get('color')) ? q.get('color') : '#2b50ff', res, lastSeen: Date.now(),
        });
        leaveAll(d);
        join(d, mode === 'lan' ? 'net:lan' : 'net:' + clientIp(req));
        for (const c of String(q.get('pairs') || '').split(',').filter(Boolean).slice(0, 10)) if (pairs.has(c)) join(d, pairs.get(c).room);
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
        res.write('retry: 2000\n\n');
        send(d, 'hello', { token: d.token, mode, pairs: [...d.rooms].filter(r => r.startsWith('p:')).map(r => r.slice(2)) });
        pushRosters();
        for (const t of transfers.values()) if (t.to === id && t.ready) send(d, 'incoming', offer(t));
        req.on('close', () => { if (d.res === res) { d.res = null; d.lastSeen = Date.now(); pushRosters(); } });
        return;
      }

      // ---- pairing by code (anyone, anywhere) ----
      if (p === '/api/pair/create' && req.method === 'POST') {
        const d = auth(req); if (!d) return json(res, 401, { error: 'not connected' });
        let code; do { code = String(crypto.randomInt(0, 1e6)).padStart(6, '0'); } while (pairs.has(code));
        pairs.set(code, { room: 'p:' + code, created: Date.now() });
        join(d, 'p:' + code);
        return json(res, 200, { code, expiresIn: 900 });
      }
      if (p === '/api/pair/join' && req.method === 'POST') {
        const d = auth(req); if (!d) return json(res, 401, { error: 'not connected' });
        const { code } = await body(req);
        const pr = pairs.get(String(code || '').replace(/\D/g, ''));
        if (!pr) return json(res, 404, { error: 'That code is wrong or expired.' });
        join(d, pr.room); pushRosters();
        return json(res, 200, { ok: true, code: pr.room.slice(2) });
      }

      // ---- send a file ----
      if (p === '/api/send' && req.method === 'POST') {
        const from = auth(req), to = devices.get(q.get('to'));
        if (!from) return json(res, 401, { error: 'not connected' });
        if (!to || !canReach(from, to)) return json(res, 404, { error: 'device not found' });
        const len = Number(req.headers['content-length'] || 0);
        if (maxBytes && len > maxBytes) return json(res, 413, { error: `Files up to ${Math.round(maxBytes / 1048576)} MB online` });
        const id = crypto.randomUUID(), file = path.join(tmpDir, id);
        const t = { id, from: from.id, to: to.id, name: path.basename(String(q.get('name') || 'file')).slice(0, 200) || 'file',
          size: 0, type: String(req.headers['content-type'] || 'application/octet-stream').slice(0, 100), file, created: Date.now(), ready: false };
        transfers.set(id, t);
        const out = fs.createWriteStream(file);
        let got = 0, killed = false;
        req.on('data', c => { got += c.length; if (maxBytes && got > maxBytes && !killed) { killed = true; req.unpipe(out); out.destroy(); drop(t); json(res, 413, { error: 'too large' }); req.destroy(); } });
        req.pipe(out);
        out.on('finish', () => { if (killed) return; t.size = got; t.ready = true; send(to, 'incoming', offer(t)); json(res, 200, { ok: true, id }); });
        req.on('aborted', () => { out.destroy(); drop(t); });
        return;
      }

      const m = p.match(/^\/api\/file\/([\w-]+)$/);
      if (m && req.method === 'GET') {
        const d = auth(req), t = transfers.get(m[1]);
        if (!t || !t.ready) return json(res, 404, { error: 'This file is no longer available.' });
        if (!d || d.id !== t.to) return json(res, 403, { error: 'not yours' });
        res.writeHead(200, { 'Content-Type': t.type, 'Content-Length': t.size, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(t.name)}` });
        fs.createReadStream(t.file).pipe(res);
        res.on('finish', () => { send(devices.get(t.from), 'delivered', { id: t.id }); drop(t); });
        return;
      }

      if (p === '/api/decline' && req.method === 'POST') {
        const d = auth(req), { id } = await body(req), t = transfers.get(id);
        if (t && d && d.id === t.to) { send(devices.get(t.from), 'declined', { id }); drop(t); }
        return json(res, 200, { ok: true });
      }

      if (p === '/api/text' && req.method === 'POST') {
        const d = auth(req), { to, text } = await body(req), o = devices.get(to);
        if (!d || !o || !canReach(d, o) || typeof text !== 'string') return json(res, 404, { error: 'device not found' });
        send(o, 'text', { from: d.id, name: d.name, text: text.slice(0, 20000) });
        return json(res, 200, { ok: true });
      }

      if (p === '/api/qr') {
        const text = String(q.get('text') || '').slice(0, 300);
        const svg = await QRCode.toString(text || 'orbit', { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0f1115', light: '#ffffff' } });
        res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' });
        return res.end(svg);
      }

      // ---- static files ----
      let rel = decodeURIComponent(p === '/' ? '/index.html' : p === '/about' ? '/about.html' : p);
      const full = path.normalize(path.join(webDir, rel));
      if (!full.startsWith(path.normalize(webDir))) return json(res, 403, { error: 'nope' });
      fs.stat(full, (err, st) => {
        if (err || !st.isFile()) return json(res, 404, { error: 'not found' });
        res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        fs.createReadStream(full).pipe(res);
      });
    } catch (e) { json(res, 500, { error: String(e.message || e) }); }
  });

  function offer(t) {
    const f = devices.get(t.from);
    return { id: t.id, name: t.name, size: t.size, type: t.type, from: f ? pub(f) : { name: 'Someone', kind: 'device', color: '#888888' } };
  }

  return new Promise((ok, bad) => {
    server.once('error', bad);
    server.listen(port, '0.0.0.0', () => ok({ server, mode, port: server.address().port, addresses: lanAddresses() }));
  });
}

module.exports = { startHub, lanAddresses };

if (require.main === module) {
  startHub().then(({ mode, port, addresses }) => {
    if (mode === 'public') return console.log(`Orbit Share (online mode) listening on :${port}`);
    console.log('\n  Orbit Share is running — works without internet\n');
    console.log(`  On this computer:   http://localhost:${port}`);
    for (const a of addresses) console.log(`  On phones/others:   http://${a}:${port}`);
    console.log('\n  Keep all devices on the same Wi-Fi or hotspot.\n');
  });
}
