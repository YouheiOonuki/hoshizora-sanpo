'use strict';
/* 画面。計算は sora.js、歌の字は ku.js。保存は、15 日と 16 日の両方を見た事だけ（localStorage）。日付は URL の ?d=（ユリウス暦） */
(function () {
  const S = window.AnohiSaigyo, N = S.N, RAD = Math.PI / 180, NS = 'http://www.w3.org/2000/svg', $ = (id) => document.getElementById(id);
  const scene = $('scene'), cv = $('paint'), range = $('day'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const DAYS = Array.from({ length: N }, (_, i) => Object.assign(S.look(i, S.AT), S.date(i)));
  const INK = '#33212f', KAMI = '#f8eded', BENI = '#a62b55', SEN = '#dcc3c9', FONT = getComputedStyle(document.body).fontFamily;
  const el = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
  let k = S.parse(new URLSearchParams(location.search).get('d')); if (k == null) k = S.DEATH;
  let vk = k, raf = 0;

  /* ---- 見た夜。15 日と 16 日の両方を見た時に残る（開いただけでは残らない） ---- */
  const KEY = 'hoshizora-sanpo_anohi-saigyo', TWO = [S.BUDDHA, S.DEATH], seen = new Set([k]);
  function rest() {
    seen.add(k); if (!TWO.every((j) => seen.has(j))) return;
    try { localStorage.setItem(KEY, JSON.stringify(TWO.map((j) => DAYS[j].iso))); } catch (e) { /* 保存できない時は残さない */ }
  }

  const STARS = []; for (let i = 0; i < CATALOG.length; i += 4) if (CATALOG[i + 2] < 400) { const [ra, dec] = S.star(CATALOG[i] / 1000, CATALOG[i + 1] / 100); STARS.push({ ra, dec, mag: CATALOG[i + 2] / 100 }); }
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  function wash(x, cx, cy, rx, ry, col, a) {
    x.save(); x.translate(cx, cy); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.55, `rgba(${col},${a * .45})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
  }
  function say(x, t, px, py, sz, al, col, back, w) { x.font = `${w || 700} ${sz}px ${FONT}`; x.textAlign = al; if (back) { x.strokeStyle = back; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeText(t, px, py); } x.fillStyle = col; x.fillText(t, px, py); }

  /* ---- 絵の寸法。1° の長さは縦も横も同じ。見ている月はいつも左から 36% の所に来て、空が横に流れる ---- */
  function size(w, h) {
    const small = w < 640, hy = Math.round(h * .8), s = (hy - (small ? 14 : 18)) / 72;
    return { w, h, small, hy, s, cx: w * (small ? .35 : .36), r: small ? 29 : s * 8.4, g: small ? 12 : s * 4 };
  }
  const put = (G, c, o) => ({ x: G.cx + (((o.az - c + 540) % 360) - 180) * G.s, y: G.hy - o.alt * G.s });

  /** 光っている面の形。右が太陽の側 */
  function litPath(x, r, f) { const t = r * (1 - 2 * f); x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); x.ellipse(0, 0, Math.abs(t), r, 0, Math.PI / 2, -Math.PI / 2, t > 0); x.closePath(); }
  const UMI = [[-17, 34, 20, 15], [17, 27, 12, 10], [31, 9, 14, 11], [24, 17, 7, 7], [59, 17, 9, 7], [50, -5, 9, 12], [42, 0, 8, 7], [34, -15, 7, 7], [-15, -19, 13, 10], [-39, -24, 8, 7], [-58, 26, 12, 20], [-50, 4, 16, 16], [-38, 26, 14, 12], [-28, -7, 13, 9], [-37, 12, 9, 10]];
  function moon(x, p, r, o, full) {
    x.save(); x.translate(p.x, p.y); x.fillStyle = full ? '#7a5f86' : '#5d4870'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    x.rotate(o.sunward * RAD); litPath(x, r, o.illum); x.fillStyle = full ? '#fff8ec' : '#d9c5d3'; x.fill();
    if (full) {
      x.clip(); x.rotate((o.pole + 90 - o.sunward) * RAD); x.fillStyle = 'rgba(178,146,160,.2)';
      for (const [lo, la, a, b] of UMI) { const l = lo * RAD, f = la * RAD; for (const q of [1, .7]) { x.beginPath(); x.ellipse(Math.cos(f) * Math.sin(l) * r, -Math.sin(f) * r, a * RAD * r * Math.cos(l) * q, b * RAD * r * Math.cos(f) * q, 0, 0, 7); x.fill(); } }
    }
    x.restore();
  }
  /* 花のかたまり。ふちが丸くふくらむ雲の形を、影 → 地の色 → 明るい所の順に重ねる */
  function puff(x, cx, cy, q, r) { x.beginPath(); x.arc(cx, cy, q * .8, 0, 7); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r() * .5, m = q * (.26 + r() * .16); x.moveTo(cx + Math.cos(a) * q * .72 + m, cy + Math.sin(a) * q * .66); x.arc(cx + Math.cos(a) * q * .72, cy + Math.sin(a) * q * .66, m, 0, 7); } x.fill(); }
  const NEAR = ['#84516f', '#bf7f9c', '#e6adc1', '#fbe0e6'], FAR = ['#6b4668', '#8d5f80', '#aa7894', '#c391a6'];
  function bloom(x, spots, tone, r) {                                   // spots = [x, y, 大きさ]
    tone.forEach((col, k) => { x.fillStyle = col; for (const [a, b, q] of spots) { if (k === 3 && r() < .3) continue; puff(x, a - q * .1 * k, b - q * .16 * k, q * [1, .86, .6, .28][k], r); } });
  }
  function flower(x, cx, cy, q, turn) { x.fillStyle = '#fff3f4'; for (let i = 0; i < 5; i++) { const a = turn + i * 1.2566; x.beginPath(); x.ellipse(cx + Math.cos(a) * q * .55, cy + Math.sin(a) * q * .55, q * .52, q * .36, a, 0, 7); x.fill(); } x.fillStyle = '#c65f83'; x.beginPath(); x.arc(cx, cy, q * .2, 0, 7); x.fill(); }
  /** 桜の木 1 本。base = 根もと、k = 高さ */
  function tree(x, cx, base, k, tone, r) {
    const lean = (r() - .5) * k * .22, wd = k * (.55 + r() * .3), top = base - k * .6; x.strokeStyle = tone === NEAR ? '#2a1829' : '#3f2747'; x.lineCap = 'round';
    x.lineWidth = k * .085; x.beginPath(); x.moveTo(cx, base); x.quadraticCurveTo(cx - lean * .5, base - k * .2, cx + lean, top + k * .12); x.stroke();
    x.lineWidth = k * .045; for (const [e, f] of [[-.62, .02], [-.3, -.12], [.34, -.1], [.64, .04]]) { x.beginPath(); x.moveTo(cx + lean * .3, base - k * .26); x.quadraticCurveTo(cx + e * wd * .4, base - k * .4, cx + lean + e * wd, top + f * k); x.stroke(); }
    const spots = []; for (const [e, f, q] of [[-.78, .06, .2], [.8, .08, .19], [-.42, -.08, .25], [.44, -.06, .25], [0, -.16, .28], [-.1, .06, .2], [.24, .1, .17]]) spots.push([cx + lean + e * wd + (r() - .5) * k * .1, top + f * k + (r() - .5) * k * .06, k * q * (.85 + r() * .3)]); bloom(x, spots, tone, r);
  }

  /* 丘と桜の木は方角に付いて流れる。1 枚だけ描いて使い回す。木の間はあけて、間から丘を見せる */
  let hill = null;
  function hills(G) {
    const W = Math.round(360 * G.s), H = G.h - G.hy, c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); c.width = W * d; c.height = H * d; const x = c.getContext('2d'); x.scale(d, d);
    const ridge = (a, b, col, seed) => { const R = [], q = rnd(seed); q(); for (let i = 0; i < 23; i++) R.push(q()); x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 3) { const v = i / W * 23, n = Math.floor(v), f = v - n, e = f * f * (3 - 2 * f); x.lineTo(i, H * (a + b * (R[n % 23] * (1 - e) + R[(n + 1) % 23] * e))); } x.lineTo(W, H); x.fill(); };
    const row = (seed, gap, y, k, tone) => { const q = rnd(seed); q(); for (let a = gap * .4; a < W - gap * .3;) { const n = 1 + Math.floor(q() * 3); for (let i = 0; i < n && a < W - gap * .3; i++) { const z = H * k * (.8 + q() * .35), b = H * (y + q() * .05), sd = Math.floor(q() * 1e6); for (const o of [0, -W, W]) if (a + o > -120 && a + o < W + 120) tree(x, a + o, b, z, tone, rnd(sd)); a += z * (.75 + q() * .45); } a += gap * (.35 + q() * 1.1); } };
    ridge(.02, .2, '#4b2f52', 5); ridge(.26, .16, '#3f2748', 77); row(3190, H * .5, .62, .34, FAR); ridge(.5, .12, '#33203c', 216); row(1190, H * .75, .95, .66, NEAR);
    const q = rnd(16); x.fillStyle = '#e6adc1'; for (let i = 0; i < W / 5; i++) { x.globalAlpha = .25 + q() * .5; x.beginPath(); x.ellipse(q() * W, H * (.9 + q() * .1), 1.6, .9, q() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;   // 散った花びら
    return { c, W, H };
  }
  function branch(x, G) {                                               // 左の上の角の枝
    const r = rnd(216), u = G.small ? .62 : Math.min(1.25, G.h / 380), P = [[-10, 26], [70, 34], [138, 24], [196, 46]];
    x.save(); x.scale(u, u); x.strokeStyle = '#2b1a2c'; x.lineCap = 'round';
    P.slice(1).forEach((p, i) => { x.lineWidth = 7 - i * 2; x.beginPath(); x.moveTo(...P[i]); x.quadraticCurveTo((P[i][0] + p[0]) / 2, (P[i][1] + p[1]) / 2 + 8, ...p); x.stroke(); });
    x.lineWidth = 2.5; for (const [a, b, c, d] of [[70, 34, 104, 70], [40, 30, 52, 74], [138, 24, 164, 4]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    for (const [cx, cy, q] of [[2, 18, 24], [30, 8, 20], [52, 74, 13], [64, 30, 17], [106, 70, 13], [122, 18, 17], [166, 6, 13], [196, 47, 13]]) { bloom(x, [[cx, cy, q], [cx + q * .8, cy + q * .25, q * .7], [cx - q * .7, cy + q * .3, q * .65]], NEAR, r); for (let i = 0; i < 4; i++) flower(x, cx + (r() - .5) * q * 2.2, cy + (r() - .4) * q * 1.3, 4.2 + r() * 1.8, r() * 6); }
    x.restore();
  }

  function draw(x, G, v) {
    const { w, h, hy } = G, o = S.look(v, S.AT), c = o.az, me = { x: G.cx, y: hy - o.alt * G.s }, up = o.alt > 0, light = up ? o.illum : 0;
    const g = x.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, '#221736'); g.addColorStop(.5, '#46305c'); g.addColorStop(.82, '#84577c'); g.addColorStop(1, '#c78a9c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (up) { wash(x, me.x, me.y, G.r * 5.4, G.r * 5.4, '255,226,226', .5 * light); wash(x, me.x, me.y, G.r * 2.1, G.r * 2.1, '255,240,232', .5 * light); }
    // 歌の場所。星と月の印をここには置かない（濁点に見えるため）
    const ch = G.small ? 19 : Math.min(30, h / 14.5), step = ch * 1.3, z = ch / 106, px = w - (G.small ? 12 : Math.max(24, w * .06)) - ch, py = hy - ch * 7.6, L = px - step * 4.6;
    const inPoem = (p, r) => p.x > L - r && p.y > py - r * 2, inBranch = (p) => p.x < (G.small ? 140 : G.h * .56) && p.y < (G.small ? 62 : G.h * .25);
    const lim = 4.1 - 1 * light;                                         // 明るい月の夜は、暗い星を減らす
    for (const s of STARS) { if (s.mag > lim) continue; const a = S.place(s.ra, s.dec, v, S.AT); if (a.alt <= .5) continue; const p = put(G, c, a); if (p.x < -4 || p.x > w + 4 || p.y < 2 || inPoem(p, 6)) continue; x.globalAlpha = Math.min(1, (lim - s.mag) / 1.4 + .25) * Math.min(1, a.alt / 12 + .2); x.fillStyle = '#fff4ea'; x.beginPath(); x.arc(p.x, p.y, Math.max(.7, (3.6 - .62 * s.mag) * (G.small ? .7 : .9)), 0, 7); x.fill(); }
    x.globalAlpha = 1;
    // 大きい月の札。左が空いていれば左、だめなら右
    const now = DAYS[Math.round(v)], tag = now.i === S.DEATH ? ['16日 満月', '午後9時半ごろ'] : [now.lunar.d + '日', S.untilFull(now.i, S.AT)], tz = G.small ? 13 : 16, tw = Math.max(...tag.map((q) => { x.font = `700 ${tz}px ${FONT}`; return x.measureText(q).width; })), over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const place = (e) => ({ e, x: e < 0 ? me.x - G.r - 9 - tw : me.x + G.r + 9, y: me.y - tz * 1.3, w: tw, h: tz * 2.6 }), clash = (b) => (b.x < 4 || b.x + b.w > L - 4 && b.y + b.h > py - 6 ? 9 : 0) + DAYS.filter((q) => { const p = put(G, c, q); return Math.abs(q.i - v) >= .5 && q.alt > 1 && over(b, { x: p.x - G.g, y: p.y - G.g, w: G.g * 2, h: G.g * 2 }); }).length, card = [place(-1), place(1)].sort((a, b) => clash(a) - clash(b))[0];
    // ほかの夜の月。同じ午後 9 時の位置に、小さく置く。札に重なる月と字は出さない
    for (const q of DAYS) {
      const p = put(G, c, q), far = Math.abs(q.i - v); if (q.alt < 1 || far < .5 || p.x < -40 || p.x > w + 40) continue;
      if (inPoem(p, G.g * 2) || inBranch(p) || up && over(card, { x: p.x - G.g, y: p.y - G.g, w: G.g * 2, h: G.g * 2 })) continue;
      x.globalAlpha = Math.min(1, (far - .5) * 2); moon(x, p, G.g, q, false);
      const sz = G.small ? 13 : 15, lw = sz * (q.lunar.d > 9 ? 2.3 : 1.7), stack = [q.i - 1, q.i + 1].some((i) => { if (!DAYS[i]) return false; const n = put(G, c, DAYS[i]); return n.y > p.y && n.y - p.y < G.g * 2 + sz * 2 + 6 && Math.abs(n.x - p.x) < G.g + lw * 1.6; });
      const near = far < 3.5 || stack || p.y + G.g + sz > hy, want = q.i < v ? 1 : -1, side = want < 0 && p.x - G.g - 6 - lw < 4 ? 1 : want > 0 && p.x + G.g + 6 + lw > w - 4 ? -1 : want, tx = near ? p.x + side * (G.g + 6) : p.x, ty = near ? p.y + 5 : p.y + G.g + sz + 3, bx = { x: near ? (side > 0 ? tx : tx - lw) : tx - lw / 2, y: ty - sz, w: lw, h: sz + 2 };
      if (bx.x > 3 && bx.x + lw < w - 3 && !inPoem({ x: bx.x + lw, y: ty }, 2) && !(up && over(card, bx))) say(x, q.lunar.d + '日', tx, ty, sz, near ? (side > 0 ? 'left' : 'right') : 'center', '#f3dfe4', 'rgba(52,34,66,.7)', 400); x.globalAlpha = 1;
    }
    KU.forEach((q, i) => { const last = i === 5, s = last ? z * .7 : z; x.save(); x.translate(px - step * i + (last ? ch * .1 : 0), last ? py + ch * 5.2 : py + (i % 2) * ch * .5); x.scale(s, s); x.fillStyle = '#fff3ef'; x.fill(new Path2D(q.d)); x.restore(); });
    if (up) { if (me.y < hy + G.r) { x.save(); x.beginPath(); x.rect(0, 0, w, hy); x.clip(); moon(x, me, G.r, o, true); tag.forEach((q, i) => say(x, q, card.e < 0 ? me.x - G.r - 9 : me.x + G.r + 9, me.y - 3 + i * tz * 1.3, tz, card.e < 0 ? 'right' : 'left', '#fff8ec', 'rgba(52,34,66,.85)')); x.restore(); } }
    // 丘と桜
    if (!hill || hill.s !== G.s || hill.h !== h) hill = Object.assign(hills(G), { s: G.s, h });
    { let a = Math.round((G.cx - c * G.s) % hill.W); while (a > 0) a -= hill.W; for (; a < w; a += hill.W) x.drawImage(hill.c, a, hy, hill.W, hill.H); }
    branch(x, G);
    for (const [t, az] of [['北', 0], ['北東', 45], ['東', 90], ['南東', 135], ['南', 180], ['南西', 225], ['西', 270], ['北西', 315]]) { const p = put(G, c, { alt: 0, az }); if (p.x > 18 && p.x < w - 18) say(x, t, p.x, hy + (G.small ? 18 : 24), G.small ? 14 : 16, 'center', '#fff', '#4b2f52'); }
    if (!up) {                                                          // 地平線の下の月
      const y = Math.min(h - (G.small ? 20 : 28), hy - o.alt * G.s), r = G.small ? 13 : 18; x.fillStyle = 'rgba(248,237,237,.86)'; x.strokeStyle = INK; x.lineWidth = 1.6; x.setLineDash([3, 3]); x.beginPath(); x.arc(me.x, y, r, 0, 7); x.fill(); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#4b2f52'; x.beginPath(); x.roundRect(me.x + r + 3, y - 13, G.small ? 112 : 128, 26, 4); x.fill(); say(x, `地平線の下 ${Math.round(-o.alt)}°`, me.x + r + 8, y + 5, G.small ? 14 : 16, 'left', '#fff', '#4b2f52');
    }
  }

  let G = null, ctx = null;
  function build() {
    const w = scene.clientWidth, h = scene.clientHeight, d = Math.min(2, devicePixelRatio || 1); G = size(w, h); cv.width = w * d; cv.height = h * d; ctx = cv.getContext('2d'); ctx.scale(d, d); paint(); strip(); takasa(); text();
  }
  function paint() { draw(ctx, G, vk); if ($('cur')) $('cur').setAttribute('transform', `translate(${dx(vk).toFixed(1)} 0)`); }

  /* ---- 旧暦 2 月の 30 夜。高さは光っている面の割合 ---- */
  let cw = 1; const dx = (v) => (v + .5) * cw;
  function strip() {
    const c = $('cells'), w = c.clientWidth, y0 = 58; cw = w / N; c.textContent = ''; c.setAttribute('viewBox', `0 0 ${w} 94`);
    for (const o of DAYS) { const X = dx(o.i), g = cw * .72, H = Math.max(1, 34 * o.illum); el('rect', { x: (X - g / 2).toFixed(2), y: (y0 - H).toFixed(2), width: g.toFixed(2), height: H.toFixed(2), fill: o.i === S.DEATH ? BENI : '#d3a9b6' }, c); if (o.lunar.d % 5 === 0 && o.lunar.d !== 15 && (w > 600 || o.lunar.d > 5) || o.lunar.d === 1) el('text', { x: X, y: y0 + 16, 'text-anchor': !o.i ? 'start' : o.i === N - 1 ? 'end' : 'middle', ...(!o.i ? { dx: -g / 2 } : o.i === N - 1 ? { dx: g / 2 } : {}) }, c, o.lunar.d === 1 ? '2月1日' : o.lunar.d + '日'); }
    el('rect', { x: 0, y: y0, width: w, height: 1.5, fill: INK }, c);
    const a = dx(S.DEATH); el('path', { d: `M${a} ${y0 + 3}l5 8h-10z`, fill: BENI }, c); el('text', { class: 'be', x: a, y: y0 + 31, 'text-anchor': 'middle' }, c, '亡くなった日（16日）');
    const cur = el('g', { id: 'cur' }, c); el('rect', { x: -2, y: 18, width: 4, height: y0 - 16, fill: INK }, cur); el('circle', { cx: 0, cy: 17, r: 11, fill: INK }, cur); el('path', { d: 'M-3.5 12.5l-4 4.5l4 4.5M3.5 12.5l4 4.5l-4 4.5', fill: 'none', stroke: KAMI, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, cur); cur.setAttribute('transform', `translate(${dx(vk).toFixed(1)} 0)`);
  }

  /* ---- 15 日の正午から 17 日の正午までの、月の高さ ---- */
  function takasa() {
    const c = $('takasa'), w = c.clientWidth, h = c.clientHeight, T0 = S.BUDDHA * 24 + 12, T = 48, top = 30, bot = h - 24, y = (a) => top + (75 - a) / 150 * (bot - top), X = (t) => (t - T0) / T * w; c.textContent = ''; c.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const P = []; for (let t = 0; t <= T; t += .5) P.push([X(T0 + t), y(S.look(0, T0 + t).alt)]); const line = P.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L'), y0 = y(0);
    const id = 'sora-ue'; const cp = el('clipPath', { id }, c); el('rect', { x: 0, y: 0, width: w, height: y0 }, cp);
    el('path', { d: `M0 ${y0}L${line}L${w} ${y0}Z`, fill: '#e3bccb', 'clip-path': `url(#${id})` }, c);
    el('path', { d: 'M' + line, fill: 'none', stroke: INK, 'stroke-width': 1.6 }, c); el('rect', { x: 0, y: y0 - .75, width: w, height: 1.5, fill: INK }, c);
    for (const [t, s] of [[24, '16日0時'], [36, '16日正午'], [48, '17日0時']]) { const q = X(S.BUDDHA * 24 + t); el('rect', { x: q, y: top, width: 1, height: bot - top, fill: SEN }, c); el('text', { x: q, y: h - 6, 'text-anchor': 'middle' }, c, s); }
    el('text', { x: 0, y: y0 - 7 }, c, '地平線');
    for (const [i, s] of [[S.BUDDHA, '15日の夜'], [S.DEATH, '16日の夜']]) { const m = (S.rise(i) + S.set(i)) / 2, q = X(m); el('text', { class: 'mk', x: q, y: y0 - 12, 'text-anchor': 'middle' }, c, s); }
    const d = X(S.DEATH * 24 + 14), dy = y(S.look(S.DEATH, 14).alt), hw = X(T0 + 2) / 2; el('rect', { x: d - hw, y: y0, width: hw * 2, height: dy - y0, fill: 'rgba(166,43,85,.2)' }, c); el('circle', { cx: d, cy: dy, r: 5, fill: KAMI, stroke: BENI, 'stroke-width': 2.5 }, c);
    const lx = d + hw + 8; el('text', { class: 'be', x: lx, y: dy + 5 }, c, '亡くなった時刻'); el('text', { x: lx, y: dy + 22 }, c, '午後1〜3時');
    const f = X(S.FULL), fy = y(S.look(0, S.FULL).alt); el('circle', { cx: f, cy: fy, r: 6.5, fill: BENI }, c); el('text', { class: 'be', x: f - 12, y: fy - 14, 'text-anchor': 'middle' }, c, '満月'); el('text', { x: f - 12, y: fy - 30, 'text-anchor': 'middle' }, c, '午後9時半ごろ');
    c.setAttribute('aria-label', '月の高さの線。亡くなった16日の午後1〜3時、月は地平線の下にある。月は午後6時すぎに出て、午後9時半ごろに満月になる。');
  }

  const old = (o) => `旧暦2月${o.lunar.d}日`, west = (o) => `1190年${o.m}月${o.d}日（今の暦で${o.gm}月${o.gd}日）`;
  for (const [id, i, t] of [['jugo', S.BUDDHA, '15日（釈迦の命日）'], ['juroku', S.DEATH, '16日（亡くなった日）']]) [t, '光っている面 ' + S.pct(DAYS[i]), S.untilFull(i, S.AT)].forEach((v, j) => { const e = document.createElement(j ? 'span' : 'b'); e.textContent = v; if (j) $(id).append(' '); $(id).append(e); });
  function text() {
    const o = DAYS[k], down = o.alt < 0, t = S.untilFull(k, S.AT);
    $('date').textContent = old(o); $('west').textContent = west(o); $('moon').textContent = '午後9時は' + t; $('lit-t').textContent = down ? '午後9時、月は地平線の下。光っている面' : '午後9時の月の光っている面'; $('lit').textContent = S.pct(o);
    cv.setAttribute('aria-label', `${old(o)}午後9時、弘川寺から見た空。月は${down ? '地平線の下' : '高さ' + Math.round(o.alt) + '°'}、光っている面は${S.pct(o)}。${t}。`);
    range.value = k; range.setAttribute('aria-valuetext', `${old(o)}、光っている面${S.pct(o)}`); $('prev').disabled = k <= 0; $('next').disabled = k >= N - 1;
    $('jugo').setAttribute('aria-pressed', String(k === S.BUDDHA)); $('juroku').setAttribute('aria-pressed', String(k === S.DEATH)); SoraLink.set('saigyo', '?d=' + o.iso, S, k);
  }
  function go(to, slide) {
    to = Math.max(0, Math.min(N - 1, to)); if (to === k && vk === k) return; k = to; $('msg').textContent = ''; $('card').hidden = true; text();
    try { history.replaceState(null, '', location.pathname + '?d=' + DAYS[k].iso); } catch (e) { /* 枠の中で開いた時 */ }
    cancelAnimationFrame(raf);
    if (still.matches || slide) { vk = k; paint(); } else {
      const a = vk, t0 = performance.now(), T = Math.min(1100, 420 + Math.abs(k - a) * 60);
      (function f(now) { const u = Math.min(1, Math.max(0, (now - t0) / T)); vk = u >= 1 ? k : a + (k - a) * u * u * (3 - 2 * u); paint(); if (u < 1) raf = requestAnimationFrame(f); })(t0);
    }
    if (!slide) rest();
    if (window.yzUsed) window.yzUsed();
  }
  /* 帯を動かしている間は、つまみの読み上げだけにする（下の文と二重に読まない） */
  range.addEventListener('focus', () => $('live').setAttribute('aria-live', 'off')); range.addEventListener('blur', () => $('live').setAttribute('aria-live', 'polite'));
  range.addEventListener('input', () => go(+range.value, true)); range.addEventListener('change', rest);   // 指を離した夜だけ
  $('prev').addEventListener('click', () => go(k - 1)); $('next').addEventListener('click', () => go(k + 1)); $('jugo').addEventListener('click', () => go(S.BUDDHA)); $('juroku').addEventListener('click', () => go(S.DEATH));

  /* ---- シェアの画像（1200×630）。画面と同じ絵を、この端末の canvas で描く ---- */
  const words = (o) => `西行が亡くなった日の月。${old(o)}（1190年${o.m}月${o.d}日）午後9時、${S.untilFull(o.i, S.AT)}。光っている面は${S.pct(o)}。\n願はくは花の下にて春死なむそのきさらぎの望月のころ（西行）`;
  function picture(o) {
    const c = document.createElement('canvas'), W = 1200, H = 630, SH = 520, x = c.getContext('2d'); c.width = W; c.height = H; const keep = hill; hill = null; draw(x, size(W, SH), k); hill = keep;
    x.fillStyle = KAMI; x.fillRect(0, SH, W, H - SH); say(x, `${old(o)}${o.i === S.DEATH ? '（西行が亡くなった日）' : ''}`, 40, SH + 50, 36, 'left', INK); say(x, `1190年${o.m}月${o.d}日 午後9時　光っている面 ${S.pct(o)}　${S.untilFull(o.i, S.AT)}`, 40, SH + 87, 23, 'left', INK);
    say(x, '西行が亡くなった日の月', W - 40, SH + 48, 26, 'right', INK); say(x, 'ほしぞらさんぽ', W - 40, SH + 85, 20, 'right', INK, null, 400); return c;
  }
  const link = () => location.origin + location.pathname + '?d=' + DAYS[k].iso;
  $('share').addEventListener('click', async () => {
    const o = DAYS[k], c = picture(o), name = `saigyo-${o.iso}.jpg`;
    if (navigator.canShare && matchMedia('(pointer: coarse)').matches) {
      const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92)), data = { files: [new File([b], name, { type: 'image/jpeg' })], text: words(o) + '\n' + link() };
      if (navigator.canShare(data)) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
    }
    const u = c.toDataURL('image/jpeg', .92); $('card-img').src = u; $('card-img').alt = words(o); $('card-save').href = u; $('card-save').download = name;
    $('card').hidden = false; $('card').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  });
  $('card-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(words(DAYS[k]) + '\n' + link()); $('msg').textContent = 'リンクをコピーしました'; } catch (e) { $('msg').textContent = 'コピーできませんでした。リンク: ' + link(); }
  });

  /* ---- 下の段。NASA/JPL は Horizons（地面から見た値。2026-12-23 に取得） ---- */
  for (const [i, jpl] of [[S.BUDDHA, '98.6%'], [S.DEATH, '99.8%'], [S.DEATH + 1, '98.3%']]) { const tr = document.createElement('tr'); for (const v of [`2月${i + 1}日`, S.pct(DAYS[i]), jpl]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } $('kurabe').append(tr); }
  let last = 0; new ResizeObserver(() => { const w = scene.clientWidth * 10000 + scene.clientHeight; if (w !== last && scene.clientWidth > 200) { last = w; build(); } }).observe(scene);
})();
