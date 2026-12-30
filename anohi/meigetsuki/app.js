'use strict';
/* 画面。計算は sora.js、記録の字は ku.js。保存は、調べた日と、押した記録の印だけ（localStorage）。日付と時刻は URL の ?d= と ?t= */
(function () {
  const S = window.AnohiKyaku, muki = window.AnohiMuki, N = S.N, RAD = Math.PI / 180, $ = (id) => document.getElementById(id);
  const scene = $('scene'), cv = $('paint'), dr = $('day'), tr = $('time'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const DAYS = Array.from({ length: N }, (_, i) => S.date(i)), OXSEEN = DAYS.map((o) => S.atOx(o.i));
  const INK = '#2b2723', KAMI = '#f4ead3', KI = '#efb81c', NS = 'http://www.w3.org/2000/svg';
  const el = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); if (text != null) e.textContent = text; parent.appendChild(e); return e; };

  const q = new URLSearchParams(location.search), from = S.parse(q.get('d'), q.get('t'));
  let k = from.i == null ? S.SONG : from.i, h = from.h == null ? S.OX : from.h, vk = k, vh = h, raf = 0;   // 初めは『宋史』の日、丑の時の終わり

  /* ---- 調べた日。丑の時に見えた = 1、丑の時の終わりまで見て見えない = 0 ---- */
  const KEY = 'hoshizora-sanpo_anohi-meigetsuki', done = new Map(), marks = new Set(); let answer = false;
  try { const v = JSON.parse(localStorage.getItem(KEY)) || {}; if (Array.isArray(v.d)) v.d.forEach((i) => { if (Number.isInteger(i) && i >= 0 && i < N) done.set(i, OXSEEN[i]); }); if (Array.isArray(v.m)) v.m.forEach((m) => { if (m === 'rec' || m === 'song') marks.add(m); }); } catch (e) { /* 保存を読めない時は 0 日から */ }
  const solved = () => done.has(S.FIRST) && done.has(S.FIRST - 1);
  function rest() {
    const s = S.sky(k, h); if (done.has(k) || !(s.ox && s.guest.seen) && h !== S.OX) return;
    done.set(k, OXSEEN[k]); save(); strips(); goal();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ d: [...done.keys()].sort((a, b) => a - b), m: [...marks] })); } catch (e) { /* 保存できない時は、開いている間だけ */ } }
  const long = (o) => `旧暦${o.lunar.m}月${o.lunar.d}日`, west = (o) => `1054年${o.m}月${o.d}日`;
  function goal() { const o = DAYS[S.FIRST], ok = solved() || answer; $('goal').textContent = ok ? `旧暦${o.lunar.m}月${DAYS[S.RISE].lunar.d}〜${o.lunar.d}日ごろ` : '？'; $('takasa').hidden = !ok; }
  for (const i of [34, 36, 37, 39, 41, 43, 45]) { const li = document.createElement('li'), b = document.createElement('b'), a = S.sky(i, S.OX).guest.alt; b.textContent = (a < 0 ? '−' : '') + Math.abs(a).toFixed(1) + '°'; li.append(DAYS[i].lunar.d + '日', b); $('takasa-l').append(li); }

  /* ---- 星。明るい順に 5 等まで ---- */
  const STARS = []; for (let i = 0; i < CATALOG.length; i += 4) if (CATALOG[i + 2] < 500) { const [ra, dec] = S.star(CATALOG[i] / 1000, CATALOG[i + 1] / 100); if (dec > -0.96) STARS.push({ ra, dec, mag: CATALOG[i + 2] / 100, bv: CATALOG[i + 3] / 100 }); }
  const LINES = ['tau', 'ori'].map((id) => { const c = CONS.find((x) => x.id === id); return { id, p: c.ss.map((s) => { const [ra, dec] = S.star(s[0], s[1]); return { ra, dec, mag: s[2] }; }), ln: c.ln }; });
  const at = (a, d) => { const [ra, dec] = S.star(a, d); return { ra, dec }; }, ORI = at(5.6, 2), TAU = at(4.5, 11);

  /* ---- 絵の寸法。左が空（東を向く。1° の長さは縦も横も同じ）、右が記録の紙。
     地平線は超新星と一緒に動く: 沈んでいる日は地面の下を、昇った日は空を広く見せる ---- */
  function size(w, ht, g) {
    const small = w < 640, ch = small ? Math.min(21, ht / 15) : Math.min(30, ht / 12.4), step = ch * 1.4, pad = small ? 10 : 20, rm = small ? 8 : Math.max(16, Math.min(72, w * .044));
    const pw = step * 3 + ch + pad * 2, sw = Math.round(w - rm - pw - (small ? 6 : 20)), a = g.alt;
    const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, below = 25.5 - 16.5 * ease((a + 16) / 20) - 4 * ease((a - 6) / 16);
    const s = Math.min(small ? sw / 56 : sw / 120, small ? 9 : ht / 41, ht / (Math.max(0, a) + 6 + below));
    return { w, sw, h: ht, small, s, ch, step, pad, px: w - rm - pw, pw, mid: small ? 54 + (g.az - 39) * .4 : 74, hy: Math.round(ht - below * s), top: small ? 10 : 14 };
  }
  const place = (G, o) => ({ x: G.sw / 2 + (((o.az - G.mid + 540) % 360) - 180) * G.s, y: G.hy - o.alt * G.s });
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`;
  function wash(x, cx, cy, rx, ry, col, a) {
    x.save(); x.translate(cx, cy); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.55, `rgba(${col},${a * .5})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
  }
  function say(x, t, px, py, sz, al, col, back, w) { x.font = `${w || 700} ${sz}px ${FONT}`; x.textAlign = al; if (back) { x.strokeStyle = back; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeText(t, px, py); } x.fillStyle = col; x.fillText(t, px, py); }
  const FONT = getComputedStyle(document.body).fontFamily;

  /* 夜の空: 藍を重ね、夜明けは太陽の側から明るむ */
  function night(x, G, o) {
    const { w, hy, top } = G, r = rnd(1054), t = Math.max(0, Math.min(1, (o.sun.alt + 17) / 16)), e = t * t * (3 - 2 * t), sun = place(G, o.sun);
    x.fillStyle = KAMI; x.fillRect(0, 0, w, G.h);
    // 上の縁は刷毛の跡
    x.save(); x.beginPath(); x.moveTo(0, hy); x.lineTo(0, top);
    for (let i = 0; i <= w; i += 3) x.lineTo(i, top * (.55 + .4 * Math.sin(i / 47) * Math.sin(i / 131 + 1) + .22 * r())); x.lineTo(w, hy); x.closePath(); x.clip();
    const g = x.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, mix([19, 28, 66], [108, 132, 170], e)); g.addColorStop(.6, mix([28, 42, 88], [158, 168, 188], e)); g.addColorStop(1, mix([46, 60, 108], [232, 190, 150], e));
    x.fillStyle = g; x.fillRect(0, 0, w, hy);
    for (let i = 0; i < 26; i++) wash(x, r() * w, r() * hy, w * (.08 + r() * .2), hy * (.05 + r() * .16), i % 2 ? '10,16,44' : '74,88,142', .17);
    if (t > 0) { wash(x, sun.x, hy, w * .62, hy * .62, '236,150,92', .75 * e); wash(x, sun.x, hy, w * .32, hy * .3, '255,206,120', .8 * e); }
    // すやり霞
    x.fillStyle = `rgba(226,214,190,${.10 + .14 * e})`;
    for (const [a, b, c, d] of [[-.05, .24, .70, .05], [.06, .34, .735, .05], [-.05, .15, .77, .05], [.66, 1.05, .80, .05], [.78, 1.05, .835, .05]]) { const y = hy * c, H = hy * d; x.beginPath(); x.roundRect(a * w, y, (b - a) * w, H, H / 2); x.fill(); }
    x.restore();
  }
  /* 地面: 山と家並みの影は地平線の下に置く（高さの読みを変えない） */
  function ground(x, G, o) {
    const { w, h: ht, hy, s } = G, r = rnd(77), band = Math.max(16, s * 2.6), sun = place(G, o.sun);
    x.fillStyle = '#cdbb93'; x.fillRect(0, hy, w, ht - hy);
    wash(x, sun.x, sun.y, s * 26, s * 15, '222,120,72', .42);
    for (let i = 0; i < w / 14; i++) { x.fillStyle = 'rgba(90,70,40,.09)'; x.fillRect(r() * w, hy + band + r() * (ht - hy), 20 + r() * 80, 1.3); }
    x.fillStyle = '#121a3a'; x.beginPath(); x.moveTo(0, hy); x.lineTo(w, hy);
    for (let i = w; i >= -5; i -= 5) x.lineTo(i, hy + band * (.82 + .2 * Math.sin(i / 61) + .12 * Math.sin(i / 23 + 2))); x.closePath(); x.fill(); x.save(); x.clip();
    const wa = (cx, y, a, b) => { x.beginPath(); x.moveTo(cx - a, y + b); x.quadraticCurveTo(cx - a * .66, y + b * .8, cx - a * .58, y); x.lineTo(cx + a * .58, y); x.quadraticCurveTo(cx + a * .66, y + b * .8, cx + a, y + b); x.closePath(); x.fill(); x.fillRect(cx - a * .7, y + b, a * 1.4, b * .7); };
    x.fillStyle = '#2c3a68'; for (let i = 0; i < w / 46; i++) wa(r() * w, hy + 3 + r() * band * .3, 9 + r() * 13, 5 + r() * 4); x.restore();
  }
  /* 月の形（光っている側を太陽に向ける） */
  function phase(r, f) { const t = r * (1 - 2 * f); return new Path2D(`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(t).toFixed(2)} ${r} 0 0 ${t > 0 ? 0 : 1} 0 ${-r}Z`); }
  const tone = (bv) => (bv > 1.2 ? '#ffd3a6' : bv > .6 ? '#ffeccb' : bv < 0 ? '#dfe8ff' : '#fffdf2');
  function dot(x, G, p, mag, alt, lim, col) {
    const m = S.faint(mag, alt), a = Math.max(0, Math.min(1, (lim - m) / 1.6)); if (!a) return 0;
    x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.arc(p.x, p.y, Math.max(.55, (4.6 - .72 * mag) * (G.small ? .62 : .8)), 0, 7); x.fill(); x.globalAlpha = 1; return a;
  }
  /* 客星: 記録の「孛」= 光の筋の出た星 */
  function guest(x, G, o, p) {
    const u = G.small ? .8 : 1.1;
    if (o.guest.alt <= 0) { x.strokeStyle = INK; x.lineWidth = 1.6; x.setLineDash([3, 3]); x.fillStyle = 'rgba(239,184,28,.55)'; x.beginPath(); x.arc(p.x, p.y, 7 * u, 0, 7); x.fill(); x.stroke(); x.setLineDash([]); return; }
    if (!o.guest.seen) return;
    wash(x, p.x, p.y, 40 * u, 40 * u, '255,206,84', .6); x.fillStyle = KI;
    for (let i = 0; i < 12; i++) { x.save(); x.translate(p.x, p.y); x.rotate(i * Math.PI / 6 + .2); const L = (i % 2 ? 13 : 21) * u; x.beginPath(); x.moveTo(-1.6 * u, 0); x.lineTo(0, -L); x.lineTo(1.6 * u, 0); x.closePath(); x.fill(); x.restore(); }
    x.fillStyle = '#fff6d2'; x.beginPath(); x.arc(p.x, p.y, 5.2 * u, 0, 7); x.fill();
  }

  /* ---- 記録の字。空の右の、星の無い紙に置く。今の空に合う所だけ金色 ---- */
  const COLS = [[0, 1, 2], [3, 4], [5, 6], [7]];
  const match = (o, day) => ({ 1: day >= S.RECORD[0] && day <= S.RECORD[1], 3: o.ox, 4: o.guest.seen, 5: o.guest.seen, 6: o.guest.seen, 7: o.guest.seen });
  function record(x, G, o, day) {
    const { ch, step } = G, z = ch / 106, on = match(o, day), y = 8, H = G.h - 16;
    x.fillStyle = KAMI; x.fillRect(G.sw, 0, G.w - G.sw, G.h);
    x.fillStyle = '#141d42'; x.fillRect(G.px, y, G.pw, H); x.strokeStyle = 'rgba(239,184,28,.55)'; x.lineWidth = 1; x.strokeRect(G.px + 4.5, y + 4.5, G.pw - 9, H - 9);
    const x0 = G.px + G.pw - G.pad - ch, y0 = y + (H - ch * 10) / 2;
    const draw = (i, px, py, zz) => { x.save(); x.globalAlpha = on[i] === false ? .4 : 1; x.translate(px, py); x.scale(zz, zz); x.fillStyle = on[i] ? '#ffe08a' : '#f4ead3'; x.fill(new Path2D(KU[i].d)); x.restore(); };
    COLS.forEach((c, j) => { let v = y0; for (const i of c) { draw(i, x0 - step * j, v, z); v += KU[i].t.length * ch; } });
    draw(8, x0 - step * 3 + ch * .2, y0 + ch * 7.4, z * .72);
  }

  function draw(x, G, o, day) {
    night(x, G, o); ground(x, G, o);
    const P = (a) => { const v = o.at(a.ra, a.dec), p = place(G, v); p.alt = v.alt; return p; }, inside = (p) => p.x > -30 && p.x < G.sw + 30;
    for (const c of LINES) {                                            // 線: 空では淡い紙の色、地面の下では墨
      const v = c.p.map(P);
      for (const [a, b] of c.ln) {
        const p = v[a], r = v[b], up = p.alt > 0 && r.alt > 0, lim = Math.max(0, Math.min(1, (o.limit - 1.5) / 4));
        const line = (m, n, sky) => { x.strokeStyle = sky ? `rgba(244,234,211,${.5 * lim})` : 'rgba(43,39,35,.38)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(m.x, m.y); x.lineTo(n.x, n.y); x.stroke(); };
        if (up || (p.alt <= 0 && r.alt <= 0)) line(p, r, up); else { const t = (G.hy - p.y) / (r.y - p.y), m = { x: p.x + (r.x - p.x) * t, y: G.hy }; line(p, m, p.alt > 0); line(m, r, r.alt > 0); }
      }
      for (const p of v) if (p.alt <= 0) { x.fillStyle = 'rgba(43,39,35,.5)'; x.beginPath(); x.arc(p.x, p.y, 2, 0, 7); x.fill(); }
    }
    for (const s of STARS) { const p = P(s); if (p.alt > 0 && p.y > 4 && inside(p)) dot(x, G, p, s.mag, p.alt, o.limit, tone(s.bv)); }
    const sz = G.small ? 13 : 15, dark = 'rgba(18,26,58,.8)', skyInk = o.sun.alt > -7 ? INK : KAMI, back = o.sun.alt > -7 ? 'rgba(244,234,211,.75)' : dark;
    for (const [n, t] of [['mercury', '水星'], ['venus', '金星'], ['mars', '火星'], ['jupiter', '木星'], ['saturn', '土星']]) {
      const b = o.planets[n], p = place(G, b); if (b.alt > 0 && inside(p) && p.y > 20 && S.seen(b.mag, b.alt, o.sun.alt)) { dot(x, G, p, b.mag, b.alt, o.limit, '#ffeec2'); say(x, t, p.x + 9, p.y + 5, sz, 'left', skyInk, back); }
    }
    const m = place(G, o.moon), mr = G.small ? 11 : 15;
    if (o.moon.alt > -1 && inside(m)) {
      x.save(); x.beginPath(); x.rect(0, 0, G.w, G.hy); x.clip(); x.translate(m.x, m.y); x.fillStyle = 'rgba(150,160,196,.45)'; x.beginPath(); x.arc(0, 0, mr, 0, 7); x.fill();
      x.rotate(muki(o.moon, o.sun) * RAD); x.fillStyle = '#fffbe9'; x.fill(phase(mr, o.moon.illum)); x.restore(); if (m.y < G.hy - mr) say(x, '月', m.x + mr + 6, m.y + 5, sz, 'left', skyInk, back);
    }
    const s = place(G, o.sun), sr = G.small ? 13 : 18; x.fillStyle = '#d9482b'; x.beginPath(); x.arc(s.x, s.y, sr, 0, 7); x.fill();
    const g = place(G, o.guest); guest(x, G, o, g);
    // 名札
    const label = (a, t, dx, dy, al) => { const p = P(a); if (inside(p)) say(x, t, p.x + dx, p.y + dy, sz, al, p.alt > 0 ? skyInk : INK, p.alt > 0 ? back : 'rgba(205,187,147,.85)'); };
    const side = g.x < s.x, low = o.guest.alt <= 0, plate = 'rgba(205,187,147,.9)';   // 太陽と並ぶ時は、名札を左右に分ける
    if (low) say(x, '超新星', g.x + (side ? -14 : 14), g.y + 5, sz + 1, side ? 'right' : 'left', INK, plate);
    else if (o.guest.seen) say(x, '超新星', g.x - (G.small ? 20 : 28), g.y - 8, sz + 3, 'right', o.sun.alt > -7 ? INK : '#ffe08a', back);
    if (s.y < G.h - 6) say(x, '太陽', s.x + (low && !side ? -sr - 8 : sr + 8), s.y + 5, sz, low && !side ? 'right' : 'left', INK, plate);
    for (const [a, t] of [[TAU, 'おうし座'], [ORI, 'オリオン座']]) { const p = P(a); if ((o.limit > 2.5 || p.alt <= 0) && (p.alt > 2 || p.alt < -5) && p.y < G.h - 6 && p.x < G.sw) label(a, t, Math.min(0, G.sw - (G.small ? 34 : 44) - p.x), 0, 'center'); }
    for (const [t, az] of [['北東', 45], ['東', 90], ['南東', 135]]) { const p = place(G, { alt: 0, az }); if (p.x > 14 && p.x < G.sw - 14) say(x, t, p.x, G.hy + (G.small ? 14 : 19), G.small ? 13 : 16, 'center', KAMI, '#121a3a'); }
    record(x, G, o, day);
  }

  let G = null, ctx = null;
  function build() {
    const w = scene.clientWidth, ht = scene.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    G = { w, h: ht }; cv.width = w * d; cv.height = ht * d; ctx = cv.getContext('2d'); ctx.scale(d, d); paint(); strips(); text(); goal();
  }
  function paint() {
    const o = S.sky(vk, vh), day = Math.round(vk), on = match(o, day); G = size(G.w, G.h, o.guest); draw(ctx, G, o, day); cursor();
    for (const e of $('yaku').querySelectorAll('[data-i]')) e.classList.toggle('on', on[e.dataset.i]);
  }

  /* ---- 日付の帯と時刻の帯 ---- */
  let cw = 1, tw = 1; const dx = (v) => (v + .5) * cw, tx = (v) => (v - S.H0) / (S.H1 - S.H0) * tw;
  function strips() {
    const c = $('cells'), w = c.clientWidth, y0 = 58; cw = w / N; c.textContent = ''; c.setAttribute('viewBox', `0 0 ${w} 88`);
    for (const o of DAYS) {
      const X = dx(o.i), kn = answer || done.has(o.i), v = OXSEEN[o.i], H = kn && v ? 16 + S.sky(o.i, S.OX).guest.alt * .6 : 14, g = Math.max(1.5, cw * .7);
      el('rect', { x: (X - g / 2).toFixed(2), y: y0 - H, width: g.toFixed(2), height: H, fill: kn ? (v ? KI : '#3b4a7c') : '#c9ba97' }, c);
      if (o.lunar.d === 1 || o.i === 0) { if (o.i) el('rect', { x: X - cw / 2, y: 4, width: 1, height: y0 - 4, fill: '#cdbf9f' }, c); el('text', { x: X - cw / 2 + (o.i ? 5 : 0), y: 12 }, c, '旧暦' + o.lunar.m + '月'); }
    }
    el('rect', { x: 0, y: y0, width: w, height: 1.5, fill: INK }, c);
    const b = dx(S.RECORD[1]) + cw / 2; el('path', { d: `M1 ${y0 + 5}V${y0 + 11}H${b}V${y0 + 5}`, fill: 'none', stroke: INK, 'stroke-width': 1.5 }, c); el('text', { class: 'mk', x: 0, y: y0 + 27 }, c, '明月記の「四月中旬」');
    const sx = dx(S.SONG); el('path', { d: `M${sx} ${y0 + 3}l5 8h-10z`, fill: INK }, c); el('text', { class: 'mk', x: sx, y: y0 + 27, 'text-anchor': 'middle' }, c, '宋の記録の日');
    const cur = el('g', { id: 'dcur' }, c); el('rect', { x: -2, y: 24, width: 4, height: y0 - 22, fill: INK }, cur); el('circle', { cx: 0, cy: 27, r: 11, fill: INK }, cur); el('path', { d: 'M-3.5 22.5l-4 4.5l4 4.5M3.5 22.5l4 4.5l-4 4.5', fill: 'none', stroke: KAMI, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, cur);
    const t = $('hours'), W = t.clientWidth; if (!W) { cursor(); return; } tw = W; t.textContent = ''; t.setAttribute('viewBox', `0 0 ${W} 62`);
    for (let i = 0; i < 48; i++) { const e = Math.max(0, Math.min(1, (S.sky(k, S.H0 + (i + .5) / 12).sun.alt + 18) / 17)); el('rect', { x: i * W / 48, y: 12, width: W / 48 + .6, height: 22, fill: mix([28, 42, 88], [240, 196, 140], e) }, t); }
    el('path', { d: `M1 38V44H${tx(S.OX)}V38`, fill: 'none', stroke: INK, 'stroke-width': 1.5 }, t); el('text', { class: 'mk', x: 0, y: 59 }, t, '丑の時（午前1〜3時）');
    for (const v of [3, 4, 5]) el('text', { x: tx(v), y: 59, 'text-anchor': v === 5 ? 'end' : 'middle' }, t, v + '時');
    const tc = el('g', { id: 'tcur' }, t); el('rect', { x: -2, y: 10, width: 4, height: 26, fill: INK }, tc); el('circle', { cx: 0, cy: 11, r: 11, fill: INK }, tc); el('path', { d: 'M-3.5 6.5l-4 4.5l4 4.5M3.5 6.5l4 4.5l-4 4.5', fill: 'none', stroke: KAMI, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, tc); cursor();
  }
  function cursor() { if ($('dcur')) $('dcur').setAttribute('transform', `translate(${dx(vk).toFixed(1)} 0)`); if ($('tcur')) $('tcur').setAttribute('transform', `translate(${tx(vh).toFixed(1)} 0)`); }

  const clock = (s) => '午前' + S.hm(s.h) + (s.ox ? '（丑の時）' : ''), deg = (a) => (Math.round(a) < 0 ? '地平線の下' : '') + Math.abs(Math.round(a)) + '°';
  /* ---- 2 つの記録の日付。明月記は 10 日の幅、宋の記録は 1 日 ---- */
  const inRec = (i) => i >= S.RECORD[0] && i <= S.RECORD[1];
  { const R = DAYS.filter((o) => inRec(o.i)), G3 = R.map((o) => S.sky(o.i, S.OX).gap), D = R.map((o) => -S.dawn(o.i).alt), span = (a) => Math.round(Math.min(...a)) + '〜' + Math.round(Math.max(...a)) + '°', o = DAYS[S.SONG];
    for (const [id, ...t] of [['rec', '明月記の「四月中旬」', `旧暦${R[0].lunar.m}月${R[0].lunar.d}〜${R[R.length - 1].lunar.d}日`, '太陽との離れ ' + span(G3), '日の出の時 地平線の下' + span(D)],
      ['song', '宋の記録『宋史』', long(o), '太陽との離れ ' + deg(S.sky(S.SONG, S.OX).gap), '日の出の時 高さ' + deg(S.dawn(S.SONG).alt)]]) t.forEach((v, j) => { const e = document.createElement(j ? 'span' : 'b'); e.textContent = v; $(id).append(e); if (j) $(id).insertBefore(document.createTextNode(' '), e); }); }
  function text() {
    const o = DAYS[k], s = S.sky(k, h), t = S.guestText(s);
    $('date').textContent = long(o); $('west').textContent = west(o); $('clock').textContent = `${clock(s)}　太陽との離れ${deg(s.gap)}`;
    $('rec').setAttribute('aria-pressed', String(inRec(k))); $('song').setAttribute('aria-pressed', String(k === S.SONG)); $('guest').textContent = t;
    cv.setAttribute('aria-label', `${long(o)}（${west(o)}）、${clock(s)}の京都の東の空。${t}。`);
    dr.value = k; dr.setAttribute('aria-valuetext', `${long(o)}、${t}`); tr.value = Math.round(h * 60); tr.setAttribute('aria-valuetext', `午前${S.hm(h)}、${t}`);
    $('prev').disabled = k <= 0; $('next').disabled = k >= N - 1; SoraLink.set('meigetsuki', query(), S, k, h);
  }
  const query = () => '?d=' + DAYS[k].iso + '&t=0' + Math.floor(h) + String(Math.round(h * 60) % 60).padStart(2, '0');
  function go(i, hh, jump) {
    i = Math.max(0, Math.min(N - 1, i)); const moved = i !== k; k = i; h = hh; $('msg').textContent = ''; $('card').hidden = true; text(); if (moved) strips();
    try { history.replaceState(null, '', location.pathname + query()); } catch (e) { /* 枠の中で開いた時 */ }
    cancelAnimationFrame(raf);
    if (still.matches || !jump) { vk = k; vh = h; paint(); if (jump) rest(); } else {
      const a = vk, b = vh, t0 = performance.now(), T = Math.min(1100, 260 + Math.abs(k - a) * 30 + Math.abs(h - b) * 120);
      (function f(now) { const u = Math.min(1, Math.max(0, (now - t0) / T)), e = u * u * (3 - 2 * u); vk = u >= 1 ? k : a + (k - a) * e; vh = u >= 1 ? h : b + (h - b) * e; paint(); if (u >= 1) rest(); else raf = requestAnimationFrame(f); })(t0);
    }
    if (window.yzUsed) window.yzUsed();
  }
  /* 帯を動かしている間は、つまみの読み上げだけにする（下の文と二重に読まない） */
  for (const r of [dr, tr]) { r.addEventListener('focus', () => $('live').setAttribute('aria-live', 'off')); r.addEventListener('blur', () => $('live').setAttribute('aria-live', 'polite')); }
  dr.addEventListener('input', () => go(+dr.value, h, false)); dr.addEventListener('change', rest);   // 指を離した日だけを数える
  tr.addEventListener('input', () => go(k, +tr.value / 60, false)); tr.addEventListener('change', rest);
  $('prev').addEventListener('click', () => go(k - 1, h, true)); $('next').addEventListener('click', () => go(k + 1, h, true));
  for (const [id, i] of [['rec', S.MID], ['song', S.SONG]]) $(id).addEventListener('click', () => { marks.add(id); save(); go(i, S.OX, true); });
  $('jikoku').open = h !== S.OX; $('jikoku').addEventListener('toggle', strips);
  $('answer').addEventListener('click', () => {
    answer = !answer; $('answer').textContent = answer ? '最初の日を隠す' : '最初の日を表示'; strips(); goal();
  });

  /* ---- シェアの画像（1200×630）。画面と同じ絵を、この端末の canvas で描く ---- */
  function picture() {
    const c = document.createElement('canvas'), W = 1200, H = 630, SH = 530, x = c.getContext('2d'), o = DAYS[k], s = S.sky(k, h); c.width = W; c.height = H;
    draw(x, size(W, SH, s.guest), s, k); x.fillStyle = KAMI; x.fillRect(0, SH, W, H - SH);
    say(x, long(o), 40, SH + 48, 38, 'left', INK); say(x, `${west(o)}　${clock(s)}　${S.guestText(s)}`, 40, SH + 82, 22, 'left', INK);
    say(x, '1054年の超新星はいつ見えたか（明月記と宋の記録）', W - 40, SH + 46, 24, 'right', INK); say(x, 'ほしぞらさんぽ', W - 40, SH + 80, 20, 'right', INK, null, 400); return c;
  }
  const link = () => location.origin + location.pathname + query();
  const words = () => `${long(DAYS[k])}（${west(DAYS[k])}）、${clock(S.sky(k, h))}の京都。${S.guestText(S.sky(k, h))}。1054年の超新星はいつ見えたか（明月記と宋の記録）`;
  $('share').addEventListener('click', async () => {
    const c = picture(), name = `meigetsuki-${DAYS[k].iso}.jpg`;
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

  let last = 0; new ResizeObserver(() => { const w = scene.clientWidth * 10000 + scene.clientHeight; if (w !== last && scene.clientWidth > 200) { last = w; build(); } }).observe(scene);
})();
