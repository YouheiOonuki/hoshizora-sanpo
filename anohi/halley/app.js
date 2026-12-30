'use strict';
/* 画面。計算は sora.js。年・日付・時刻は URL の ?d= と ?t=。端末には何も保存しない
   絵は、地平線の上の 1 点から見た平射図法（形がゆがまず、地平線がまっすぐになる） */
(function () {
  const S = window.AnohiHalley, muki = window.AnohiMuki, RAD = S.RAD, $ = (id) => document.getElementById(id);
  const scene = $('scene'), cv = $('paint'), dr = $('day'), tr = $('time'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const SUMI = '#2b2723', KAMI = '#f4ead3', KI = '#efb81c', NS = 'http://www.w3.org/2000/svg', FONT = getComputedStyle(document.body).fontFamily;
  const el = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`;

  const q = new URLSearchParams(location.search), from = S.parse(q.get('d'), q.get('t')) || S.KIJI[0];
  let N = S.NEN[from.nen], i = from.i, t = from.t, o = S.sky(N, i, t), az0 = null, raf = 0;
  const kiji = () => S.KIJI.find((r) => r.nen === N.id && r.i === i && r.t === t);

  /* ---- 星。J2000 → その年 ---- */
  const LINE = CONS.map((c) => ({ jp: c.jp, ln: c.ln, p: c.ss.map((s) => [s[0] * 15 * RAD, s[1] * RAD]) }));
  let STAR = null, made = '';
  function stars() {
    if (made === N.id) return; made = N.id; STAR = [];
    for (let k = 0; k < CATALOG.length; k += 4) if (CATALOG[k + 2] < 480) { const [ra, dec] = o.prec(CATALOG[k] / 1000 * 15 * RAD, CATALOG[k + 1] / 100 * RAD); if (dec > -.97) STAR.push({ ra, dec, mag: CATALOG[k + 2] / 100, bv: CATALOG[k + 3] / 100 }); }
    for (const c of LINE) c.now = c.p.map(([a, d]) => o.prec(a, d));
  }

  /* ---- 絵 ---- */
  let G = null, ctx = null;
  function face(o) { if (o.comet.alt < 0) return N.face; const h = S.hem(o); return h == null ? o.comet.az : o.comet.az + S.turn(h - o.comet.az) / 2; }
  function place(p) {
    const d = S.turn(p.az - az0) * RAD, a = p.air * RAD, c = 1 + Math.cos(a) * Math.cos(d); if (c < .45) return null;
    return { x: G.w / 2 + 2 * Math.cos(a) * Math.sin(d) / c * G.s, y: G.hy - 2 * Math.sin(a) / c * G.s, alt: p.alt };
  }
  const inside = (p, m = 0) => p && p.x > m && p.x < G.w - m && p.y > m * .6;
  function say(x, s, px, py, sz, al, col, back, w = 700) { x.font = `${w} ${sz}px ${FONT}`; x.textAlign = al; if (back) { x.strokeStyle = back; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeText(s, px, py); } x.fillStyle = col; x.fillText(s, px, py); }
  const tone = (bv) => (bv > 1.2 ? '#ffd3a6' : bv > .6 ? '#ffeccb' : bv < 0 ? '#dfe8ff' : '#fffdf2');
  function moonPath(r, f) { const v = r * (1 - 2 * f); return new Path2D(`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(v).toFixed(2)} ${r} 0 0 ${v > 0 ? 0 : 1} 0 ${-r}Z`); }
  function draw(x) {
    const { w, h, hy, small } = G, day = ease((o.sun.alt + 14) / 18), dusk = ease((o.sun.alt + 16) / 14) * (1 - ease((o.sun.alt - 2) / 12)), sun = place({ ...o.sun, air: clamp(o.sun.air, -8, 90) });
    const g = x.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, mix([13, 20, 48], [96, 134, 176], day)); g.addColorStop(.62, mix([24, 36, 76], [150, 178, 200], day)); g.addColorStop(1, mix([46, 58, 100], [214, 214, 204], day));
    x.fillStyle = g; x.fillRect(0, 0, w, hy);
    if (dusk > .01 && sun) { const r = w * .7, a = x.createRadialGradient(sun.x, hy, 0, sun.x, hy, r); a.addColorStop(0, `rgba(240,166,104,${.8 * dusk})`); a.addColorStop(1, 'rgba(240,166,104,0)'); x.fillStyle = a; x.fillRect(0, 0, w, hy); }
    const lim = 4.8 - 7.6 * ease((o.sun.alt + 13) / 17), vis = clamp((lim - .5) / 3, 0, 1), sz = small ? 13 : 15, back = 'rgba(16,24,54,.75)', put = [];
    const free = (px, py, n) => { const W = n * sz, b = [px - W / 2 - 4, py - sz, px + W / 2 + 4, py + 5]; if (b[0] < 2 || b[2] > w - 2 || put.some((c) => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1])) return false; put.push(b); return true; };
    const at = (v) => { const a = o.at(v[0], v[1]); return a.alt > 0 ? place(a) : null; };
    x.save(); x.beginPath(); x.rect(0, 0, w, hy); x.clip();
    // 星座の線と星
    const names = [];
    if (vis > 0) {
      x.strokeStyle = `rgba(200,212,240,${.28 * vis * vis})`; x.lineWidth = 1;
      for (const c of LINE) { const v = c.now.map(at); for (const [a, b] of c.ln) if (v[a] && v[b] && Math.abs(v[a].x - v[b].x) < w) { x.beginPath(); x.moveTo(v[a].x, v[a].y); x.lineTo(v[b].x, v[b].y); x.stroke(); } if (v.every((p) => inside(p, 12))) names.push([c.jp, v.reduce((a, p) => a + p.x, 0) / v.length, v.reduce((a, p) => a + p.y, 0) / v.length]); }
      for (const s of STAR) { const p = at([s.ra, s.dec]); if (!inside(p)) continue; const a = clamp((lim - s.mag) / 1.4, 0, 1); if (!a) continue; x.globalAlpha = a; x.fillStyle = tone(s.bv); x.beginPath(); x.arc(p.x, p.y, Math.max(.6, (4.1 - .66 * s.mag) * (small ? .62 : .8)), 0, 7); x.fill(); }
      x.globalAlpha = 1;
    }
    // 尾の向き: 太陽の反対へ、地平線までの点線。遠くほど薄い
    const c = place(o.comet), up = o.comet.alt > 0, m = o.moon.alt > 0 ? place(o.moon) : null;
    if (up && c) {
      put.push([c.x - 48, c.y - 34, c.x + 48, c.y + 34]);
      let mark = null, last = null; const hem = S.hem(o) != null, end = hem ? 119 : 60;
      for (let k = 2; k <= end; k += 1.5) {
        const a = o.tail(k), p = a.alt > 0 ? place(a) : null; if (!p) break;
        x.globalAlpha = Math.max(.55, 1 - k / 150); x.fillStyle = KI; x.beginPath(); x.arc(p.x, p.y, small ? 1.6 : 2.2, 0, 7); x.fill();
        if (k > 16 && !mark && inside(p, 40)) mark = p; last = p;
      }
      x.globalAlpha = 1;
      if (mark && last) { const s = last.x < c.x ? 1 : -1, W = sz * 4, my = mark.y + (last.y > c.y ? 18 : -8); put.push(s > 0 ? [mark.x, my - sz - 2, mark.x + W + 16, my + 6] : [mark.x - W - 16, my - sz - 2, mark.x, my + 6]); say(x, '尾の向き', mark.x + s * 10, my, sz, s > 0 ? 'left' : 'right', '#ffe08a', back); }
      if (m && o.gap < 45) { x.strokeStyle = 'rgba(255,251,233,.7)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(m.x, m.y); x.stroke(); say(x, Math.round(o.gap) + '°', (c.x + m.x) / 2 + 10, (c.y + m.y) / 2 + 14, sz + 1, 'left', '#fffbe9', back); put.push([(c.x + m.x) / 2, (c.y + m.y) / 2 - 8, (c.x + m.x) / 2 + 48, (c.y + m.y) / 2 + 20]); }
    }
    // 月と太陽。実際より大きく描く
    if (inside(m, -20)) {
      const r = small ? 11 : 15; x.save(); x.translate(m.x, m.y); x.fillStyle = 'rgba(140,152,192,.5)'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.rotate(muki(o.moon, o.sun) * RAD); x.fillStyle = '#fffbe9'; x.fill(moonPath(r, o.moon.illum)); x.restore();
      say(x, '月', m.x + r + 6, m.y + 5, sz, 'left', '#fffbe9', back); put.push([m.x - r, m.y - r, m.x + r + 24, m.y + r]);
    }
    if (o.sun.alt > -1 && sun) { x.fillStyle = '#d9482b'; x.beginPath(); x.arc(sun.x, sun.y, small ? 12 : 16, 0, 7); x.fill(); say(x, '太陽', sun.x + 20, sun.y + 5, sz, 'left', '#fffbe9', back); }
    if (vis > .4) for (const [n, l] of [['venus', '金星'], ['mars', '火星'], ['jupiter', '木星'], ['saturn', '土星']]) {
      const b = planet(n, o.tt, o.prec), p = at([b.ra, b.dec]); if (!inside(p, 14)) continue;
      x.fillStyle = '#ffeec2'; x.beginPath(); x.arc(p.x, p.y, small ? 2.8 : 3.6, 0, 7); x.fill(); if (free(p.x + 24, p.y + 5, 2)) say(x, l, p.x + 8, p.y + 5, sz, 'left', '#ffeec2', back);
    }
    // 彗星。明るさと大きさは表さない印
    if (up && c) {
      const r = small ? 6 : 7.5, a = x.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 4); a.addColorStop(0, 'rgba(255,220,130,.75)'); a.addColorStop(1, 'rgba(255,220,130,0)'); x.fillStyle = a; x.fillRect(c.x - r * 4, c.y - r * 4, r * 8, r * 8);
      x.fillStyle = '#fff6d2'; x.strokeStyle = KI; x.lineWidth = 2; x.beginPath(); x.arc(c.x, c.y, r, 0, 7); x.fill(); x.stroke();
      say(x, 'ハレー彗星', clamp(c.x, sz * 3, w - sz * 3), o.tail(5).alt > o.comet.alt && c.y + r + sz + 14 < hy ? c.y + r + sz + 9 : c.y - r - 9, sz + 2, 'center', '#ffe08a', back);
    }
    if (vis > .5) { const near = c || { x: w / 2, y: hy / 2 }; names.sort((a, b) => Math.hypot(a[1] - near.x, a[2] - near.y) - Math.hypot(b[1] - near.x, b[2] - near.y)); let n = 0; for (const [s, a, b] of names) if (n < (small ? 3 : 7) && b < hy - 12 && b > 18 && free(a, b, s.length)) { say(x, s, a, b, sz - 1, 'center', 'rgba(206,216,240,.85)', back, 400); n++; } }
    x.restore();
    // 地面。山なみは地平線の下に描き、高さの読みを変えない
    x.fillStyle = mix([30, 34, 40], [92, 100, 84], day); x.fillRect(0, hy, w, h - hy); x.fillStyle = mix([18, 22, 32], [62, 74, 66], day); x.beginPath(); x.moveTo(0, hy); x.lineTo(w, hy); for (let k = w; k >= -6; k -= 6) x.lineTo(k, hy + 9 + 4 * Math.sin(k / 53) + 3 * Math.sin(k / 19 + 2)); x.closePath(); x.fill();
    const here = up ? S.houi(o.comet.az) : '';
    for (let k = 0; k < 8; k++) { const l = S.houi(k * 45), p = place({ alt: 0, air: 0, az: k * 45 }); if (!p || p.x < 20 || p.x > w - 20) continue; x.fillStyle = l === here ? KI : 'rgba(244,234,211,.8)'; x.fillRect(p.x - 1, hy, 2, 9); if (l === here) { x.beginPath(); x.roundRect(p.x - sz * 1.5, hy + 13, sz * 3, sz + 9, 4); x.fill(); } say(x, l, p.x, hy + 14 + sz + 1, sz + 1, 'center', l === here ? SUMI : KAMI); }
  }
  function build() {
    const w = scene.clientWidth, h = scene.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w) return; const small = w < 640, hy = h - 40;
    G = { w, h, hy, small, s: Math.min(small ? w / 1.96 : 9e9, (hy - 14) / 1.74) }; cv.width = w * d; cv.height = h * d; ctx = cv.getContext('2d'); ctx.scale(d, d); if (az0 == null) az0 = face(o); paint(); strips();
  }
  const paint = () => { stars(); ctx.clearRect(0, 0, G.w, G.h); draw(ctx); };

  /* ---- 日付と時刻のつまみ。日付の図は、10 日ぶん（1222 年は 30 日ぶん。日付の字は 7 日おき）の 0 時〜24 時を縦に並べ、暗い空に彗星が出ている間を金色にする ---- */
  const HT = 104, Y0 = 6; let cells = '', GRID = {};
  const sky0 = (e) => mix([32, 44, 84], [178, 196, 206], ease((e + 14) / 16));
  function grid() { return GRID[N.id] ||= Array.from({ length: N.n }, (_, d) => Array.from({ length: 48 }, (_, k) => { const v = S.sky(N, d, k * 30 + 15); return { sun: v.sun.alt, on: v.comet.alt > 0 && v.dark }; })); }
  function strips() {
    const c = $('g-day'), w = c.clientWidth, cw = w / N.n, y = (m) => Y0 + m / 1440 * HT; if (!w) return;
    if (cells !== N.id + w) {
      cells = N.id + w; c.textContent = ''; c.setAttribute('viewBox', `0 0 ${w} 134`);
      grid().forEach((col, d) => { col.forEach((v, k) => el('rect', { x: (d * cw + 1).toFixed(2), y: y(k * 30).toFixed(2), width: (cw - 2).toFixed(2), height: (HT / 48 + .5).toFixed(2), fill: v.on ? KI : sky0(v.sun) }, c)); const D = S.date(N, d); if (cw > 24 || d % 7 === 1) el('text', { x: ((d + .5) * cw).toFixed(1), y: 128, 'text-anchor': 'middle', 'data-d': d }, c, `${d && cw > 24 && D.d > 1 ? '' : D.m + '/'}${D.d}`); });
      el('rect', { id: 'cur', y: Y0 - 3, width: cw + 2, height: HT + 6, fill: 'none', stroke: SUMI, 'stroke-width': 3, rx: 3 }, c); el('circle', { id: 'pin', r: 5.5, fill: KAMI, stroke: SUMI, 'stroke-width': 3 }, c);
    }
    $('cur').setAttribute('x', i * cw - 1); $('pin').setAttribute('cx', (i + .5) * cw); $('pin').setAttribute('cy', y(t)); for (const e of c.querySelectorAll('text')) e.classList.toggle('on', +e.dataset.d === i);
    const g = $('g-time'), W = g.clientWidth; g.textContent = ''; g.setAttribute('viewBox', `0 0 ${W} 62`);
    grid()[i].forEach((v, k) => el('rect', { x: k * W / 48, y: 14, width: W / 48 + .6, height: 20, fill: v.on ? KI : sky0(v.sun) }, g));
    for (let k = 0; k <= 24; k += 6) el('text', { x: k / 24 * W, y: 56, 'text-anchor': k === 0 ? 'start' : k === 24 ? 'end' : 'middle' }, g, k + '時');
    const X = t / 1440 * W; el('rect', { x: X - 2, y: 12, width: 4, height: 24, fill: SUMI }, g); el('circle', { cx: X, cy: 12, r: 11, fill: SUMI }, g); el('path', { d: `M${X - 3.5} 7.5l-4 4.5l4 4.5M${X + 3.5} 7.5l4 4.5l-4 4.5`, fill: 'none', stroke: KAMI, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  }

  /* ---- 字 ---- */
  const query = () => `?d=${S.date(N, i).iso}&t=${S.hm(t).replace(':', '').padStart(4, '0')}`, R = Math.round;
  function state() {
    const c = o.comet, m = o.moon, up = c.alt > 0;
    return { c: up ? `${S.houi(c.az)}（方位${R(c.az)}°）、高さ${R(c.air)}°` : '地平線の下', sky: up && !o.dark ? (o.sun.alt > 0 ? '昼の空' : '薄明の空') : '', m: m.alt > 0 ? `高さ${R(m.air)}°、明るい部分${R(m.illum * 100)}%${up ? `、彗星から${R(o.gap)}°` : ''}` : '地平線の下', km: `${(R(c.km / 1e5) * 10).toLocaleString('ja-JP')}万km` };
  }
  function text() {
    const d = S.date(N, i), s = state(), k = kiji();
    $('old').textContent = d.old; $('west').textContent = d.west; $('clock').textContent = `${S.clock(t)}　${N.place}`;
    $('comet').textContent = s.c + (s.sky ? `（${s.sky}）` : ''); $('moon').textContent = s.m; $('km').textContent = s.km;
    $('yaku').textContent = k ? `「${k.ji}」　${k.yaku}` : ''; $('yaku').hidden = !k;
    for (const b of document.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', String(!!k && b.dataset.k === k.id));
    const say = `${d.old}（${d.west}）${S.clock(t)}の${N.place}の空。彗星は${s.c}${s.sky ? '、' + s.sky : ''}。月は${s.m}。`; cv.setAttribute('aria-label', say);
    dr.max = N.n - 1; dr.value = i; dr.setAttribute('aria-valuetext', `${d.west}、彗星は${s.c}`); tr.value = t; tr.setAttribute('aria-valuetext', `${S.clock(t)}、彗星は${s.c}`);
    SoraLink.set('halley', query(), S, N, i, t); return say;
  }
  function turnTo(jump) {
    cancelAnimationFrame(raf); const to = face(o), a = az0, d = S.turn(to - a), T0 = performance.now(); if (jump || still.matches || Math.abs(d) < .2) { az0 = to; paint(); return; }
    const step = (now) => { const u = clamp((now - T0) / 260, 0, 1); az0 = a + d * ease(u); paint(); if (u < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
  }
  function go(n, d, m, jump) {
    N = S.NEN[n]; i = clamp(d, 0, N.n - 1); t = clamp(m, 0, 1439); o = S.sky(N, i, t); $('msg').textContent = ''; text(); strips(); turnTo(jump);
    clearTimeout(go.w); go.w = setTimeout(() => history.replaceState(null, '', query()), 200); window.yzUsed?.();
  }
  dr.addEventListener('input', () => go(N.id, +dr.value, t)); tr.addEventListener('input', () => go(N.id, i, +tr.value));
  for (const b of document.querySelectorAll('[data-k]')) b.addEventListener('click', () => { const k = S.KIJI.find((r) => r.id === b.dataset.k); go(k.nen, k.i, k.t, k.nen !== N.id); if (scene.getBoundingClientRect().top < 0) scene.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); });
  $('copy').addEventListener('click', async () => {
    const link = location.origin + location.pathname + query();
    try { await navigator.clipboard.writeText(`${text()}\n${link}`); $('msg').textContent = 'リンクをコピーしました'; } catch (e) { $('msg').textContent = 'コピーできませんでした。リンク: ' + link; }
  });
  text(); build(); new ResizeObserver(build).observe(scene); document.fonts?.ready.then(build);
})();
