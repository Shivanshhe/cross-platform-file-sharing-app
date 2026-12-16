/* Orbit Share client — runs in any browser, the desktop app and the phone apps. */
{
  'use strict';
  const $ = s => document.querySelector(s);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('orbit:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('orbit:' + k, JSON.stringify(v)); } catch {} },
  };
  const sess = {
    get(k, d) { try { const v = sessionStorage.getItem('orbit:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { sessionStorage.setItem('orbit:' + k, JSON.stringify(v)); } catch {} },
  };

  // ---------- icons (24px line icons) ----------
  const P = {
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    tablet: '<rect x="4.5" y="2.5" width="15" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    laptop: '<rect x="4" y="4.5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20"/>',
    desktop: '<rect x="2.5" y="3.5" width="19" height="13" rx="2"/><path d="M8 20.5h8M12 16.5v4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    wifi: '<path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16.1a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r=".6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    image: '<rect x="3" y="3.5" width="18" height="17" rx="2.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="m21 16-5-5-9 9.5"/>',
    file: '<path d="M14 2.5H7A2.5 2.5 0 0 0 4.5 5v14A2.5 2.5 0 0 0 7 21.5h10a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 2.5V8h5.5"/>',
    video: '<rect x="2.5" y="5.5" width="13" height="13" rx="2.5"/><path d="m15.5 10 6-3.5v11l-6-3.5"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    archive: '<rect x="3" y="3.5" width="18" height="5" rx="1.5"/><path d="M4.5 8.5v10A2 2 0 0 0 6.5 20.5h11a2 2 0 0 0 2-2v-10M10 12.5h4"/>',
    text: '<path d="M21 14.5a2 2 0 0 1-2 2H8l-5 4.5V5.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    clip: '<rect x="8" y="2.5" width="8" height="4" rx="1"/><path d="M16 4.5h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h2"/>',
    upload: '<path d="M12 15.5V3.5M7 8.5l5-5 5 5M4 15.5v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    down: '<path d="M12 3.5v12M7 10.5l5 5 5-5M4 15.5v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    qr: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h3v3h-3zM20.5 14v.01M17 20.5h3.5V17"/>',
    link: '<path d="M10 13.5a4.5 4.5 0 0 0 6.4.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.5 1.5"/><path d="M14 10.5a4.5 4.5 0 0 0-6.4-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5"/>',
    arrowUp: '<path d="M7 17 17 7M8 7h9v9"/>',
    arrowDown: '<path d="M17 7 7 17M16 17H7V8"/>',
  };
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.file}</svg>`;
  const fillIcons = (root = document) => root.querySelectorAll('[data-ic]').forEach(e => { e.innerHTML = ic(e.dataset.ic); });

  // ---------- this device ----------
  const ua = navigator.userAgent;
  const kind = /iPhone/.test(ua) ? 'iphone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ipad'
    : /Android/.test(ua) ? (/Mobile/.test(ua) ? 'android' : 'tablet') : /Windows/.test(ua) ? 'windows' : /Mac/.test(ua) ? 'mac' : /Linux|CrOS/.test(ua) ? 'linux' : 'device';
  const KIND = {
    iphone: ['iPhone', 'phone'], ipad: ['iPad', 'tablet'], android: ['Android', 'phone'], tablet: ['Tablet', 'tablet'],
    windows: ['Windows', 'desktop'], mac: ['Mac', 'laptop'], linux: ['Linux', 'desktop'], device: ['Device', 'desktop'],
  };
  const kindIcon = k => (KIND[k] || KIND.device)[1];
  const kindName = k => (KIND[k] || KIND.device)[0];
  const COLORS = ['#2b50ff', '#ff5a36', '#11a36a', '#7a3cff', '#e09a00', '#0a9cc2', '#e0457b', '#5b6170'];
  const ADJ = ['Amber', 'Swift', 'Quiet', 'Bright', 'Silver', 'Coral', 'Polar', 'Lunar', 'Solar', 'Cobalt', 'Velvet', 'Rapid'];
  const NOUN = ['Falcon', 'Otter', 'Comet', 'Maple', 'Harbor', 'Pixel', 'Nova', 'Cedar', 'Orbit', 'Heron', 'Atlas', 'Lynx'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));

  let me = store.get('me2');
  if (!me) { me = { id: rid(), secret: rid() + rid(), name: `${pick(ADJ)} ${pick(NOUN)}`, color: pick(COLORS) }; store.set('me2', me); }

  // ---------- locate the server ----------
  const CFG = window.ORBIT_CONFIG || {};
  const isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  let HUB = '', MODE = 'lan', INFO = {}, token = '';
  async function probe(base) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
    try { const r = await fetch(base + '/api/info', { signal: ctl.signal }); const j = await r.json(); return j.app === 'orbit-share' ? j : null; }
    catch { return null; } finally { clearTimeout(t); }
  }
  function normalize(s) {
    s = (s || '').trim().replace(/\/+$/, '');
    if (!s) return '';
    if (!/^https?:\/\//.test(s)) s = 'http://' + s;
    if (/^http:\/\//.test(s) && !/:\d+$/.test(s.replace(/^https?:\/\//, ''))) s += ':8765';
    return s;
  }

  async function boot() {
    fillIcons();
    let info;
    if (!isNative && /^https?:$/.test(location.protocol) && (info = await probe(''))) { HUB = ''; return start(info); }
    const saved = store.get('hub');
    if (saved && (info = await probe(saved))) { HUB = saved; return start(info); }
    showConnect(saved);
  }

  function showConnect(prefill) {
    $('#app').hidden = true; $('#connect').hidden = false;
    if (prefill) $('#hubInput').value = prefill.replace(/^https?:\/\//, '');
    const tryHub = async base => {
      $('#connectErr').textContent = '';
      const info = base && await probe(base);
      if (!info) { $('#connectErr').textContent = "Couldn't reach it. Check that both devices are on the same Wi-Fi and Orbit Share is open on the computer."; return; }
      store.set('hub', base); HUB = base; $('#connect').hidden = true; start(info);
    };
    if (CFG.publicUrl) { $('#goOnline').hidden = false; $('#goOnline').onclick = () => tryHub(CFG.publicUrl.replace(/\/+$/, '')); }
    $('#hubForm').onsubmit = e => { e.preventDefault(); tryHub(normalize($('#hubInput').value)); };
  }

  // ---------- main ----------
  const peers = new Map();
  let es;
  function start(info) {
    INFO = info; MODE = info.mode;
    $('#app').hidden = false;
    renderMe();
    $('#autoAccept').checked = store.get('auto', false);
    $('#autoAccept').onchange = e => store.set('auto', e.target.checked);
    $('#meBtn').onclick = $('#you').onclick = editMe;
    $('#connectBtn').onclick = $('#emptyConnect').onclick = () => connectDialog();
    $('#clearAct').onclick = () => { for (const [k, a] of acts) if (/ok|bad/.test(a.state)) acts.delete(k); renderActs(); };
    const m = location.hash.match(/pair=(\d{6})/);
    if (m) history.replaceState(null, '', location.pathname);
    connect().then(() => { if (m) joinCode(m[1]); });
    addEventListener('resize', layout);
    setupDrop();
    renderActs();
  }

  function connect() {
    return new Promise(ok => {
      if (es) es.close();
      const q = new URLSearchParams({ id: me.id, secret: me.secret, name: me.name, color: me.color, kind, pairs: sess.get('pairs', []).join(',') });
      es = new EventSource(`${HUB}/api/events?${q}`);
      es.addEventListener('hello', e => { const d = JSON.parse(e.data); token = d.token; sess.set('pairs', d.pairs); setMode(true); ok(); });
      es.addEventListener('error', () => setMode(false));
      es.addEventListener('roster', e => roster(JSON.parse(e.data)));
      es.addEventListener('incoming', e => incoming(JSON.parse(e.data)));
      es.addEventListener('text', e => gotText(JSON.parse(e.data)));
      es.addEventListener('delivered', e => outcome(JSON.parse(e.data).id, true));
      es.addEventListener('declined', e => outcome(JSON.parse(e.data).id, false));
    });
  }
  const api = (path, data) => fetch(HUB + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Token': token }, body: JSON.stringify(data || {}) })
    .then(async r => ({ ok: r.ok, ...(await r.json().catch(() => ({}))) })).catch(() => ({ ok: false, error: 'Connection lost' }));

  function setMode(on) {
    const el = $('#mode');
    el.classList.toggle('on', on);
    el.lastElementChild.textContent = !on ? 'Reconnecting' : MODE === 'lan' ? (innerWidth < 640 ? 'Offline mode' : 'Local network · works offline') : 'Online';
  }

  function renderMe() {
    $('#meName').textContent = me.name;
    $('#meIcon').innerHTML = ic(kindIcon(kind)); $('#meIcon').style.background = me.color;
    $('#youIcon').innerHTML = ic(kindIcon(kind));
  }

  function roster(list) {
    const ids = new Set(list.map(d => d.id));
    const fresh = list.filter(d => !peers.has(d.id) && d.via === 'code');
    if (fresh.length) { if (dlgType === 'pair') closeDialog(); toast('check', `${fresh[0].name} connected`); }
    for (const [id, p] of peers) if (!ids.has(id)) { p.el.classList.add('leaving'); setTimeout(() => p.el.remove(), 400); peers.delete(id); }
    for (const d of list) {
      let p = peers.get(d.id);
      if (!p) {
        const el = document.createElement('button');
        el.className = 'peer';
        el.innerHTML = `<span class="node"><svg class="prog" viewBox="0 0 88 88"><circle class="bar" cx="44" cy="44" r="42"/></svg><span class="ico"></span><span class="badge">${ic('check')}</span></span><span class="pn"></span><span class="ps"></span>`;
        el.onclick = () => sendMenu(d.id);
        $('#peers').appendChild(el);
        p = { el }; peers.set(d.id, p);
      }
      Object.assign(p, d);
      p.el.dataset.id = d.id;
      p.el.style.setProperty('--c', d.color);
      p.el.querySelector('.ico').innerHTML = ic(kindIcon(d.kind));
      p.el.querySelector('.pn').textContent = d.name;
      p.el.querySelector('.ps').textContent = kindName(d.kind) + (d.via === 'code' ? ' · paired' : '');
      p.el.setAttribute('aria-label', `Send to ${d.name}`);
    }
    const n = peers.size;
    $('#empty').hidden = n > 0;
    $('#stageTitle').textContent = n ? `${n} device${n > 1 ? 's' : ''} nearby` : 'Looking for devices';
    const touch = matchMedia('(pointer:coarse)').matches;
    $('#stageSub').textContent = n ? (touch ? 'Tap a device to send photos, files or text.' : 'Click a device to send, or drop files onto it.')
      : MODE === 'lan' ? 'Open Orbit Share on another device on this Wi-Fi.' : 'Devices on your network appear automatically. Anyone else can join with a code.';
    layout();
  }

  function layout() {
    const st = $('#stage').getBoundingClientRect();
    const R = parseFloat(getComputedStyle($('#stage')).getPropertyValue('--R')) || Math.min(st.width, st.height) * .4;
    const list = [...peers.values()];
    const inner = list.length <= 6 ? list.length : Math.ceil(list.length / 2);
    list.forEach((p, i) => {
      const ring = i < inner ? 0 : 1, count = ring ? list.length - inner : inner, idx = ring ? i - inner : i;
      const portrait = st.height > st.width * 1.1;
      const cy = $('#you').getBoundingClientRect().top + 48 - st.top; // centre of "You" inside the stage
      const r = Math.max(R * (ring ? .93 : .62), ring ? 200 : 150);
      const a = -Math.PI / 2 + (idx / count) * Math.PI * 2 + (ring ? Math.PI / count : 0) + (count === 2 && !portrait ? Math.PI / 2 : 0);
      const ry = portrait ? r * 1.2 : r;
      const x = Math.max(-st.width / 2 + 64, Math.min(st.width / 2 - 64, Math.cos(a) * r));
      const y = Math.max(-cy + 150, Math.min(st.height - cy - 80, Math.sin(a) * ry));
      p.el.style.transform = `translate(${x}px, ${y}px)`;
    });
  }

  // ---------- send ----------
  function sendMenu(id) {
    const p = peers.get(id); if (!p) return;
    dialog(`<h3>Send to ${esc(p.name)}</h3><p class="sub">${esc(kindName(p.kind))}${p.via === 'code' ? ' · paired with a code' : ' · on your network'}</p>
      ${[['media', 'image', 'Photos and videos', 'From your gallery'], ['files', 'file', 'Files', 'Documents, music, anything'], ['text', 'text', 'Message or link', 'Type or paste text'], ['clip', 'clip', 'Clipboard', 'Send what you copied']]
        .map(([a, i, t, s]) => `<button class="option" data-a="${a}"><span class="opt-ico">${ic(i)}</span><span class="opt-text"><b>${t}</b><small>${s}</small></span>${ic('chevron')}</button>`).join('')}
      <div class="row"><button class="btn ghost" data-a="close">Cancel</button></div>`, async a => {
      if (a === 'close') return closeDialog();
      if (a === 'media' || a === 'files') {
        closeDialog();
        const f = $('#filePick'); f.accept = a === 'media' ? 'image/*,video/*' : ''; f.value = '';
        f.onchange = () => sendFiles(id, [...f.files]); f.click();
      }
      if (a === 'text') textDialog(id);
      if (a === 'clip') {
        try { const t = await navigator.clipboard.readText(); closeDialog(); t ? sendText(id, t) : toast('x', 'Your clipboard is empty'); }
        catch { textDialog(id); }
      }
    });
  }

  function textDialog(id) {
    const p = peers.get(id);
    dialog(`<h3>Message ${esc(p.name)}</h3><p class="sub">A note, a link, a Wi-Fi password, anything.</p>
      <textarea id="txt" class="field" placeholder="Type or paste here"></textarea>
      <div class="row"><button class="btn ghost" data-a="close">Cancel</button><button class="btn primary" data-a="send">Send</button></div>`, a => {
      if (a === 'close') return closeDialog();
      const t = $('#txt').value; if (t.trim()) { closeDialog(); sendText(id, t); }
    });
    setTimeout(() => $('#txt').focus(), 50);
  }

  async function sendText(id, text) {
    const p = peers.get(id);
    packet(p);
    const r = await api('/api/text', { to: id, text });
    addAct({ dir: 'out', kind: 'text', name: text.trim().slice(0, 80), peer: p.name, state: r.ok ? 'ok' : 'bad', label: r.ok ? 'Delivered' : 'Failed' });
    if (r.ok) flashDone(p);
  }

  async function sendFiles(id, files) {
    const p = peers.get(id); if (!p || !files.length) return;
    const max = INFO.maxBytes || 0;
    const total = files.reduce((s, f) => s + f.size, 0); let base = 0;
    p.el.classList.add('busy');
    for (const f of files) {
      const a = addAct({ dir: 'out', kind: iconFor(f.type, f.name), name: f.name, size: f.size, peer: p.name, state: 'run', label: 'Sending', pct: 0, thumb: thumbFor(f) });
      if (max && f.size > max) { updAct(a, { state: 'bad', label: `Too large (max ${size(max)})` }); base += f.size; continue; }
      packet(p);
      const r = await upload(id, f, sent => { updAct(a, { pct: sent / (f.size || 1) }); setRing(p, total ? (base + sent) / total : 1); });
      base += f.size;
      if (r.ok) { a.tid = r.id; updAct(a, { state: 'wait', label: `Waiting for ${p.name}`, pct: null }); }
      else updAct(a, { state: 'bad', label: r.error || 'Failed', pct: null });
    }
    p.el.classList.remove('busy'); setRing(p, 0);
  }

  function upload(to, file, onProg) {
    return new Promise(res => {
      const x = new XMLHttpRequest();
      x.open('POST', `${HUB}/api/send?${new URLSearchParams({ to, name: file.name || 'file' })}`);
      x.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      x.setRequestHeader('X-Token', token);
      x.upload.onprogress = e => e.lengthComputable && onProg(e.loaded);
      x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} res({ ok: x.status === 200, ...j }); };
      x.onerror = () => res({ ok: false, error: 'Connection lost' });
      x.send(file);
    });
  }

  function outcome(tid, ok) {
    for (const a of acts.values()) if (a.tid === tid) {
      updAct(a, ok ? { state: 'ok', label: 'Delivered' } : { state: 'bad', label: 'Declined' });
      const p = [...peers.values()].find(p => p.name === a.peer);
      if (ok && p) flashDone(p);
    }
  }

  // ---------- receive ----------
  function incoming(o) {
    if ([...acts.values()].some(a => a.tid === o.id && a.dir === 'in')) return;
    const a = addAct({ dir: 'in', tid: o.id, offer: o, kind: iconFor(o.type, o.name), name: o.name, size: o.size, peer: o.from.name, state: 'wait', label: 'Waiting for you' });
    if ($('#autoAccept').checked) return accept(a);
    buzz();
    if (dlgType !== 'accept') askAccept(a);
  }

  function askAccept(a) {
    const o = a.offer;
    dialog(`<div class="file-hero">${ic(iconFor(o.type, o.name))}</div>
      <h3>${esc(o.from.name)} wants to send you a file</h3>
      <p class="sub"><span class="fname">${esc(o.name)}</span> · ${size(o.size)}</p>
      <div class="row"><button class="btn ghost" data-a="no">Decline</button><button class="btn primary" data-a="yes">Accept</button></div>`, act => {
      closeDialog();
      act === 'yes' ? accept(a) : decline(a);
      const next = [...acts.values()].find(x => x.dir === 'in' && x.state === 'wait' && x !== a);
      if (next) setTimeout(() => askAccept(next), 250);
    }, 'accept');
  }

  function decline(a) { api('/api/decline', { id: a.tid }); updAct(a, { state: 'bad', label: 'Declined' }); }

  async function accept(a) {
    const o = a.offer, url = `${HUB}/api/file/${o.id}?token=${encodeURIComponent(token)}`;
    if (!isNative && o.size > 700 * 1048576) {
      const l = document.createElement('a'); l.href = url; l.download = o.name; l.click();
      return updAct(a, { state: 'ok', label: 'Saving to Downloads' });
    }
    updAct(a, { state: 'run', label: 'Receiving', pct: 0 });
    const blob = await new Promise(res => {
      const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'blob';
      x.onprogress = e => updAct(a, { pct: e.loaded / (e.total || o.size || 1) });
      x.onload = () => res(x.status === 200 ? x.response : null); x.onerror = () => res(null); x.send();
    });
    if (!blob) return updAct(a, { state: 'bad', label: 'Failed', pct: null });
    a.url = URL.createObjectURL(blob);
    if (/^image\//.test(o.type)) a.thumb = a.url;
    await save(blob, o.name, a.url);
    updAct(a, { state: 'ok', label: isNative ? 'Saved' : 'Saved to Downloads', pct: null });
    toast('check', `Received ${o.name}`);
  }

  async function save(blob, name, url) {
    const cap = window.Capacitor && window.Capacitor.Plugins;
    if (isNative && cap && cap.Filesystem) {
      const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
      const res = await cap.Filesystem.writeFile({ path: `Orbit Share/${name}`, data: b64, directory: 'DOCUMENTS', recursive: true });
      if (cap.Share) cap.Share.share({ title: name, url: res.uri }).catch(() => {});
      return;
    }
    const l = document.createElement('a'); l.href = url; l.download = name;
    document.body.appendChild(l); l.click(); l.remove();
  }

  function gotText({ from, name, text }) {
    buzz();
    addAct({ dir: 'in', kind: 'text', name: text.trim().slice(0, 80), peer: name, state: 'ok', label: 'Message', text });
    showText(name, text);
  }
  function showText(name, text) {
    const link = /^https?:\/\/\S+$/.test(text.trim());
    dialog(`<div class="file-hero">${ic(link ? 'link' : 'text')}</div><h3>Message from ${esc(name)}</h3><p class="sub"></p>
      <div class="msg">${esc(text)}</div>
      <div class="row"><button class="btn ghost" data-a="close">Close</button>${link ? `<a class="btn ghost" href="${esc(text.trim())}" target="_blank" rel="noopener">Open link</a>` : ''}<button class="btn primary" data-a="copy">Copy</button></div>`, async a => {
      if (a === 'copy') { try { await navigator.clipboard.writeText(text); toast('check', 'Copied'); } catch { toast('x', 'Select the text to copy it'); return; } }
      closeDialog();
    });
  }

  // ---------- activity list ----------
  const acts = new Map(); let seq = 0;
  function addAct(a) { a.key = ++seq; a.time = Date.now(); acts.set(a.key, a); renderActs(); return a; }
  function updAct(a, patch) {
    Object.assign(a, patch);
    const li = document.querySelector(`[data-k="${a.key}"]`);
    if (li && patch.pct != null && Object.keys(patch).length === 1) { li.querySelector('.track i').style.width = Math.round(a.pct * 100) + '%'; return; }
    renderActs();
  }
  function renderActs() {
    const list = [...acts.values()].reverse();
    $('#actEmpty').hidden = list.length > 0;
    $('#clearAct').hidden = !list.some(a => /ok|bad/.test(a.state));
    $('#actList').innerHTML = list.map(a => `<li class="item ${a.state}" data-k="${a.key}">
      <span class="ti">${a.thumb ? `<img src="${a.thumb}" alt="">` : ic(a.kind)}</span>
      <span><b>${esc(a.name || 'Message')}</b><small>${ic(a.dir === 'out' ? 'arrowUp' : 'arrowDown')}${a.dir === 'out' ? 'To' : 'From'} ${esc(a.peer)}${a.size != null ? ' · ' + size(a.size) : ''} · <span class="st">${esc(a.label)}${a.state === 'run' && a.pct != null ? '' : ''}</span></small></span>
      <span class="acts">${a.dir === 'in' && a.state === 'wait' ? `<button class="btn ghost" data-x="no">Decline</button><button class="btn primary" data-x="yes">Accept</button>`
        : a.url ? `<button class="btn ghost" data-x="open">Open</button>` : a.text ? `<button class="btn ghost" data-x="view">View</button>` : ''}</span>
      ${a.state === 'run' ? `<span class="track"><i style="width:${Math.round((a.pct || 0) * 100)}%"></i></span>` : ''}</li>`).join('');
  }
  $('#actList').addEventListener('click', e => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    const a = acts.get(Number(b.closest('[data-k]').dataset.k)); if (!a) return;
    if (b.dataset.x === 'yes') accept(a);
    if (b.dataset.x === 'no') decline(a);
    if (b.dataset.x === 'open') window.open(a.url, '_blank');
    if (b.dataset.x === 'view') showText(a.peer, a.text);
  });

  // ---------- connect another device ----------
  async function connectDialog(tab) {
    if (MODE === 'lan') {
      const addr = (INFO.addresses || [])[0];
      const link = HUB || (addr ? `http://${addr}:${INFO.port}` : location.origin);
      dialog(`<h3>Connect a device</h3><p class="sub">Works with no internet. Just use the same Wi-Fi or hotspot.</p>
        <div class="qr" id="qr"></div>
        <div class="addr">${esc(link.replace(/^https?:\/\//, ''))}</div>
        <ol class="steps"><li>Connect the phone or computer to the same Wi-Fi as this one.</li><li>Scan the code with the camera, or type the address into a browser or the Orbit Share app.</li><li>It appears on the radar. Tap it to send.</li></ol>
        <div class="row"><button class="btn primary" data-a="close">Done</button></div>`, closeDialog);
      loadQr(link + '/');
      return;
    }
    tab = tab || 'share';
    const pairs = sess.get('pairs', []);
    dialog(`<h3>Connect a device</h3><p class="sub">Devices on your network appear automatically. For anyone else, share a code.</p>
      <div class="seg"><button data-a="tab-share" class="${tab === 'share' ? 'on' : ''}">Share a code</button><button data-a="tab-enter" class="${tab === 'enter' ? 'on' : ''}">Enter a code</button></div>
      ${tab === 'share' ? `<div class="center"><div class="code" id="code">······</div><p class="small">Ask the other person to open Orbit Share and enter this code, or scan:</p><div class="qr" id="qr"></div><p class="small" id="exp"></p></div>`
        : `<div class="digits" id="digits">${'<input inputmode="numeric" maxlength="1" autocomplete="one-time-code" />'.repeat(6)}</div><p class="err" id="codeErr"></p>`}
      <div class="row"><button class="btn ghost" data-a="close">Close</button>${tab === 'enter' ? '<button class="btn primary" data-a="join">Connect</button>' : ''}</div>`, a => {
      if (a === 'close') return closeDialog();
      if (a === 'tab-share') return connectDialog('share');
      if (a === 'tab-enter') return connectDialog('enter');
      if (a === 'join') joinCode([...document.querySelectorAll('#digits input')].map(i => i.value).join(''));
    }, 'pair');
    if (tab === 'share') {
      const r = await api('/api/pair/create');
      if (!r.ok) { $('#code').textContent = '—'; return; }
      sess.set('pairs', [...new Set([...pairs, r.code])]);
      $('#code').textContent = r.code.slice(0, 3) + ' ' + r.code.slice(3);
      loadQr(`${CFG.publicUrl || location.origin}/#pair=${r.code}`);
      const end = Date.now() + r.expiresIn * 1000;
      const tick = () => { const el = $('#exp'); if (!el) return; const s = Math.max(0, Math.round((end - Date.now()) / 1000)); el.textContent = s ? `New devices can join for ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'This code has expired'; if (s) setTimeout(tick, 1000); };
      tick();
    } else {
      const ins = [...document.querySelectorAll('#digits input')];
      ins.forEach((inp, i) => {
        inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(-1); if (inp.value && ins[i + 1]) ins[i + 1].focus(); if (ins.every(x => x.value)) joinCode(ins.map(x => x.value).join('')); };
        inp.onkeydown = e => { if (e.key === 'Backspace' && !inp.value && ins[i - 1]) ins[i - 1].focus(); };
        inp.onpaste = e => { const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (d.length === 6) { e.preventDefault(); d.split('').forEach((c, j) => ins[j].value = c); joinCode(d); } };
      });
      ins[0].focus();
    }
  }
  async function joinCode(code) {
    if (!/^\d{6}$/.test(code)) { const e = $('#codeErr'); if (e) e.textContent = 'Enter all 6 digits.'; return; }
    const r = await api('/api/pair/join', { code });
    if (!r.ok) { const e = $('#codeErr'); if (e) e.textContent = r.error || 'That code did not work.'; else toast('x', r.error || 'That code did not work'); return; }
    sess.set('pairs', [...new Set([...sess.get('pairs', []), r.code])]);
    closeDialog();
  }
  async function loadQr(text) {
    const r = await fetch(`${HUB}/api/qr?text=${encodeURIComponent(text)}`).catch(() => null);
    const el = $('#qr'); if (el && r && r.ok) el.innerHTML = await r.text();
  }

  // ---------- profile ----------
  function editMe() {
    let col = me.color;
    dialog(`<h3>Your device</h3><p class="sub">This is how others see you.</p>
      <label class="label" for="nm">Name</label><input id="nm" class="field" maxlength="40" value="${esc(me.name)}" />
      <span class="label">Colour</span><div class="swatches">${COLORS.map(c => `<button data-c="${c}" style="--c:${c}" class="${c === me.color ? 'sel' : ''}" aria-label="Colour ${c}"></button>`).join('')}</div>
      <div class="row"><button class="btn ghost" data-a="close">Cancel</button><button class="btn primary" data-a="save">Save</button></div>
      ${HUB ? '<div class="row"><button class="btn ghost" data-a="hub">Switch connection</button></div>' : ''}`, a => {
      if (a === 'hub') { store.set('hub', ''); location.reload(); return; }
      if (a === 'save') { me.name = $('#nm').value.trim().slice(0, 40) || me.name; me.color = col; store.set('me2', me); renderMe(); connect(); toast('check', 'Saved'); }
      closeDialog();
    });
    document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { col = b.dataset.c; document.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('sel', x === b)); });
  }

  // ---------- drag and drop ----------
  function setupDrop() {
    let depth = 0;
    const over = t => document.querySelectorAll('.peer').forEach(p => p.classList.toggle('over', p === t));
    addEventListener('dragenter', e => { if (e.dataTransfer.types.includes('Files')) { depth++; $('#drop').hidden = false; } });
    addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; $('#drop').hidden = true; over(null); } });
    addEventListener('dragover', e => { e.preventDefault(); over(e.target.closest && e.target.closest('.peer')); });
    addEventListener('drop', e => {
      e.preventDefault(); depth = 0; $('#drop').hidden = true;
      const t = e.target.closest && e.target.closest('.peer'); over(null);
      const files = [...e.dataTransfer.files]; if (!files.length) return;
      if (t) return sendFiles(t.dataset.id, files);
      if (peers.size === 1) return sendFiles([...peers.keys()][0], files);
      toast('upload', peers.size ? 'Drop the files onto a device' : 'No devices connected yet');
    });
  }

  // ---------- UI helpers ----------
  let onAct, dlgType = '';
  function dialog(html, handler, type = '') { $('#dlgBox').innerHTML = html; onAct = handler; dlgType = type; $('#dlg').hidden = false; }
  function closeDialog() { $('#dlg').hidden = true; onAct = null; dlgType = ''; }
  $('#dlgBox').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && onAct) onAct(b.dataset.a); });
  $('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDialog(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#dlg').hidden) closeDialog(); });

  function toast(icon, text) {
    const el = document.createElement('div'); el.className = 'toast';
    el.innerHTML = ic(icon) + '<span></span>'; el.lastChild.textContent = text;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 250); }, 3000);
  }

  function setRing(p, pct) { p.el.querySelector('.bar').style.strokeDashoffset = 263.9 * (1 - pct); }
  function flashDone(p) { if (!p || !p.el) return; p.el.classList.add('done'); setTimeout(() => p.el.classList.remove('done'), 2200); }

  function packet(p) {
    if (!p || !p.el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = $('#youIcon').getBoundingClientRect(), b = p.el.querySelector('.node').getBoundingClientRect();
    const sx = a.left + a.width / 2, sy = a.top + a.height / 2, ex = b.left + b.width / 2, ey = b.top + b.height / 2;
    const mx = (sx + ex) / 2 - (ey - sy) * .25, my = (sy + ey) / 2 + (ex - sx) * .25;
    const frames = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; frames.push({ transform: `translate(${u * u * sx + 2 * u * t * mx + t * t * ex}px,${u * u * sy + 2 * u * t * my + t * t * ey}px) scale(${.6 + Math.sin(t * Math.PI) * .6})`, opacity: t > .92 ? 0 : 1 }); }
    for (let k = 0; k < 3; k++) {
      const d = document.createElement('div'); d.className = 'packet'; d.style.opacity = 0; if (k) d.style.filter = `opacity(${.5 - k * .15})`;
      document.body.appendChild(d);
      d.animate(frames, { duration: 750, delay: k * 60, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' }).onfinish = () => d.remove();
    }
  }

  function buzz() { try { navigator.vibrate && navigator.vibrate(30); } catch {} }
  function size(b) { const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; b = b || 0; while (b >= 1024 && i < 4) { b /= 1024; i++; } return (i ? b.toFixed(b < 10 ? 1 : 0) : b) + ' ' + u[i]; }
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function iconFor(type = '', name = '') {
    if (/^image\//.test(type)) return 'image'; if (/^video\//.test(type)) return 'video'; if (/^audio\//.test(type)) return 'music';
    if (/zip|rar|7z|tar|gz/i.test(type + name)) return 'archive'; return 'file';
  }
  function thumbFor(f) { return /^image\//.test(f.type) && f.size < 15e6 ? URL.createObjectURL(f) : null; }

  boot();
}
