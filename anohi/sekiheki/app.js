'use strict';
/* 画面。計算は sora.js、本文の字は ku.js。保存は、月が斗と牛の間に在る日に止めた事だけ（localStorage）。日付と時刻は URL の ?d= と ?t= */
(function () {
  const S = window.AnohiSekiheki, N = S.N, RAD = Math.PI / 180, NS = 'http://www.w3.org/2000/svg', $ = (id) => document.getElementById(id);
  const scene = $('scene'), cv = $('paint'), dr = $('day'), tr = $('time'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const DAYS = Array.from({ length: N }, (_, i) => S.date(i)), JUNI = 11;
  const BG = '#0c2a31', JI = '#eef1e4', KI = '#e7b04e', USU = '#a9c0bb', FONT = getComputedStyle(document.body).fontFamily;
  const el = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
  const q0 = new URLSearchParams(location.search), from = S.parse(q0.get('d'), q0.get('t'));
  let k = from.i == null ? S.FU : from.i, h = from.h == null ? S.AT : from.h, vk = k, vh = h, raf = 0;

  /* ---- 見た日。月が斗と牛の間に在る日に止めた時に残る ---- */
  const KEY = 'hoshizora-sanpo_anohi-sekiheki', found = new Set();
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) for (const i of S.BETWEEN) if (v.includes(DAYS[i].iso)) found.add(i); } catch (e) { /* 読めない時は 0 日から */ }
  function rest() { if (!S.BETWEEN.includes(k) || found.has(k)) return; found.add(k); try { localStorage.setItem(KEY, JSON.stringify([...found].sort((a, b) => a - b).map((i) => DAYS[i].iso))); } catch (e) { /* 保存できない時は残さない */ } }

  const STARS = []; for (let i = 0; i < CATALOG.length; i += 4) if (CATALOG[i + 2] < 450) STARS.push(Object.assign(S.star(CATALOG[i] / 1000, CATALOG[i + 1] / 100), { mag: CATALOG[i + 2] / 100 }));
  const T0 = S.TOU.stars[S.TOU.key], G0 = S.GYU.stars[S.GYU.key];
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  function wash(x, cx, cy, rx, ry, col, a) {
    x.save(); x.translate(cx, cy); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.55, `rgba(${col},${a * .45})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
  }
  function say(x, t, px, py, sz, al, col, back, w) { x.font = `${w || 700} ${sz}px ${FONT}`; x.textAlign = al; if (back) { x.strokeStyle = back; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeText(t, px, py); } x.fillStyle = col; x.fillText(t, px, py); }

  /* ---- 絵の寸法。1° の長さは縦も横も同じ。左右の真ん中は、月と斗牛の間 ---- */
  function size(w, h) { const small = w < 640, s = small ? w / 121 : Math.min((h * .7 - 16) / 57, (w / 2 - 150) / 62), hy = Math.round(small ? s * 57 + 12 : h * .7); return { w, h, small, s, hy, r: Math.max(small ? 11 : 15, s * 3.4), g: Math.max(5, s * 1.55) }; }
  const turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;
  function litPath(x, r, f) { const t = r * (1 - 2 * f); x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); x.ellipse(0, 0, Math.abs(t), r, 0, Math.PI / 2, -Math.PI / 2, t > 0); x.closePath(); }

  /* 岸は方角に付いて流れる。赤土の岩と低い丘を、地平線の下に置く */
  function bank(x, G, c) {
    const { w, hy, s, small } = G, H = small ? 18 : 32;
    const top = (az) => .5 + .2 * Math.sin(az * RAD * 5) + .14 * Math.sin(az * RAD * 13 + 2) + .1 * Math.sin(az * RAD * 31 + 1) + .06 * Math.sin(az * RAD * 58), path = (k0, up) => { x.beginPath(); x.moveTo(0, hy); x.lineTo(w, hy); for (let i = w; i >= -4; i -= 4) { const az = c + (i - w / 2) / s; x.lineTo(i, hy + H * (up + (1 - up) * top((az - 90) * k0))); } x.closePath(); };
    path(1, .45); const g = x.createLinearGradient(0, hy, 0, hy + H); g.addColorStop(0, '#5a2f25'); g.addColorStop(1, '#a4553a'); x.fillStyle = g; x.fill();
    x.save(); x.clip(); x.strokeStyle = 'rgba(48,20,16,.5)'; x.lineWidth = 1; for (let a = 0; a < 360; a += 2.4) { const p = w / 2 + turn(a - c) * s, r = rnd(Math.round(a * 10) + 3); r(); if (p < -9 || p > w + 9) continue; x.beginPath(); x.moveTo(p, hy + 3); x.lineTo(p + (r() - .5) * 7, hy + H * (.4 + r() * .5)); x.stroke(); } x.restore();
    path(2, -.12); x.fillStyle = '#0a2227'; x.fill();
  }
  function water(x, G, c, me, o) {
    const { w, h, hy, small } = G, r = rnd(1082), g = x.createLinearGradient(0, hy, 0, h); g.addColorStop(0, '#2c6562'); g.addColorStop(.35, '#14424a'); g.addColorStop(1, BG); x.fillStyle = g; x.fillRect(0, hy, w, h - hy);
    for (let i = 0; i < w / 4; i++) { const y = hy + Math.pow(r(), 1.3) * (h - hy), d = (y - hy) / (h - hy), L = (10 + r() * 46) * (.4 + d); x.fillStyle = `rgba(${i % 2 ? '150,196,184' : '6,28,34'},${.10 + .10 * r()})`; x.fillRect(r() * w - L / 2, y, L, 1 + d); }
    if (o.moon.alt > 0) for (let i = 0; i < 150; i++) { const d = Math.pow(r(), .9), y = hy + 14 + d * (h - hy - 14), W = (small ? 9 : 16) + d * (small ? 26 : 60), u = (r() + r() + r()) / 1.5 - 1, L = 5 + r() * (8 + 22 * d); x.fillStyle = `rgba(255,240,200,${(.62 - .42 * d) * (1 - Math.abs(u) * .7)})`; x.fillRect(me.x + u * W - L / 2, y, L, 1.2 + d * 1.6); }
  }
  /* 舟: 蘇軾と客、笛の人、船頭 */
  function boat(x, G) {
    const { w, h, hy, small } = G, u = small ? .82 : Math.min(1.25, (h - hy) / 96), px = w * (small ? .3 : .47), py = hy + (h - hy) * (small ? .66 : .68); x.save(); x.translate(px, py); x.scale(u, u);
    x.fillStyle = 'rgba(4,20,24,.5)'; x.beginPath(); x.ellipse(0, 13, 62, 4, 0, 0, 7); x.fill();
    x.fillStyle = '#061a1f'; x.beginPath(); x.moveTo(-66, -4); x.quadraticCurveTo(-46, 12, 0, 12); x.quadraticCurveTo(46, 12, 70, -9); x.quadraticCurveTo(40, 3, 0, 3); x.quadraticCurveTo(-40, 3, -66, -4); x.fill();
    x.beginPath(); x.moveTo(-14, 4); x.lineTo(-14, -13); x.quadraticCurveTo(4, -23, 22, -13); x.lineTo(22, 4); x.fill();
    for (const [a, b] of [[-44, 0], [-27, 1]]) { x.beginPath(); x.arc(a, b - 15, 3.6, 0, 7); x.fill(); x.fillRect(a - 1.6, b - 21, 3.2, 3); x.beginPath(); x.moveTo(a - 7, b + 4); x.quadraticCurveTo(a - 6, b - 11, a, b - 11); x.quadraticCurveTo(a + 6, b - 11, a + 7, b + 4); x.fill(); }
    x.beginPath(); x.arc(46, -27, 3.4, 0, 7); x.fill(); x.beginPath(); x.moveTo(40, 0); x.quadraticCurveTo(41, -23, 46, -23); x.quadraticCurveTo(51, -23, 51, -2); x.fill();
    x.strokeStyle = '#061a1f'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(43, -34); x.lineTo(62, 22); x.stroke(); x.restore();
  }

  /** 2 つの向きの間の大円を点の並びにする */
  function arc(a, b) {
    const v = (o) => [Math.cos(o.alt * RAD) * Math.sin(o.az * RAD), Math.cos(o.alt * RAD) * Math.cos(o.az * RAD), Math.sin(o.alt * RAD)], p = v(a), q = v(b), d = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))), out = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, m = Math.sin((1 - t) * d) / Math.sin(d), n = Math.sin(t * d) / Math.sin(d), w = p.map((e, j) => e * m + q[j] * n); out.push({ alt: Math.asin(w[2]) / RAD, az: (Math.atan2(w[0], w[1]) / RAD + 360) % 360 }); }
    return out;
  }

  function draw(x, G, v, t) {
    const { w, h: ht, hy, s, small } = G, o = S.sky(v, t), B = o.at(T0).az, c = B + 45 * Math.sin(turn(o.moon.az - B) * RAD), put = (a) => ({ x: w / 2 + turn(a.az - c) * s, y: hy - a.alt * s, alt: a.alt }), P = (a) => put(o.at(a)), me = put(o.moon), up = o.moon.alt > 0;
    const sz = small ? 13 : 15, back = 'rgba(8,34,42,.85)', g = x.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, '#071c27'); g.addColorStop(.55, '#0f3a45'); g.addColorStop(1, '#4b8a80'); x.fillStyle = g; x.fillRect(0, 0, w, hy);
    x.save(); x.beginPath(); x.rect(0, 0, w, hy); x.clip();
    if (up) { wash(x, me.x, me.y, G.r * 7, G.r * 7, '236,238,204', .34 * o.moon.illum + .08); }
    // 本文の場所（広い画面は空の右、狭い画面は水の右）。星をここには置かない
    const ch = small ? Math.min(19, (ht - hy - 34) / 7) : Math.min(32, ht / 12.5), step = ch * 1.5, tx = w - (small ? 14 : Math.max(24, w * .044)) - ch, ty = small ? hy + 26 : Math.max(14, (hy - ch * 7) / 2 - 6), TL = tx - step * 2 - 6, inText = (p, r) => !small && p.x > TL - r;
    // 斗と牛の間の帯
    { const edge = (ra) => Array.from({ length: 41 }, (_, i) => P({ ra, dec: (-60 + i * 2.25) * RAD })), a = edge(T0.ra), b = edge(G0.ra); x.fillStyle = `rgba(231,176,78,${o.between ? .34 : .17})`; x.beginPath(); [...a, ...b.reverse()].forEach((p, i) => (i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y))); x.closePath(); if (Math.abs(a[20].x - b[20].x) < 40 * s) x.fill(); }
    for (const q of STARS) { const p = P(q); if (p.alt < .5 || p.x < -4 || p.x > w + 4 || p.y < 2 || inText(p, 6)) continue; x.globalAlpha = Math.min(1, (4.9 - q.mag) / 2.4) * Math.min(1, p.alt / 12 + .2) * .9; x.fillStyle = '#eaf4ea'; x.beginPath(); x.arc(p.x, p.y, Math.max(.6, (3.4 - .58 * q.mag) * (small ? .66 : .85)), 0, 7); x.fill(); }
    x.globalAlpha = 1;
    // ほかの日の月。同じ時刻の位置に小さく置く
    for (const d of DAYS) {
      const far = Math.abs(d.i - v); if (far < .5 || far > 12) continue; const f = Math.floor(t * 6) / 6, m = S.sky(d.i, f).moon, p = put(m); if (m.alt < 1.5 || p.x < 8 || p.x > w - 8 || inText(p, G.g * 2)) continue; const n = S.sky(d.i, f);
      x.globalAlpha = Math.min(1, (far - .5) * 2) * .9; x.fillStyle = 'rgba(12,42,49,.75)'; x.beginPath(); x.arc(p.x, p.y, G.g, 0, 7); x.fill(); x.save(); x.translate(p.x, p.y); const su = put(n.sun); x.rotate(Math.atan2(su.y - p.y, su.x - p.x)); litPath(x, G.g, m.illum); x.fillStyle = '#b9cdc0'; x.fill(); x.restore();
      const ly = d.i === 9 ? p.y - G.g - 4 : p.y + G.g + sz + (S.BETWEEN.includes(d.i) ? (small ? 9 : 13) : 1);
      if (p.x > 22 && p.x < w - 22 && ly < hy - 3 && ly > sz) say(x, d.lunar.d + (small ? '' : '日'), p.x, ly, sz, 'center', S.BETWEEN.includes(d.i) ? KI : '#cfe0d6', back, S.BETWEEN.includes(d.i) ? 700 : 400); x.globalAlpha = 1;
    }
    // 月からの離れ
    if (up) for (const star of [T0, G0]) {
      const e = o.at(star), L = arc(o.moon, e).map(put); x.strokeStyle = JI; x.lineWidth = 1.4; x.setLineDash([5, 4]); x.beginPath(); let on = false; for (const p of L) { if (p.alt < 0) { on = false; continue; } if (on) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); on = true; } x.stroke(); x.setLineDash([]);
    }
    // 斗と牛
    for (const z of [S.TOU, S.GYU]) {
      const V = z.stars.map(P); x.strokeStyle = KI; x.lineWidth = small ? 1.3 : 1.8; for (const [a, b] of z.ln) { x.beginPath(); x.moveTo(V[a].x, V[a].y); x.lineTo(V[b].x, V[b].y); x.stroke(); }
      x.fillStyle = '#ffe3a4'; V.forEach((p, i) => { x.beginPath(); x.arc(p.x, p.y, Math.max(1.5, (4.4 - .52 * z.stars[i].mag) * (small ? .72 : 1)), 0, 7); x.fill(); });
      const tou = z === S.TOU, cy = tou ? Math.max(...V.map((p) => p.y)) + sz + 9 : Math.min(...V.map((p) => p.y)) - 9, cx = V.reduce((a, p) => a + p.x, 0) / 6, t2 = up ? `月から${Math.round(tou ? o.tou : o.gyu)}°` : '', close = tou ? o.tou < 14 : o.gyu < 14;
      if (cy < hy - 4 && !(close && me.y < cy && tou)) { const wz = sz + 5, wt = t2 ? t2.length * (sz + 1) * .78 : 0, x0 = close && !tou ? Math.max(6, Math.min(cx - (wz + wt) / 2, me.x - G.r - wz - wt - 12)) : Math.min(cx - (wz + wt) / 2, w - wz - wt - 6); say(x, z.name, x0, cy, wz, 'left', KI, back); if (t2) say(x, t2, x0 + wz + 5, cy, sz + 1, 'left', JI, back); }
    }
    if (up) {
      const su = put(o.sun); x.fillStyle = '#48706f'; x.beginPath(); x.arc(me.x, me.y, G.r, 0, 7); x.fill(); x.save(); x.translate(me.x, me.y); x.rotate(Math.atan2(su.y - me.y, su.x - me.x)); litPath(x, G.r, o.moon.illum); x.fillStyle = '#fff7dc'; x.fill(); x.restore();
      say(x, '月', me.x, me.y - G.r < sz + 14 ? me.y + G.r + sz + 7 : me.y - G.r - 7, sz + 3, 'center', JI, back);
    }
    x.restore();
    water(x, G, c, me, o); bank(x, G, c); boat(x, G);
    for (const [n, az] of [['北', 0], ['北東', 45], ['東', 90], ['南東', 135], ['南', 180], ['南西', 225], ['西', 270], ['北西', 315]]) { const p = put({ alt: 0, az }); if (p.x > 18 && p.x < w - 18) say(x, n, p.x, hy + (small ? 15 : 20), small ? 13 : 16, 'center', '#fff', 'rgba(40,18,14,.9)'); }
    if (!up) say(x, `月は地平線の下 ${Math.round(-o.moon.alt)}°`, small ? 14 : w / 2, small ? hy + 44 : hy + 54, sz + 2, small ? 'left' : 'center', JI, back);
    KU.forEach((q, i) => { const last = i === 2, z = ch / 106 * (last ? .72 : 1); x.save(); x.translate(tx - step * i + (last ? ch * .3 : 0), last ? ty + ch * 5.4 : ty); x.scale(z, z); x.fillStyle = JI; x.fill(new Path2D(q.d)); x.restore(); });
  }

  let G = null, ctx = null;
  function build() { const w = scene.clientWidth, ht = scene.clientHeight, d = Math.min(2, devicePixelRatio || 1); G = size(w, ht); cv.width = w * d; cv.height = ht * d; ctx = cv.getContext('2d'); ctx.scale(d, d); paint(); strips(); text(); }
  function paint() { draw(ctx, G, vk, vh); cursor(); }

  /* ---- 日付の帯と時刻の帯 ---- */
  let cw = 1, tw = 1; const dx = (v) => (v + .5) * cw, tX = (v) => (v - S.H0) / (S.H1 - S.H0) * tw;
  function knob(p, id, y0) { const c = el('g', { id }, p); el('rect', { x: -2, y: 18, width: 4, height: y0 - 16, fill: JI }, c); el('circle', { cx: 0, cy: 17, r: 11, fill: JI }, c); el('path', { d: 'M-3.5 12.5l-4 4.5l4 4.5M3.5 12.5l4 4.5l-4 4.5', fill: 'none', stroke: BG, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, c); }
  function strips() {
    const c = $('cells'), w = c.clientWidth, y0 = 58, B = S.BETWEEN; cw = w / N; c.textContent = ''; c.setAttribute('viewBox', `0 0 ${w} 94`);
    for (const o of DAYS) { const X = dx(o.i), g = cw * .72, on = B.includes(o.i), H = on ? 26 : 14; el('rect', { x: (X - g / 2).toFixed(2), y: y0 - H, width: g.toFixed(2), height: H, fill: on ? KI : o.i === S.FU ? JI : '#3c6a6c' }, c); if ([1, 5, 20, 25, 29].includes(o.lunar.d) && (w > 600 || o.lunar.d !== 5 && o.lunar.d !== 25)) el('text', { x: X + (o.i ? o.i === N - 1 ? g / 2 : 0 : -g / 2), y: y0 + 16, 'text-anchor': o.i ? o.i === N - 1 ? 'end' : 'middle' : 'start' }, c, (o.i ? '' : '7月') + o.lunar.d + '日'); }
    el('rect', { x: 0, y: y0, width: w, height: 1.5, fill: JI }, c);
    const a = dx(B[0]) - cw / 2, b = dx(B[B.length - 1]) + cw / 2, f = dx(S.FU); el('path', { d: `M${a} ${y0 + 5}v5H${b}v-5`, fill: 'none', stroke: KI, 'stroke-width': 1.5 }, c); el('text', { class: 'be', x: b, y: y0 + 25, 'text-anchor': 'end' }, c, '斗と牛の間'); el('path', { d: `M${f} ${y0 + 3}l5 8h-10z`, fill: JI }, c); el('text', { class: 'mk', x: w > 600 ? f : f - 6, y: y0 + 32, 'text-anchor': w > 600 ? 'middle' : 'start' }, c, '赤壁賦の夜（16日）'); knob(c, 'dcur', y0);
    const t = $('hours'), W = t.clientWidth; tw = W; t.textContent = ''; t.setAttribute('viewBox', `0 0 ${W} 94`);
    el('rect', { x: 0, y: y0 - 14, width: W, height: 14, fill: '#3c6a6c' }, t); el('rect', { x: 0, y: y0, width: W, height: 1.5, fill: JI }, t);
    for (const [v, s, an] of [[19, '午後7時', 'start'], [21, '9時', 'middle'], [24, '午前0時', 'middle'], [27, '3時', 'middle'], [29, '5時', 'end']].filter((a) => W > 300 || a[0] !== 21)) { el('rect', { x: Math.min(W - 1, tX(v)), y: y0, width: 1, height: 6, fill: JI }, t); el('text', { x: tX(v), y: y0 + 19, 'text-anchor': an }, t, s); } knob(t, 'tcur', y0); cursor();
  }
  function cursor() { if ($('dcur')) $('dcur').setAttribute('transform', `translate(${dx(vk).toFixed(1)} 0)`); if ($('tcur')) $('tcur').setAttribute('transform', `translate(${tX(vh).toFixed(1)} 0)`); }

  const old = (o) => `旧暦7月${o.lunar.d}日`, west = (o) => `1082年${o.m}月${o.d}日（今の暦で${o.gm}月${o.gd}日）`, apart = (s) => `月は斗から${Math.round(s.tou)}°、牛から${Math.round(s.gyu)}°`;
  for (const [id, i, t, u] of [['juni', JUNI, '7月12日', '月は斗と牛の間'], ['juroku', S.FU, '7月16日（赤壁賦の夜）', '月の出 午後7時ごろ、東']]) { const s = S.sky(i, S.AT); [t, `斗から${Math.round(s.tou)}°、牛から${Math.round(s.gyu)}°`, u].forEach((v, j) => { const e = document.createElement(j ? 'span' : 'b'); e.textContent = v; if (j) $(id).append(' '); $(id).append(e); }); }
  function text() {
    const o = DAYS[k], s = S.sky(k, h);
    $('date').textContent = old(o); $('west').textContent = west(o); $('moon').textContent = apart(s); $('where').textContent = `${S.hm(h)}　${S.moonText(s)}${s.between ? '　斗と牛の間' : ''}`;
    cv.setAttribute('aria-label', `${old(o)}、${S.hm(h)}の黄州の空。${S.moonText(s)}。${apart(s)}。`);
    dr.value = k; dr.setAttribute('aria-valuetext', `${old(o)}、${apart(s)}`); tr.value = Math.round(h * 60); tr.setAttribute('aria-valuetext', `${S.hm(h)}、${S.moonText(s)}`); $('prev').disabled = k <= 0; $('next').disabled = k >= N - 1;
    $('juni').setAttribute('aria-pressed', String(k === JUNI)); $('juroku').setAttribute('aria-pressed', String(k === S.FU));
  }
  const query = () => { const m = Math.round(h * 60) % 1440; return '?d=' + DAYS[k].iso + '&t=' + String(Math.floor(m / 60)).padStart(2, '0') + String(m % 60).padStart(2, '0'); };
  function go(i, hh, jump) {
    k = Math.max(0, Math.min(N - 1, i)); h = hh; $('msg').textContent = ''; $('card').hidden = true; text();
    try { history.replaceState(null, '', location.pathname + query()); } catch (e) { /* 枠の中で開いた時 */ }
    cancelAnimationFrame(raf);
    if (still.matches || !jump) { vk = k; vh = h; paint(); } else {
      const a = vk, b = vh, t0 = performance.now(), T = Math.min(1300, 420 + Math.abs(k - a) * 110 + Math.abs(h - b) * 60);
      (function f(now) { const u = Math.min(1, Math.max(0, (now - t0) / T)), e = u * u * (3 - 2 * u); vk = u >= 1 ? k : a + (k - a) * e; vh = u >= 1 ? h : b + (h - b) * e; paint(); if (u < 1) raf = requestAnimationFrame(f); })(t0);
    }
    if (jump) rest(); if (window.yzUsed) window.yzUsed();
  }
  /* 帯を動かしている間は、つまみの読み上げだけにする（下の文と二重に読まない） */
  for (const r of [dr, tr]) { r.addEventListener('focus', () => $('live').setAttribute('aria-live', 'off')); r.addEventListener('blur', () => $('live').setAttribute('aria-live', 'polite')); r.addEventListener('change', rest); }
  dr.addEventListener('input', () => go(+dr.value, h, false)); tr.addEventListener('input', () => go(k, +tr.value / 60, false));
  $('prev').addEventListener('click', () => go(k - 1, h, true)); $('next').addEventListener('click', () => go(k + 1, h, true)); $('juni').addEventListener('click', () => go(JUNI, S.AT, true)); $('juroku').addEventListener('click', () => go(S.FU, S.AT, true));

  /* ---- シェアの画像（1200×630）。画面と同じ絵を、この端末の canvas で描く ---- */
  const words = () => `赤壁賦に書かれた月の位置。${old(DAYS[k])}（1082年${DAYS[k].m}月${DAYS[k].d}日）${S.hm(h)}、黄州。${apart(S.sky(k, h))}。\n月出於東山之上、徘徊於斗牛之間（蘇軾『赤壁賦』）`;
  function picture() {
    const c = document.createElement('canvas'), W = 1200, H = 630, SH = 520, x = c.getContext('2d'), o = DAYS[k], s = S.sky(k, h); c.width = W; c.height = H; draw(x, size(W, SH), k, h);
    x.fillStyle = BG; x.fillRect(0, SH, W, H - SH); say(x, apart(s), 40, SH + 50, 36, 'left', JI); say(x, `${old(o)}${k === S.FU ? '（赤壁賦の夜）' : ''}　${S.hm(h)}　${S.moonText(s)}`, 40, SH + 87, 23, 'left', JI);
    say(x, '赤壁賦に書かれた月の位置', W - 40, SH + 48, 26, 'right', JI); say(x, 'ほしぞらさんぽ', W - 40, SH + 85, 20, 'right', USU, null, 400); return c;
  }
  const link = () => location.origin + location.pathname + query();
  $('share').addEventListener('click', async () => {
    const c = picture(), name = `sekiheki-${DAYS[k].iso}.jpg`;
    if (navigator.canShare && matchMedia('(pointer: coarse)').matches) {
      const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92)), data = { files: [new File([b], name, { type: 'image/jpeg' })], text: words() + '\n' + link() };
      if (navigator.canShare(data)) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
    }
    const u = c.toDataURL('image/jpeg', .92); $('card-img').src = u; $('card-img').alt = words(); $('card-save').href = u; $('card-save').download = name;
    $('card').hidden = false; $('card').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  });
  $('card-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(words() + '\n' + link()); $('msg').textContent = 'リンクをコピーしました'; } catch (e) { $('msg').textContent = link(); }
  });

  /* ---- 下の段。NASA/JPL は Horizons（地面から見た値。2026-12-23 に取得） ---- */
  $('nanto').textContent = '午後9時すぎから午前0時すぎまで、月は南東にある';
  for (const [i, jpl] of [[JUNI, '方位164.5°、高さ39.5°'], [S.FU, '方位111.2°、高さ24.4°']]) { const m = S.sky(i, S.AT).moon, e = document.createElement('tr'); for (const v of [`7月${i + 1}日`, `方位${m.az.toFixed(1)}°、高さ${m.air.toFixed(1)}°`, jpl]) { const td = document.createElement('td'); td.textContent = v; e.append(td); } $('kurabe').append(e); }
  let last = 0; new ResizeObserver(() => { const w = scene.clientWidth * 10000 + scene.clientHeight; if (w !== last && scene.clientWidth > 200) { last = w; build(); } }).observe(scene);
})();
