'use strict';
/* 画面。計算は sora.js、縦書きの日付の字は ku.js。保存は、6 月 1 日の食と、食のない日の両方を見た事だけ（localStorage）。
   日付・時刻・場所は URL の ?d=（ユリウス暦）&t=（地方時）&p= */
(function () {
  const S = window.AnohiHonnoji, RAD = Math.PI / 180, NS = 'http://www.w3.org/2000/svg', $ = (id) => document.getElementById(id);
  const scene = $('scene'), cv = $('paint'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#12272f', KAMI = '#eef3f0', SHU = '#b3361b', SEN = '#bfcfcd', SUN = '#e0a11f', FONT = getComputedStyle(document.body).fontFamily;
  const el = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
  const TIMES = { kyoto: S.times(S.PLACES.kyoto), azuchi: S.times(S.PLACES.azuchi) }, DAYS = Array.from({ length: S.N }, (_, i) => S.date(i));
  const Q = new URLSearchParams(location.search), given = S.parse(Q.get('d'), Q.get('t'), Q.get('p'));
  let p = S.PLACES[given.p || 'kyoto'], i = given.i == null ? S.DAY1 : given.i, t = given.t == null ? Math.round(TIMES[p.id].top) : given.t, raf = 0;

  /* ---- 見た日。6 月 1 日の欠けた太陽と、食のない日の両方を見た時に残る（開いただけでは残らない） ---- */
  const KEY = 'hoshizora-sanpo_anohi-honnoji', seen = new Set();
  function rest() {
    if (i !== S.DAY1) seen.add('nashi'); else if (S.sky(p, i, t).mag > 0) seen.add('shoku'); if (seen.size < 2) return;
    try { localStorage.setItem(KEY, JSON.stringify(['shoku', 'nashi'])); } catch (e) { /* 保存できない時は残さない */ }
  }

  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  function say(x, s, px, py, sz, al, col, back, w) { x.font = `${w || 700} ${sz}px ${FONT}`; x.textAlign = al; if (back) { x.strokeStyle = back; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeText(s, px, py); } x.fillStyle = col; x.fillText(s, px, py); }

  /* ---- 絵の寸法。R は太陽の半径 ---- */
  function size(w, h) { const small = w < 640, R = Math.min(h * .215, w * .175); return { w, h, small, R, cx: w * (small ? .4 : .42), cy: h * (small ? .42 : .41), hy: Math.round(h * .83) }; }

  /* 金の雲。丸い帯を重ねた形に、金箔の四角の継ぎ目を入れる */
  function kumo(x, bars) {
    const path = () => { x.beginPath(); for (const [a, b, c, d] of bars) x.roundRect(a, b, c, d, d / 2); };
    x.save(); path(); x.strokeStyle = '#a87318'; x.lineWidth = 3; x.stroke(); path(); x.fillStyle = '#dfae45'; x.fill(); path(); x.clip();
    const X0 = Math.min(...bars.map((q) => q[0])), X1 = Math.max(...bars.map((q) => q[0] + q[2])), Y0 = Math.min(...bars.map((q) => q[1])), Y1 = Math.max(...bars.map((q) => q[1] + q[3])), g = 38, r = rnd(1582);
    for (let a = Math.floor(X0 / g) * g; a < X1; a += g) for (let b = Math.floor(Y0 / g) * g; b < Y1; b += g) { const k = r(); x.fillStyle = k < .5 ? `rgba(255,232,160,${(.5 - k) * .5})` : `rgba(150,92,10,${(k - .5) * .26})`; x.fillRect(a, b, g, g); x.fillStyle = 'rgba(134,84,12,.2)'; x.fillRect(a, b, g, 1); x.fillRect(a, b, 1, g); }
    x.restore();
  }
  function yama(x, w, base, top, n, seed, col, rim) {
    const r = rnd(seed); r(); x.fillStyle = col; x.strokeStyle = rim; x.lineWidth = 2;
    for (let k = 0; k <= n; k++) { const c = (k + (r() - .5) * .5) / n * w, a = w / n * (.62 + r() * .35), b = (base - top) * (.62 + r() * .38); x.beginPath(); x.ellipse(c, base, a, b, 0, Math.PI, 0); x.fill(); x.stroke(); }
  }
  /* 京都: 板屋根に石を置いた町屋の並び */
  function machi(x, w, h, y, u) {
    const r = rnd(10601); r(); const WALL = ['#efe3c6', '#e3cfa2', '#f4ecd9', '#d9bd88'], NOREN = ['#23425c', '#8e3b26', '#4d5f3a', '#5a3b57'];
    for (const [dy, z, seed] of [[0, .74, 3], [.42, 1, 8]]) {
      const Y = y + (h - y) * dy, q = rnd(seed * 977); q(); if (dy) { x.fillStyle = '#4a5a3c'; x.fillRect(0, Y, w, h - Y); } const v = u * z; let a = -v * q() * 2;
      while (a < w) {
        const b = v * (2.6 + q() * 1.9), wall = Y + v * .62; x.fillStyle = WALL[Math.floor(q() * 4)]; x.fillRect(a, wall, b, h - wall);
        x.fillStyle = '#5b3a22'; x.fillRect(a, wall, v * .1, h); x.fillRect(a + b - v * .1, wall, v * .1, h);
        if (q() < .55) { const c = NOREN[Math.floor(q() * 4)], n = 3, s = v * .34; for (let k = 0; k < n; k++) { x.fillStyle = c; x.fillRect(a + b * .3 + k * s, wall + v * .1, s - 1.5, v * .62); } }
        else for (let k = 0; k < 7; k++) { x.fillStyle = '#7a5331'; x.fillRect(a + b * .24 + k * v * .19, wall + v * .14, v * .08, v * .8); }
        x.fillStyle = q() < .5 ? '#a37a4c' : '#94683d'; x.beginPath(); x.moveTo(a - v * .1, wall + v * .06); x.lineTo(a + v * .12, Y - v * .12); x.lineTo(a + b - v * .12, Y - v * .12); x.lineTo(a + b + v * .1, wall + v * .06); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(70,40,18,.55)'; x.lineWidth = 1; for (let k = 1; k < 4; k++) { const f = k / 4, L = a + v * .12 - f * v * .22, R = a + b - v * .12 + f * v * .22, yy = Y - v * .12 + f * v * .8; x.beginPath(); x.moveTo(L, yy); x.lineTo(R, yy); x.stroke(); }
        x.fillStyle = '#e9e4d6'; for (let k = 0; k < b / v * 2.2; k++) { x.beginPath(); x.ellipse(a + v * .2 + q() * (b - v * .4), Y + (k % 2 ? .06 : .34) * v, v * .085, v * .055, 0, 0, 7); x.fill(); }
        x.fillStyle = '#4d2f1a'; x.fillRect(a + v * .06, Y - v * .17, b - v * .12, v * .1); a += b + v * (q() < .2 ? .7 : .08);
      }
    }
  }
  /* 安土: 琵琶湖。波の線、帆かけ舟、手前の葦 */
  function mizu(x, w, h, y, u) {
    x.fillStyle = '#2c6f86'; x.fillRect(0, y, w, h - y); const r = rnd(615); r(); x.strokeStyle = 'rgba(222,240,236,.6)'; x.lineWidth = 1.4; x.lineCap = 'round';
    for (let k = 0; k < w / 13; k++) { const a = r() * w, b = y + 5 + r() * (h - y - 6), c = u * (.35 + (b - y) / (h - y) * .5); x.beginPath(); x.moveTo(a - c, b); x.quadraticCurveTo(a - c * .5, b - c * .42, a, b); x.quadraticCurveTo(a + c * .5, b - c * .42, a + c, b); x.stroke(); }
    for (const [f, z] of [[.17, 1], [.3, .62], [.66, .8]]) {
      const a = w * f, b = y + (h - y) * (.3 + z * .14), v = u * z * 1.25; x.fillStyle = '#4a2f1c'; x.beginPath(); x.moveTo(a - v, b - v * .16); x.quadraticCurveTo(a, b + v * .28, a + v * 1.1, b - v * .24); x.lineTo(a + v * .8, b + v * .14); x.lineTo(a - v * .75, b + v * .14); x.closePath(); x.fill();
      x.fillStyle = '#f7f1df'; x.strokeStyle = '#6d5b42'; x.lineWidth = 1; x.beginPath(); x.moveTo(a - v * .42, b - v * 1.62); x.lineTo(a + v * .42, b - v * 1.62); x.quadraticCurveTo(a + v * .66, b - v * .9, a + v * .46, b - v * .3); x.lineTo(a - v * .4, b - v * .3); x.quadraticCurveTo(a - v * .2, b - v * .9, a - v * .42, b - v * 1.62); x.fill(); x.stroke();
      for (const k of [-.12, .14]) { x.beginPath(); x.moveTo(a + v * k, b - v * 1.62); x.quadraticCurveTo(a + v * (k + .2), b - v * .9, a + v * (k + .03), b - v * .3); x.stroke(); }
    }
    const q = rnd(77); q(); for (let k = 0; k < w / 6; k++) { const a = q() * w, n = Math.sin(a / w * 9) * .5 + .6; if (q() > n) continue; const b = u * (1 + q() * 1.1), s = (q() - .5) * u * .7; x.strokeStyle = q() < .5 ? '#33613f' : '#578348'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, h + 2); x.quadraticCurveTo(a, h - b * .6, a + s, h - b); x.stroke(); }
  }

  let back = null;                                                       // 空・山・町は動かないので、場所ごとに 1 枚だけ描く
  function ground(G, id, d) {
    const { w, h, hy, small } = G, c = document.createElement('canvas'); c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.scale(d, d); x.fillStyle = heaven(x, G); x.fillRect(0, 0, w, h); const u = small ? 17 : Math.min(27, h * .058);
    if (id === 'kyoto') { yama(x, w, hy + 14, hy - h * .1, small ? 4 : 7, 41, '#6d9c7c', '#4d7c62'); yama(x, w, hy + 18, hy - h * .035, small ? 6 : 11, 902, '#3f7759', '#2b5a43'); machi(x, w, h, hy, u); }
    else { yama(x, w, hy + 2, hy - h * .13, small ? 4 : 6, 33, '#7ba6a0', '#5b8a86'); yama(x, w, hy + 2, hy - h * .05, small ? 6 : 9, 512, '#4b8273', '#34665a'); mizu(x, w, h, hy, u); }
    const b = small ? 20 : h * .06;
    kumo(x, small ? [[-30, hy - 6, w * .3, b * .8], [-30, hy + 8, w * .19, b * .8]] : [[-40, hy - b * .5, w * .2, b * .8], [-40, hy + b * .2, w * .29, b * .8], [-40, hy + b * .9, w * .16, b * .8]]);
    const D = deck(G); kumo(x, D.bars); return { c, id, w, h, d };
  }
  function heaven(x, G) { const g = x.createLinearGradient(0, 0, 0, G.hy); g.addColorStop(0, '#256f93'); g.addColorStop(.55, '#5ba0b4'); g.addColorStop(1, '#cfe4d8'); return g; }
  /* 右の金の雲と、そこに置く縦書きの日付 */
  function deck(G) {
    const { w, h, small } = G, ch = small ? 19 : Math.min(31, h / 14), W = ch * (small ? 4.3 : 6), top = small ? 14 : h * .1, b = ch * 1.75, L = w - W, L2 = small ? .25 : .7;
    return { ch, x: w - (small ? 12 : Math.max(26, ch * 1.35)) - ch, y: top + ch * .75, bars: [[L + ch * .9, top, W + 60, b], [L, top + b * .8, W + 60, b], [L + ch * L2, top + b * 1.6, W + 60, b], [L - ch * .5, top + b * 2.4, W + 60, b], [L + ch * L2, top + b * 3.2, W + 60, b], [L + ch * 1.6, top + b * 4, W + 60, b * .9]] };
  }
  const glyph = (x, s, px, py, ch) => { const z = ch / 106; x.save(); x.translate(px, py); x.scale(z, z); x.fillStyle = INK; x.fill(new Path2D(KU.find((q) => q.t === s).d)); x.restore(); };

  function draw(x, G, d, me) {
    const { w, h, R, cx, cy, hy, small } = G, o = me || S.sky(p, i, t), dx = -Math.sin(o.v * RAD), dy = -Math.cos(o.v * RAD), day = i === S.DAY1;
    if (!back || back.id !== p.id || back.w !== w || back.h !== h || back.d !== d) back = ground(G, p.id, d);
    x.drawImage(back.c, 0, 0, w, h);
    const D = deck(G), n = DAYS[i].lunar; glyph(x, '天正十年', D.x, D.y, D.ch); glyph(x, KU[1 + i].t, D.x - D.ch * 1.4, D.y + D.ch * (i < S.DAY1 ? .1 : .9), D.ch); glyph(x, p.name, D.x - D.ch * (small ? 2.45 : 2.7), D.y + D.ch * 3.7, D.ch * .72);
    const lid = hy - h * .035;                                          // 月は山より手前に出さない
    // 太陽
    const g = x.createRadialGradient(cx, cy, R * .9, cx, cy, R * 2.1); g.addColorStop(0, `rgba(255,243,205,${.75 - .3 * o.area})`); g.addColorStop(.35, 'rgba(255,240,200,.22)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(cx - R * 2.2, cy - R * 2.2, R * 4.4, R * 4.4);
    x.fillStyle = '#fff6d6'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
    if (day) {
      const mx = cx + dx * o.gap * R, my = cy + dy * o.gap * R, r = o.k * R;
      x.save(); x.beginPath(); x.rect(0, 0, w, lid); x.clip(); x.fillStyle = 'rgba(14,52,74,.2)'; x.beginPath(); x.arc(mx, my, r, 0, 7); x.fill();
      x.save(); x.beginPath(); x.arc(cx, cy, R + .6, 0, 7); x.clip(); x.fillStyle = '#2f7391'; x.beginPath(); x.arc(mx, my, r, 0, 7); x.fill(); x.restore();
      x.strokeStyle = '#fff'; x.lineWidth = 1.8; x.setLineDash([5, 5]); x.beginPath(); x.arc(mx, my, r, 0, 7); x.stroke(); x.setLineDash([]); x.restore();
      const sz = small ? 14 : 17, off = r * .52; if (my + dy * off < lid - sz && mx + dx * off > sz) say(x, '月', mx + dx * off, my + dy * off + sz * .36, sz, 'center', '#fff', 'rgba(16,58,80,.8)');
      if (o.mag > 0) {                                                    // 食分: 太陽の直径のうち、隠れた長さ
        const a = 1 - 2 * o.mag, P = (k) => [cx + dx * R * k, cy + dy * R * k], line = (a0, b0, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(...P(a0)); x.lineTo(...P(b0)); x.stroke(); }, tick = (k, col) => { const [a0, b0] = P(k); x.strokeStyle = col; x.lineWidth = 2.5; x.beginPath(); x.moveTo(a0 - dy * 6, b0 + dx * 6); x.lineTo(a0 + dy * 6, b0 - dx * 6); x.stroke(); };
        x.lineCap = 'butt'; line(-1, a, 'rgba(18,39,47,.5)', 1.5); line(a, 1, '#fff', 7); line(a, 1, SHU, 4); tick(1, SHU); tick(a, SHU); tick(-1, 'rgba(18,39,47,.6)');
        if (o.mag > .14) { const [a0, b0] = P((1 + a) / 2), f = small ? 20 : 27, s = dy < 0 ? -1 : 1, q = small ? 24 : 32; say(x, S.pct(o.mag), a0 + dy * s * q * (dx * s < 0 ? 1 : 1), b0 - dx * s * q + f * .36, f, 'center', '#fff', 'rgba(16,58,80,.9)'); }
      }
      lead(x, G);
    } else {
      lead(x, G); const a = R * 1.22, b = R * (small ? 1.75 : 1.9), ex = cx + dx * b, ey = cy + dy * b; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.setLineDash([6, 5]); x.beginPath(); x.moveTo(cx + dx * a, cy + dy * a); x.lineTo(ex, ey); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(ex + dx * 12, ey + dy * 12); x.lineTo(ex - dy * 7, ey + dx * 7); x.lineTo(ex + dy * 7, ey - dx * 7); x.closePath(); x.fill();
      const sz = small ? 14 : 17; say(x, `月は${Math.round(o.sep)}°先`, ex + dx * 14 + (dx < 0 ? -2 : 2), ey + dy * 14 + (dy < 0 ? -4 : sz), sz, 'center', '#fff', 'rgba(16,58,80,.85)');
    }
  }

  /* 左上の金の雲は、月より手前 */
  function lead(x, G) { const { w, h, small } = G, b = small ? 20 : h * .06; kumo(x, small ? [[-30, -9, w * .3, b], [-30, 8, w * .19, b]] : [[-40, -b * .5, w * .3, b], [-40, b * .4, w * .19, b], [-40, b * 1.3, w * .09, b]]); }

  let G = null, ctx = null, dpr = 1;
  function build() { const w = scene.clientWidth, h = scene.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); G = size(w, h); cv.width = w * dpr; cv.height = h * dpr; ctx = cv.getContext('2d'); ctx.scale(dpr, dpr); strips(); ichi(); text(); }

  /* ---- 欠けた太陽の小さい絵 ---- */
  let no = 0;
  function sunlet(parent, cx, cy, r, o, on) {
    const id = 'c' + no++, cp = el('clipPath', { id }, parent); el('circle', { cx, cy, r }, cp); el('circle', { cx, cy, r, fill: SUN }, parent);
    if (o.gap < 1 + o.k) el('circle', { cx: (cx - Math.sin(o.v * RAD) * o.gap * r).toFixed(2), cy: (cy - Math.cos(o.v * RAD) * o.gap * r).toFixed(2), r: (o.k * r).toFixed(2), fill: '#2f7391', 'clip-path': `url(#${id})` }, parent);
    el('circle', { cx, cy, r, fill: 'none', stroke: on ? SHU : '#8a6212', 'stroke-width': on ? 2.5 : 1 }, parent);
  }
  function knob(parent, id) { const c = el('g', { id }, parent); el('path', { d: 'M0 13V27M0 55V58', stroke: INK, 'stroke-width': 4 }, c); el('circle', { cx: 0, cy: 11, r: 11, fill: INK }, c); el('path', { d: 'M-3.5 6.5l-4 4.5l4 4.5M3.5 6.5l4 4.5l-4 4.5', fill: 'none', stroke: KAMI, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, c); }
  let tx = null, ix = null, drawn = '';
  function strips() {
    const a = $('g-time'), w = a.clientWidth, y = 41, y0 = 58, step = w > 420 ? 15 : 20, r = Math.min(13, w / (180 / step + 1) * .42), fit = (id, pad) => { $(id).style.left = pad - 8 + 'px'; $(id).style.width = w0(id) - pad * 2 + 16 + 'px'; }, w0 = (id) => $(id).parentElement.clientWidth; tx = (v) => r + (v - S.T0) / (S.T1 - S.T0) * (w - r * 2); fit('time', r); a.textContent = ''; a.setAttribute('viewBox', `0 0 ${w} 92`);
    for (let v = S.T0; v <= S.T1; v += step) sunlet(a, tx(v), y, r, S.sky(p, i, v));
    el('rect', { x: 0, y: y0, width: w, height: 1.5, fill: INK }, a); for (let v = S.T0; v <= S.T1; v += 60) { el('rect', { x: tx(v), y: y0, width: 1, height: 5, fill: INK }, a); el('text', { x: v === S.T0 ? 0 : v === S.T1 ? w : tx(v), y: y0 + 18, 'text-anchor': v === S.T0 ? 'start' : v === S.T1 ? 'end' : 'middle' }, a, S.clock(v)); }
    if (i === S.DAY1) { const m = tx(TIMES[p.id].top); el('path', { d: `M${m} ${y0 + 3}l5 8h-10z`, fill: SHU }, a); el('text', { class: 'sh', x: m, y: y0 + 32, 'text-anchor': 'middle' }, a, '最大 ' + S.clock(TIMES[p.id].top)); }
    knob(a, 'k-time');
    const c = $('g-day'), W = c.clientWidth, cw = W / S.N; ix = (v) => (v + .5) * cw; fit('day', cw / 2); c.textContent = ''; c.setAttribute('viewBox', `0 0 ${W} 92`);
    const q = Math.min(13, cw * .4), full = { gap: 9, k: 1, v: 0 }; for (const o of DAYS) sunlet(c, ix(o.i), y, q, o.i === S.DAY1 ? S.sky(p, o.i, TIMES[p.id].top) : full, o.i === S.DAY1);
    el('rect', { x: 0, y: y0, width: W, height: 1.5, fill: INK }, c); el('text', { x: ix(0) - q, y: y0 + 18 }, c, '5月25日'); el('text', { x: ix(S.N - 1) + q, y: y0 + 18, 'text-anchor': 'end' }, c, '6日');
    const m = ix(S.DAY1), z = ix(S.DAY1 + 1); el('path', { d: `M${m} ${y0 + 3}l5 8h-10z`, fill: SHU }, c); el('text', { class: 'sh', x: m + 7, y: y0 + 26, 'text-anchor': 'end' }, c, '6月1日 日食');
    el('path', { d: `M${z} ${y0 + 3}l5 8h-10z`, fill: INK }, c); el('text', { class: 'mk', x: z - 7, y: y0 + 26, dx: 4 }, c, '2日 本能寺の変'); knob(c, 'k-day'); drawn = p.id + i; move();
  }
  function move() { $('k-time').setAttribute('transform', `translate(${tx(t).toFixed(1)} 0)`); $('k-day').setAttribute('transform', `translate(${ix(i).toFixed(1)} 0)`); }

  /* ---- 前後の日の太陽と月。右が西。大きさも間隔も同じ縮尺 ---- */
  function ichi() {
    const c = $('ichi'), w = c.clientWidth, h = c.clientHeight, s = w / 32, y0 = h * .48, k = S.PLACES.kyoto, P = (o) => [w / 2 - o.east * s, y0 - o.north * s]; c.textContent = ''; c.setAttribute('viewBox', `0 0 ${w} ${h}`);
    el('rect', { x: 0, y: 0, width: w, height: h, fill: '#2f7391', rx: 4 }, c); el('path', { d: `M0 ${y0}H${w}`, stroke: '#ffe6a0', 'stroke-width': 1.2, 'stroke-dasharray': '2 5' }, c);
    const L = [-1, 0, 1].map((j) => P(S.look(k, S.DAY1 + j, 930))), bow = (v) => [0, 1].map((e) => (L[0][e] * v * (v - 1) / 2 + L[1][e] * (1 - v * v) + L[2][e] * v * (v + 1) / 2).toFixed(1)).join(' '), V = Array.from({ length: 27 }, (_, j) => bow(j / 10 - 1.3));   // 3 日の位置を通る曲線
    el('path', { d: 'M' + V.join('L'), fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': 1.2 }, c);
    const n = S.look(k, S.DAY1, 930); el('circle', { cx: w / 2, cy: y0, r: .262 * s, fill: '#fff3c4' }, c);
    for (const j of [S.DAY1 - 1, S.DAY1, S.DAY1 + 1]) {
      const o = j === S.DAY1 ? n : S.look(k, j, 930), [a, b] = P(o), R = o.rm * s; el('circle', { cx: a, cy: b, r: R, fill: j === S.DAY1 ? '#12272f' : '#d4e3e4', stroke: '#fff', 'stroke-width': .8 }, c);
      const d = DAYS[j].lunar, dn = j < S.DAY1 ? -36 : j === S.DAY1 ? 32 : 26, at = j < S.DAY1 ? 'end' : j > S.DAY1 ? 'start' : 'middle', X = j < S.DAY1 ? Math.min(w - 8, a + 26) : j > S.DAY1 ? Math.max(8, a - 26) : a;
      el('text', { x: X, y: b + dn, 'text-anchor': at, style: 'fill:#fff;font-weight:700' }, c, `${d.m}月${d.d}日の月`); el('text', { x: X, y: b + dn + 17, 'text-anchor': at, style: 'fill:#fff' }, c, j === S.DAY1 ? '太陽と重なる' : `太陽から${Math.round(o.sep)}°`);
    }
    el('text', { x: w / 2, y: y0 - 16, 'text-anchor': 'middle', style: 'fill:#ffe6a0;font-weight:700' }, c, '太陽'); el('text', { x: 10, y: h - 10, style: 'fill:#fff' }, c, '東'); el('text', { x: w - 10, y: h - 10, 'text-anchor': 'end', style: 'fill:#fff' }, c, '西');
    c.setAttribute('aria-label', '5月29日の月は太陽の西に13°、6月1日は太陽と重なり、6月2日は東に13°離れている。');
  }

  const old = (o) => `天正10年${o.lunar.m}月${o.lunar.d}日`, west = (o) => `1582年${o.m}月${o.d}日（今の暦で${o.gm}月${o.gd}日）`;
  function state(o) {
    if (i !== S.DAY1) return `${S.clock(t)}、太陽は欠けていない`; const m = TIMES[p.id]; if (t < m.start) return `${S.clock(t)}、まだ欠けていない`; if (t > m.end) return `${S.clock(t)}、日食は終わっている`; return `${S.clock(t)}、直径の${S.pct(o.mag)}が欠けている`;
  }
  const more = (o) => `${i === S.DAY1 ? (o.mag > 0 ? `隠れた面積 ${S.pct(o.area)}　` : '') : `太陽と月の間隔 ${Math.round(o.sep)}°　`}太陽は${S.way(o.az)}、高さ${Math.round(o.alt)}°`;
  for (const id of ['kyoto', 'azuchi']) { const m = TIMES[id], n = S.PLACES[id]; [n.name, `最大 ${S.clock(m.top)}`, `直径の${S.pct(S.bessel(n, m.top).mag)}`].forEach((v, j) => { const e = document.createElement(j ? 'span' : 'b'); e.textContent = v; if (j) $(id).append(' '); $(id).append(e); }); }
  function text() {
    const o = S.sky(p, i, t), d = DAYS[i], s = state(o); draw(ctx, G, dpr, o); if (drawn !== p.id + i) strips(); else move();
    $('date').textContent = old(d); $('west').textContent = west(d); const e = $('shoku'), m = /^(.*、)(.*?)(\d+%)?(が欠けている|)$/.exec(s), sp = (v, tag) => { const q = document.createElement(tag); q.append(...v); return q; }; e.replaceChildren(sp([m[1]], 'span'), sp(m[3] ? [m[2], sp([m[3]], 'i'), m[4]] : [m[2]], 'span')); $('sub').textContent = more(o);
    cv.setAttribute('aria-label', `${old(d)}、${p.name}の空の太陽。${s}。${more(o)}。`);
    $('time').value = t; $('time').setAttribute('aria-valuetext', s); $('day').value = i; $('day').setAttribute('aria-valuetext', `${old(d)}、${i === S.DAY1 ? '日食' : '日食なし'}`); $('prev').disabled = i <= 0; $('next').disabled = i >= S.N - 1;
    for (const id of ['kyoto', 'azuchi']) $(id).setAttribute('aria-pressed', String(p.id === id));
  }
  const link = () => `${location.origin}${location.pathname}?d=${DAYS[i].iso}&t=${Math.floor(t / 60)}${String(t % 60).padStart(2, '0')}${p.id === 'kyoto' ? '' : '&p=' + p.id}`;
  function halt() { cancelAnimationFrame(raf); raf = 0; $('play').textContent = '日食を再生'; $('live').setAttribute('aria-live', 'polite'); }
  function go(ch, run) {
    if (!run) halt(); if (ch.p) p = S.PLACES[ch.p]; if (ch.i != null) i = Math.max(0, Math.min(S.N - 1, ch.i)); if (ch.t != null) t = Math.max(S.T0, Math.min(S.T1, Math.round(ch.t)));
    $('msg').textContent = ''; $('card').hidden = true; text(); if (window.yzUsed) window.yzUsed(); if (run) return;
    try { history.replaceState(null, '', link()); } catch (e) { /* 枠の中で開いた時 */ }
  }
  for (const id of ['time', 'day']) {                                      // 帯を動かしている間は、つまみの読み上げだけにする
    $(id).addEventListener('focus', () => $('live').setAttribute('aria-live', 'off')); $(id).addEventListener('blur', () => $('live').setAttribute('aria-live', 'polite'));
    $(id).addEventListener('input', () => go(id === 'time' ? { t: +$(id).value } : { i: +$(id).value })); $(id).addEventListener('change', rest);
  }
  $('prev').addEventListener('click', () => { go({ i: i - 1 }); rest(); }); $('next').addEventListener('click', () => { go({ i: i + 1 }); rest(); });
  for (const id of ['kyoto', 'azuchi']) $(id).addEventListener('click', () => { go({ p: id }); rest(); });
  $('play').addEventListener('click', () => {
    if (raf) { halt(); go({}); rest(); return; } const m = TIMES[p.id], a = m.start - 6, b = m.end + 6, t0 = performance.now(); $('play').textContent = '停止'; $('live').setAttribute('aria-live', 'off');
    (function f(now) { const u = Math.min(1, Math.max(0, (now - t0) / 9000)); go({ i: S.DAY1, t: a + (b - a) * u }, true); if (u < 1) raf = requestAnimationFrame(f); else { go({}); seen.add('shoku'); rest(); } })(t0);
  });

  /* ---- シェアの画像（1200×630）。画面と同じ絵を、この端末の canvas で描く ---- */
  const words = () => { const o = S.sky(p, i, t); return `本能寺の変の前日の日食。${old(DAYS[i])}（1582年${DAYS[i].m}月${DAYS[i].d}日）の${p.name}の空。${state(o)}。`; };
  function picture() {
    const o = S.sky(p, i, t), c = document.createElement('canvas'), W = 1200, H = 630, SH = 520, x = c.getContext('2d'); c.width = W; c.height = H; const keep = back; back = null; draw(x, size(W, SH), 1, o); back = keep;
    x.fillStyle = KAMI; x.fillRect(0, SH, W, H - SH); say(x, `${p.name}　${state(o)}`, 40, SH + 50, 32, 'left', INK); say(x, `${old(DAYS[i])}　${west(DAYS[i])}`, 40, SH + 87, 22, 'left', INK);
    say(x, '本能寺の変の前日の日食', W - 40, SH + 48, 24, 'right', INK); say(x, 'ほしぞらさんぽ', W - 40, SH + 85, 20, 'right', INK, null, 400); return c;
  }
  $('share').addEventListener('click', async () => {
    if (raf) go({}); const c = picture(), name = `honnoji-${DAYS[i].iso}.jpg`;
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

  /* ---- 下の表。国立天文台の値は「日月食等データベース」の各地予報（2026-12-28 に取得） ---- */
  const row = (to, L) => { const r = document.createElement('tr'); L.forEach((v, j) => { const e = document.createElement(j ? 'td' : 'th'); if (!j) e.scope = 'row'; e.textContent = v; r.append(e); }); $(to).append(r); };
  const K = S.PLACES.kyoto, Z = S.PLACES.azuchi, a = TIMES.kyoto, z = TIMES.azuchi, ka = S.sky(K, S.DAY1, a.top), za = S.sky(Z, S.DAY1, z.top);
  row('futatsu', ['欠け始め', S.clock(a.start), S.clock(z.start)]); row('futatsu', ['最大', S.clock(a.top), S.clock(z.top)]); row('futatsu', ['終わり', S.clock(a.end), S.clock(z.end)]); row('futatsu', ['欠けた直径', S.pct(ka.mag), S.pct(za.mag)]); row('futatsu', ['隠れた面積', S.pct(ka.area), S.pct(za.area)]);
  const hms = (n, v) => { const s = Math.round(S.jst(n, v) * 60); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  for (const [n, m, o, L] of [[K, a, ka, ['14:15:36', '15:27:18', '16:31:27', '0.592']], [Z, z, za, ['14:16:17', '15:27:25', '16:31:09', '0.584']]]) [['欠け始め', hms(n, m.start)], ['最大', hms(n, m.top)], ['終わり', hms(n, m.end)], ['最大の食分', o.mag.toFixed(3)]].forEach(([u, v], j) => row('kurabe', [`${n.name}　${u}`, v, L[j]]));
  let last = 0; new ResizeObserver(() => { const w = scene.clientWidth * 10000 + scene.clientHeight; if (w !== last && scene.clientWidth > 200) { last = w; build(); } }).observe(scene);
})();
