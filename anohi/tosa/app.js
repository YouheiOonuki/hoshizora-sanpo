'use strict';
/* 画面。計算は sora.js、絵の置き場所は haichi.js、点と地図の線は ten.js、本文の字は ku.js。
   保存は、1 月 20 日の「山から」と「海から」の点を見た事だけ（localStorage）。日と点は URL の ?d= と ?p= */
(function () {
  const S = window.AnohiTosa, H = window.AnohiTosaE, muki = window.AnohiMuki, NS = 'http://www.w3.org/2000/svg', $ = (id) => document.getElementById(id);
  const scene = $('scene'), cv = $('paint'), map = $('map'), rg = $('ten'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const JI = '#f7f4ea', SHU = '#ff9d7f', BACK = 'rgba(16,19,22,.86)', FONT = getComputedStyle(document.body).fontFamily, CREDIT = '地理院タイル（標高タイル（基盤地図情報数値標高モデル））を加工して作成';
  const el = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
  let { d, i } = S.parse(new URLSearchParams(location.search)), raf = 0;
  const last = { 8: S.find(8, S.DAYS[8].open), 20: S.find(20, S.DAYS[20].open) }; last[d] = i;

  /* ---- 見た点。20 日に、山から出る点と海から出る点の両方を見た時に、一覧に印が付く ---- */
  const KEY = 'hoshizora-sanpo_anohi-tosa', seen = new Set(), been = new Set();
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) for (const s of ['yama', 'umi']) if (v.includes(s)) seen.add(s); } catch (e) { /* 読めない時は無しから */ }
  function note(day, k) { been.add(S.PTS[day][k].id); if (day !== 20) return; const s = S.PTS[20][k].deg == null ? 'umi' : 'yama'; if (seen.has(s)) return; seen.add(s); try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch (e) { /* 保存できない時は残さない */ } }

  /* ---- 月の絵。墨の濃淡で、近い山ほど濃い ---- */
  const WIDE = new Map(); let mx = null;
  const wide = (t, z) => { const k = t + z; if (!WIDE.has(k)) { mx = mx || document.createElement('canvas').getContext('2d'); mx.font = `700 ${z}px ${FONT}`; WIDE.set(k, mx.measureText(t).width); } return WIDE.get(k); };
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  function say(x, t, px, py, sz, al, col, back, w) { x.font = `${w || 700} ${sz}px ${FONT}`; x.textAlign = al; if (back) { x.strokeStyle = back; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeText(t, px, py); } x.fillStyle = col; x.fillText(t, px, py); }
  function lit(x, r, f) { const t = r * (1 - 2 * f); x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); x.ellipse(0, 0, Math.abs(t), r, 0, Math.PI / 2, -Math.PI / 2, t > 0); x.closePath(); }
  function disc(x, V, q, r, dark, light) { const px = V.X(q.moon.az), py = V.Y(q.moon.alt); x.save(); x.translate(px, py); x.fillStyle = dark; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.rotate(muki(q.moon, q.sun) * Math.PI / 180); lit(x, r, q.moon.illum); x.fillStyle = light; x.fill(); x.restore(); }
  const INK = [['#0e1215', '#4d565b'], ['#2b3238', '#6b757a'], ['#4c565c', '#87918f']];

  /** 山。3 枚の稜線を遠い順に。k = 線の太さを拡大図で保つための倍率 */
  function yama(x, V, hy, k = 1) {
    const { p, X, Y } = V, n0 = Math.max(0, Math.floor((V.a0 - p.k[0]) * 4)), n1 = Math.min(p.top.length - 1, Math.ceil((V.a1 - p.k[0]) * 4));
    for (let b = 2; b >= 0; b--) {
      const B = p.bands[b]; if (!B.slice(n0, n1 + 1).some((v) => v != null)) continue;
      const y = (n) => (B[n] == null ? hy + 1 : Math.min(hy + 1, Y(B[n]))), a = (n) => X(p.k[0] + n / 4), hi = Math.min(...Array.from({ length: n1 - n0 + 1 }, (_, n) => y(n0 + n)));
      x.beginPath(); x.moveTo(a(n0), hy + 1); for (let n = n0; n <= n1; n++) x.lineTo(a(n), y(n)); x.lineTo(a(n1), hy + 1); x.closePath(); const q = x.createLinearGradient(0, hi, 0, hy); q.addColorStop(0, INK[b][0]); q.addColorStop(1, INK[b][1]); x.fillStyle = q; x.fill();
      x.beginPath(); for (let n = n0; n <= n1; n++) (n === n0 || B[n] == null ? x.moveTo(a(n), y(n)) : x.lineTo(a(n), y(n))); x.strokeStyle = 'rgba(236,236,226,.42)'; x.lineWidth = 1 / k; x.stroke();
    }
  }
  function draw(x, G, day, k, t) {
    const V = H.view(G, day, k), { p, c, x0, x1, s, X, Y, r } = V, { w, h, hy, small } = G, now = t == null ? c : S.sky(day, t, p), mX = X(now.moon.az), mY = Y(now.moon.alt), rn = rnd(935);
    x.save(); x.beginPath(); x.rect(x0, 0, x1 - x0, h); x.clip();
    const g = x.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, '#343c43'); g.addColorStop(.6, '#5b656a'); g.addColorStop(1, '#8b9494'); x.fillStyle = g; x.fillRect(x0, 0, x1 - x0, hy);
    const R = Math.max(90, r * 9), gl = x.createRadialGradient(mX, mY, r, mX, mY, R); gl.addColorStop(0, 'rgba(255,246,222,.5)'); gl.addColorStop(.35, 'rgba(255,246,222,.16)'); gl.addColorStop(1, 'rgba(255,246,222,0)'); x.fillStyle = gl; x.fillRect(mX - R, mY - R, R * 2, R * 2);
    x.lineCap = 'round'; for (let n = 0; n < 7; n++) { const y = hy * (.08 + .1 * n + .04 * rn()), a = x0 + rn() * (x1 - x0), L = (x1 - x0) * (.2 + .35 * rn()), q = x.createLinearGradient(a - L / 2, 0, a + L / 2, 0); q.addColorStop(0, 'rgba(226,228,222,0)'); q.addColorStop(.5, 'rgba(226,228,222,.10)'); q.addColorStop(1, 'rgba(226,228,222,0)'); x.fillStyle = q; x.fillRect(a - L / 2, y, L, 3 + rn() * 9); }   // 薄い雲の筋
    const M = H.moons(G, V, day); for (const o of M) if (!o.hid) { x.globalAlpha = .42; disc(x, V, o.q, r, 'rgba(32,38,44,.5)', '#f3ecd8'); x.globalAlpha = 1; }
    disc(x, V, now, r, '#5c646a', '#fffaf0');
    // 海。陸が水平線の上に出ない方位だけに見える
    const sea = x.createLinearGradient(0, hy, 0, h); sea.addColorStop(0, '#59646a'); sea.addColorStop(.4, '#333c43'); sea.addColorStop(1, '#1b2126'); x.fillStyle = sea; x.fillRect(x0, hy, x1 - x0, h - hy);
    if (c.sea) { for (let n = 0; n < 150; n++) { const q = Math.pow(rn(), 1.3), y = hy + 2 + q * (h - hy), L = (8 + rn() * 40) * (.4 + q); x.fillStyle = `rgba(${n % 2 ? '214,220,218' : '14,18,22'},${.08 + .12 * rn()})`; x.fillRect(x0 + rn() * (x1 - x0) - L / 2, y, L, 1 + q); } for (let n = 0; n < 130; n++) { const q = rn(), u = rn() + rn() - 1, y = hy + 1 + q * (h - hy), L = 5 + rn() * (7 + 20 * q); x.fillStyle = `rgba(255,246,222,${(.7 - .5 * q) * (1 - Math.abs(u) * .7)})`; x.fillRect(mX + u * (r * 1.3 + q * 34) - L / 2, y, L, 1.2 + q * 1.6); } }
    const land = p.top.some((v) => v != null); yama(x, V, hy);
    if (land) { const q = x.createLinearGradient(0, hy, 0, h); q.addColorStop(0, '#343b40'); q.addColorStop(1, '#15191d'); x.fillStyle = q; x.fillRect(x0, hy, x1 - x0, h - hy); }
    if (c.sea) boat(x, G, V);
    for (const o of M) if (o.hid) { x.strokeStyle = 'rgba(255,250,240,.6)'; x.lineWidth = 1.3; x.setLineDash([3, 3]); x.beginPath(); x.arc(o.x, o.y, r, 0, 7); x.stroke(); x.setLineDash([]); }   // 山の後ろの月
    if (!c.sea) { x.strokeStyle = JI; x.lineWidth = 1.3; x.setLineDash([7, 5]); x.beginPath(); x.moveTo(x0, hy); x.lineTo(x1, hy); x.stroke(); x.setLineDash([]); } else { x.fillStyle = 'rgba(247,244,234,.6)'; x.fillRect(x0, hy - .5, x1 - x0, 1); }
    const L = H.labels(G, V, day, wide); if (L.bar) { x.strokeStyle = SHU; x.lineWidth = 2; const { x: bx, y0, y1 } = L.bar; x.beginPath(); x.moveTo(bx - 5, y0); x.lineTo(bx + 5, y0); x.moveTo(bx, y0); x.lineTo(bx, y1); x.moveTo(bx - 5, y1); x.lineTo(bx + 5, y1); x.stroke(); }
    for (const q of L) { if (q.kind === 'moon' && t != null) continue; say(x, q.t, q.x, q.y + q.h * .8, q.sz, 'left', q.kind === 'deg' ? SHU : JI, BACK); if (q.kind === 'az') { x.fillStyle = JI; x.fillRect(q.at - .5, hy, 1, 6); } }
    const Z = H.zoom(G, V, L); if (Z) maru(x, G, V, Z, now);
    x.restore();
    // 本文の字
    const px = x0 ? 0 : x1, pw = w - (x1 - x0); x.fillStyle = '#ece7da'; x.fillRect(px, 0, pw, h); const cols = KU.slice(day === 8 ? 0 : 2, day === 8 ? 2 : 5), z = Math.min((h - 40) / 780, (G.pw - (small ? 8 : 22)) / cols.length / 112), left = px + pw / 2 - cols.length * 112 * z / 2;
    cols.forEach((q, n) => { x.save(); x.translate(left + (cols.length - 1 - n) * 112 * z + 6 * z, small ? 24 : 26); x.scale(z, z); x.fillStyle = '#1f2429'; x.fill(new Path2D(q.d)); x.restore(); });
  }
  /** 拡大図。月と稜線のまわりを、同じ形のまま丸の中に描く */
  function maru(x, G, V, Z, now) {
    const { r } = V, { hy } = G, a = Math.atan2(Z.y - Z.cy, Z.x - Z.cx), q = r + 4, e = Math.hypot(Z.x - Z.cx, Z.y - Z.cy) - Z.R;
    x.strokeStyle = JI; x.lineWidth = 1.3; x.beginPath(); x.arc(Z.cx, Z.cy, q, 0, 7); x.stroke(); x.beginPath(); x.moveTo(Z.cx + Math.cos(a) * q, Z.cy + Math.sin(a) * q); x.lineTo(Z.cx + Math.cos(a) * e, Z.cy + Math.sin(a) * e); x.stroke();
    x.save(); x.beginPath(); x.arc(Z.x, Z.y, Z.R, 0, 7); x.clip(); x.fillStyle = '#6d777b'; x.fillRect(Z.x - Z.R, Z.y - Z.R, Z.R * 2, Z.R * 2); x.translate(Z.x, Z.y); x.scale(Z.k, Z.k); x.translate(-Z.cx, -Z.cy); disc(x, V, now, r, '#5c646a', '#fffaf0'); yama(x, V, hy, Z.k); x.restore();
    x.strokeStyle = JI; x.lineWidth = 2; x.beginPath(); x.arc(Z.x, Z.y, Z.R, 0, 7); x.stroke(); say(x, Z.t, Z.x, Z.y + Z.R - 9, Z.sz, 'center', JI, BACK);
  }
  /* 船。海から出る点だけに描く */
  function boat(x, G, V) {
    const u = G.small ? .62 : .9, px = V.rise ? V.x1 - (G.small ? 56 : 110) : V.x0 + (G.small ? 56 : 110), py = G.hy + (G.small ? 54 : 64); x.save(); x.translate(px, py); x.scale(V.rise ? -u : u, u); x.fillStyle = '#080b0d';
    x.beginPath(); x.moveTo(-62, -12); x.quadraticCurveTo(-44, 8, -8, 9); x.lineTo(34, 9); x.quadraticCurveTo(56, 6, 66, -16); x.quadraticCurveTo(44, -3, 6, -3); x.quadraticCurveTo(-36, -3, -62, -12); x.fill();
    x.fillRect(-20, -22, 3, 20); x.fillRect(22, -22, 3, 20); x.beginPath(); x.moveTo(-28, -20); x.quadraticCurveTo(2, -34, 33, -20); x.lineTo(33, -17); x.lineTo(-28, -17); x.fill(); x.fillStyle = 'rgba(247,244,234,.35)'; x.fillRect(-60, -11.5, 20, 1); x.fillRect(-26, -21, 56, 1); x.restore();
  }

  let G = null, ctx = null;
  function build() { const w = scene.clientWidth, h = scene.clientHeight, r = Math.min(2, devicePixelRatio || 1); G = H.size(w, h); cv.width = w * r; cv.height = h * r; ctx = cv.getContext('2d'); ctx.scale(r, r); take(); paint(); chart(); }
  const paint = (t) => draw(ctx, G, d, i, t);

  /* ---- 地図 ---- */
  let mu = 1;
  const PLACES = { 8: [['浦戸', 33.4995, 133.571, 0, 24, 'middle'], ['池', 33.529, 133.59, -2, -12, 'end'], ['十市', 33.5296, 133.6076, -6, -14, 'start'], ['前浜', 33.535, 133.668, 4, -14, 'start'], ['奈半利', 33.4244, 134.006, -6, -30, 'end'], ['土佐湾', 33.462, 133.76, 0, 0, 'middle', 'umi']], 20: [['室津港', 33.2868, 134.146, 14, -12, 'start'], ['津呂', 33.2684, 134.1602, 14, -4, 'start'], ['白浜', 33.2495, 134.1815, 4, 25, 'start'], ['室戸岬', 33.2425, 134.1765, 0, 22, 'middle']] };
  function chart() {
    const M = S.MAP[d], W = map.clientWidth || 300; mu = M.w / W; map.textContent = ''; map.setAttribute('viewBox', `0 0 ${M.w} ${M.h}`); map.dataset.day = d;
    el('path', { d: M.land, class: 'riku' }, map); M.hills.forEach((h, n) => el('path', { d: h, class: 'yama y' + n, 'fill-rule': 'evenodd' }, map)); el('path', { d: M.land, class: 'kishi', 'stroke-width': 1.4 * mu }, map);
    el('g', { id: 'sen' }, map); const g = el('g', { id: 'tens' }, map);
    S.PTS[d].forEach((p, n) => { const q = S.onMap(d, p.la, p.lo); el('circle', { cx: q.x.toFixed(1), cy: q.y.toFixed(1), r: (S.NAME[p.id] ? 5 : 3.6) * mu, 'stroke-width': 1.5 * mu, 'data-n': n }, g); });
    for (const [t, la, lo, dx, dy, an, c] of PLACES[d]) { const q = S.onMap(d, la, lo); el('text', { x: q.x + dx * mu, y: q.y + dy * mu, 'text-anchor': an, 'font-size': 14 * mu, 'stroke-width': 4 * mu, class: c || '' }, map, t); }
    const n = d === 8 ? 5 : 1, L = n / (S.km({ la: M.box[2], lo: M.box[0] }, { la: M.box[2], lo: M.box[1] }).d) * M.w, bx = 12 * mu, by = M.h - 12 * mu; el('path', { d: `M${bx} ${by - 6 * mu}V${by}H${bx + L}V${by - 6 * mu}`, class: 'shaku', 'stroke-width': 1.5 * mu }, map); el('text', { x: bx + L + 6 * mu, y: by, 'font-size': 13 * mu, 'stroke-width': 4 * mu }, map, n + 'km'); el('text', { x: M.w - 12 * mu, y: 20 * mu, 'text-anchor': 'end', 'font-size': 13 * mu, 'stroke-width': 4 * mu }, map, '北 ↑');
    el('g', { id: 'koko' }, map); mark();
  }
  function mark() {
    const p = S.PTS[d][i], c = S.cross(d, i), q = S.onMap(d, p.la, p.lo), M = S.MAP[d], g = $('sen'), k = $('koko'); g.textContent = ''; k.textContent = '';
    for (const e of $('tens').children) { const o = S.PTS[d][+e.dataset.n]; e.setAttribute('class', been.has(o.id) ? (o.deg == null ? 'umi' : 'yama') : ''); }
    const far = S.onMap(d, ...Object.values(S.ahead(p, p.az, 1))), ux = far.x - q.x, uy = far.y - q.y, m = 16 * mu, T = Math.min(ux > 0 ? (M.w - m - q.x) / ux : (m - q.x) / ux, uy > 0 ? (M.h - m - q.y) / uy : (m - q.y) / uy), ex = q.x + ux * T, ey = q.y + uy * T;
    el('path', { d: `M${q.x} ${q.y}L${ex} ${ey}`, class: 'michi', 'stroke-width': 2.2 * mu, 'stroke-dasharray': `${6 * mu} ${4 * mu}` }, g); el('circle', { cx: ex, cy: ey, r: 8 * mu, class: 'tsuki', 'stroke-width': 1.5 * mu }, g);
    if (p.km != null && p.km < T) { const a = q.x + ux * p.km, b = q.y + uy * p.km, z = 8 * mu; el('path', { d: `M${a} ${b - z}L${a + z} ${b + z * .7}H${a - z}Z`, class: 'mine', 'stroke-width': 1.5 * mu }, g); }
    el('circle', { cx: q.x, cy: q.y, r: 11 * mu, class: 'wa', 'stroke-width': 3 * mu }, k); el('circle', { cx: q.x, cy: q.y, r: 4.5 * mu, class: 'shin' }, k);
    $('tens').setAttribute('data-c', c.sea ? 'umi' : 'yama');
  }

  /* ---- 字 ---- */
  function text() {
    const D = S.DAYS[d], w = S.words(d, i), p = S.PTS[d]; $('place').textContent = w.place; $('date').textContent = `${D.lunar}、${D.west}`; $('ans').textContent = w.ans; $('more').textContent = w.more;
    cv.setAttribute('aria-label', `${D.lunar}、${w.place}。${w.ans}。${w.more}`); map.setAttribute('aria-label', d === 8 ? '土佐湾の浜の地図' : '室戸岬の地図');
    rg.max = p.length - 1; rg.value = i; rg.setAttribute('aria-valuetext', `${w.place}、${w.ans}`); $('hashi0').textContent = d === 8 ? '西' : '西岸'; $('hashi1').textContent = d === 8 ? '東' : '東岸';
    for (const b of document.querySelectorAll('[data-day]')) b.setAttribute('aria-pressed', String(+b.dataset.day === d)); for (const e of document.querySelectorAll('[data-only]')) e.hidden = +e.dataset.only !== d;
    for (const b of document.querySelectorAll('[data-go]')) b.setAttribute('aria-pressed', String(b.dataset.go === p[i].id)); document.body.dataset.d = d; SoraLink.set('tosa', query(), S, d, i);
  }
  /** 日と幅を変えた時に、その日の全部の点の字を入れて測り、いちばん高い点の高さで欄を取る。点を動かしても下の地図とつまみが動かない */
  function take() {
    const box = $('live'), c = box.cloneNode(true), g = (id) => c.querySelector('#' + id), D = S.DAYS[d], P = ['place', 'date', 'ans', 'more'].map(g); c.removeAttribute('aria-live'); c.setAttribute('aria-hidden', 'true'); c.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;min-height:0;width:${box.clientWidth}px`;
    for (const e of P) e.removeAttribute('id'); c.removeAttribute('id'); document.body.append(c);
    const n = Math.max(...S.PTS[d].map((_, k) => { const w = S.words(d, k); [w.place, `${D.lunar}、${D.west}`, w.ans, w.more].forEach((t, j) => { P[j].textContent = t; }); return c.getBoundingClientRect().height; })); c.remove(); box.style.minHeight = Math.ceil(n) + 'px';
  }
  const query = () => `?d=${d}&p=${S.PTS[d][i].id}`;
  function go(day, k, jump) {
    const turn = day !== d; note(d, i); d = day; i = Math.max(0, Math.min(S.PTS[d].length - 1, k)); last[d] = i; note(d, i); $('msg').textContent = ''; $('card').hidden = true; text();
    try { history.replaceState(null, '', location.pathname + query()); } catch (e) { /* 枠の中で開いた時 */ }
    cancelAnimationFrame(raf); if (turn) build(); else { mark(); paint(); } if (jump) play(); if (window.yzUsed) window.yzUsed();
  }
  /** 月を、稜線にかかる 40 分前から動かす */
  function play() {
    cancelAnimationFrame(raf); if (still.matches) return; const c = S.cross(d, i), t0 = performance.now(), T = 1500;
    (function f(now) { const u = Math.min(1, Math.max(0, (now - t0) / T)), e = 1 - (1 - u) * (1 - u); paint(u >= 1 ? undefined : c.t - 40 * (1 - e)); if (u < 1) raf = requestAnimationFrame(f); })(t0);
  }
  for (const b of document.querySelectorAll('[data-day]')) b.addEventListener('click', () => { const n = +b.dataset.day; if (n !== d) go(n, last[n], true); });
  for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => go(d, S.find(d, b.dataset.go), true));
  rg.addEventListener('focus', () => $('live').setAttribute('aria-live', 'off')); rg.addEventListener('blur', () => $('live').setAttribute('aria-live', 'polite'));   // つまみを動かしている間は、読み上げを二重にしない
  rg.addEventListener('input', () => go(d, +rg.value, false)); $('play').addEventListener('click', play);
  const at = (e) => { const b = map.getBoundingClientRect(), M = S.MAP[d]; return S.nearest(d, (e.clientX - b.left) / b.width * M.w, (e.clientY - b.top) / b.height * M.h); };
  let held = false;
  map.addEventListener('pointerdown', (e) => { if (e.button) return; held = true; map.setPointerCapture(e.pointerId); const n = at(e); if (n !== i) go(d, n, false); });
  map.addEventListener('pointermove', (e) => { if (!held) return; const n = at(e); if (n !== i) go(d, n, false); });
  for (const t of ['pointerup', 'pointercancel']) map.addEventListener(t, () => { held = false; });

  /* ---- シェアの画像（1200×630）。画面と同じ絵を、この端末の canvas で描く ---- */
  const words = () => { const w = S.words(d, i); return `土佐日記に書かれた月の出入りと地形。${S.DAYS[d].lunar}、${w.place}。${w.ans}（今の地形）。\n${d === 8 ? '今宵の月は海にぞ入る' : '山のはもなくて海の中よりぞ出でくる'}（紀貫之『土佐日記』）`; };
  function picture() {
    const c = document.createElement('canvas'), W = 1200, TALL = 630, SH = 500, x = c.getContext('2d'), w = S.words(d, i); c.width = W; c.height = TALL; draw(x, H.size(W, SH), d, i);
    x.fillStyle = '#ece7da'; x.fillRect(0, SH, W, TALL - SH); say(x, w.ans, 36, SH + 46, 31, 'left', '#1f2429'); say(x, `${S.DAYS[d].lunar}　${w.place}　今の地形で計算`, 36, SH + 80, 21, 'left', '#1f2429'); say(x, CREDIT, 36, SH + 112, 17, 'left', '#4b5157', null, 400);
    say(x, '土佐日記に書かれた月の出入りと地形', W - 36, SH + 80, 21, 'right', '#1f2429'); say(x, 'ほしぞらさんぽ', W - 36, SH + 112, 18, 'right', '#4b5157', null, 400); return c;
  }
  const link = () => location.origin + location.pathname + query();
  $('share').addEventListener('click', async () => {
    const c = picture(), name = `tosa-${d}-${S.PTS[d][i].id}.jpg`;
    if (navigator.canShare && matchMedia('(pointer: coarse)').matches) {
      const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92)), data = { files: [new File([b], name, { type: 'image/jpeg' })], text: words() + '\n' + link() };
      if (navigator.canShare(data)) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
    }
    const u = c.toDataURL('image/jpeg', .92); $('card-img').src = u; $('card-img').alt = words(); $('card-save').href = u; $('card-save').download = name;
    $('card').hidden = false; $('card').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  });
  $('card-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(words() + '\n' + link()); $('msg').textContent = 'リンクをコピーしました'; } catch (e) { $('msg').textContent = 'コピーできませんでした。リンク: ' + link(); }
  });

  /* ---- 下の段。NASA/JPL は Horizons（大気差なし。2026-12-23 に取得） ---- */
  for (const [t, day, min, id, jpl] of [['1月8日の夜、午前1時4分（前浜）', 8, 1504, 'maehama', '方位289.8°、高さ1.3°'], ['1月20日、午後10時10分（室津港）', 20, 1330, 'murotsu', '方位106.8°、高さ5.4°']]) { const m = S.sky(day, min, S.PTS[day][S.find(day, id)]).moon, e = document.createElement('tr'); for (const v of [t, `方位${m.az.toFixed(1)}°、高さ${m.air.toFixed(1)}°`, jpl]) { const c = document.createElement('td'); c.textContent = v; e.append(c); } $('kurabe').append(e); }
  let size = 0; const fit = () => { const n = scene.clientWidth * 10000 + scene.clientHeight + map.clientWidth / 10000; if (n !== size && scene.clientWidth > 200) { size = n; build(); } };
  text(); fit(); new ResizeObserver(fit).observe(scene);
})();
