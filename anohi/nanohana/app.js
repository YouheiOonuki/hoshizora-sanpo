'use strict';
/* 画面。計算は sora.js、句の字は ku.js。保存は、見つけた日の一覧だけ（localStorage）。日付は URL の ?d= */
(function () {
  const S = window.AnohiSora, muki = window.AnohiMuki, DAYS = S.days(), N = S.SPAN, NS = 'http://www.w3.org/2000/svg', RAD = Math.PI / 180;
  const $ = (id) => document.getElementById(id);
  const scene = $('scene'), sky = $('sky'), cells = $('cells'), range = $('day');
  const el = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const at = (k) => DAYS[k + N];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  let k = S.parse(new URLSearchParams(location.search).get('d')); if (k == null) k = 0;
  let shown = k, raf = 0, G = null, P = null, answer = false, fresh = null;

  /* ---- 見つけた日。合う日で止まった時に残る ---- */
  const KEY = 'hoshizora-sanpo_anohi-nanohana', HITS = DAYS.filter((o) => o.match).map((o) => o.iso);
  const found = new Set();
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) v.forEach((s) => { if (HITS.includes(s)) found.add(s); }); } catch (e) { /* 保存を読めない時は 0 日から */ }
  const lit = (o) => o.match && (answer || found.has(o.iso));
  function rest() {
    const o = at(k); if (!o.match || found.has(o.iso)) return;
    found.add(o.iso); fresh = o.iso;
    try { localStorage.setItem(KEY, JSON.stringify([...found].sort())); } catch (e) { /* 保存できない時は、開いている間だけ */ }
    strip(); draw(shown); count(); fresh = null;
  }
  /** 見つけた日を「4月24・25日、5月23日」の形に */
  function count() {
    const M = new Map(); for (const s of [...found].sort()) { const m = +s.slice(5, 7); M.set(m, [...(M.get(m) || []), +s.slice(8)]); }
    $('count').textContent = [...M].map(([m, d]) => `${m}月${d.join('・')}日`).join('、') || '？';
  }

  /* ---- 絵の寸法。南を向いて、左が東、右が西。空の半球を正面から見た形（真横に平らにつぶす） ---- */
  function size(w, h) {
    const small = w < 640;
    const r = small ? 17 : 27, hy = Math.round(h * .66);
    return { w, h, small, r, hy, cx: w / 2, rx: Math.min(w / 2 - r - 6, 620), up: hy - r - 10, dn: h - hy - r - 10 };
  }
  const place = (alt, az) => { const s = Math.sin(alt * RAD); return { x: G.cx - Math.sin(az * RAD) * Math.cos(alt * RAD) * G.rx, y: G.hy - s * (s > 0 ? G.up : G.dn) }; };

  /* ---- 紙に描く ---- */
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  function canvas(c, d) { c.width = G.w * d; c.height = G.h * d; const x = c.getContext('2d'); x.scale(d, d); return x; }
  function wash(x, cx, cy, rx, ry, col, a) {
    x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.55, `rgba(${col},${a * .5})`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
  }
  function ridge(x, y0, amp, col, seed, from, to) {
    const r = rnd(seed), ph = [r() * 6, r() * 6, r() * 6]; x.fillStyle = col; x.beginPath(); x.moveTo(from, G.hy + 1);
    for (let i = from; i <= to; i += 4) { const t = (i - from) / (to - from), e = Math.sin(Math.PI * t) ** .6; x.lineTo(i, y0 - e * amp * (.62 + .22 * Math.sin(t * 7 + ph[0]) + .12 * Math.sin(t * 17 + ph[1]) + .05 * Math.sin(t * 41 + ph[2]))); }
    x.lineTo(to, G.hy + 1); x.closePath(); x.fill();
  }
  function flowers(x, seed, dens, pal) {
    const r = rnd(seed), top = G.hy + 4, deep = (G.h - G.hy) * .36, n = Math.round(G.w * dens);
    const L = []; for (let i = 0; i < n; i++) { const t = r() ** 1.5; L.push([t, r(), r(), r()]); } L.sort((a, b) => a[0] - b[0]);
    for (const [t, a, b, c] of L) {
      const edge = 1 + .16 * Math.sin(a * 23) + .1 * Math.sin(a * 61), px = a * G.w, py = top + t * deep * edge, s = .8 + t * (G.small ? 2.4 : 3.6);
      x.fillStyle = pal[Math.floor(b * pal.length)]; x.globalAlpha = .55 + .45 * c;
      x.beginPath(); x.ellipse(px, py, s, s * .72, b * 3, 0, 7); x.fill();
      if (t > .3) { x.beginPath(); x.ellipse(px + s * 1.1, py + s * .5, s * .7, s * .55, 0, 0, 7); x.fill(); }
    }
    x.globalAlpha = 1;
  }
  function paint(back, front, d) {
    const x = canvas(back, d), { w, h, hy } = G, r = rnd(1774);
    x.fillStyle = '#f4ead3'; x.fillRect(0, 0, w, h);
    x.save(); x.beginPath(); x.rect(0, 0, w, hy); x.clip();
    wash(x, w * .04, hy * .72, w * .62, hy * 1.0, '120,112,166', .62);         // 東の藤
    wash(x, w * .10, hy * 1.0, w * .5, hy * .42, '196,150,172', .5);
    wash(x, w * .97, hy * .98, w * .66, hy * .95, '232,120,58', .62);          // 西の茜
    wash(x, w * .97, hy * 1.0, w * .3, hy * .5, '248,196,92', .8);
    for (let i = 0; i < 9; i++) wash(x, r() * w, hy * (.25 + r() * .6), w * (.12 + r() * .2), hy * (.02 + r() * .035), i % 2 ? '255,246,226' : '178,116,120', .28);
    ridge(x, hy, hy * .13, 'rgba(110,98,128,.42)', 3, -w * .06, w * .42);
    ridge(x, hy, hy * .075, 'rgba(128,96,104,.34)', 8, w * .3, w * .78);
    ridge(x, hy, hy * .11, 'rgba(120,72,60,.42)', 5, w * .66, w * 1.08);
    const top = x.createLinearGradient(0, 0, 0, hy * .34); top.addColorStop(0, 'rgba(244,234,211,1)'); top.addColorStop(1, 'rgba(244,234,211,0)'); x.fillStyle = top; x.fillRect(0, 0, w, hy * .34);
    x.restore();
    const deep = (h - hy) * .36;
    x.fillStyle = '#d9c9a4'; x.fillRect(0, hy, w, h - hy);
    x.fillStyle = '#cbb98f'; for (let i = 0; i < w / 7; i++) { x.globalAlpha = .25 * r(); x.fillRect(r() * w, hy + deep + r() * (h - hy - deep), 20 + r() * 70, 1.4); } x.globalAlpha = 1;
    x.fillStyle = '#8d9a4a'; x.beginPath(); x.moveTo(0, hy); x.lineTo(w, hy);
    for (let i = w; i > -6; i -= 6) x.lineTo(i, hy + deep * (1 + .13 * Math.sin(i / w * 23) + .08 * Math.sin(i / w * 61))); x.closePath(); x.fill();
    flowers(x, 11, 1.5, ['#b9ae45', '#d7b93a', '#7f8d43', '#c9b548']);
    x.fillStyle = 'rgba(43,39,35,.75)'; x.fillRect(0, hy - .75, w, 1.5);
    const y = canvas(front, d); flowers(y, 29, 3.6, ['#efb81c', '#f7cf3e', '#ffdf63', '#e3a50f']);
  }

  /* ---- 月の形（光っている側を日に向ける） ---- */
  function phase(r, f) { const t = r * (1 - 2 * f); return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(t).toFixed(2)} ${r} 0 0 ${t > 0 ? 0 : 1} 0 ${-r}Z`; }

  /* ---- 句の 4 列の置き場所 ---- */
  function kuAt() {
    const ch = Math.min((G.up - G.r * 2 - 34) / 4.3, G.small ? 36 : 58), sc = ch / 106, step = ch * 1.32, ktop = G.hy - ch * 4 - (G.small ? 16 : 22);
    return KU.map((c, i) => {
      const name = i === 3, z = name ? sc * .5 : sc;                      // 作者の名は半分の大きさで左下
      return { d: c.d, z, x: G.cx + step * (1 - i) + (name ? step * .22 : 0) - 50 * z, y: ktop + (name ? ch * 4 - 212 * z : 0) };
    });
  }

  /* 点を通るなめらかな線（Catmull-Rom） */
  function curve(p) {
    let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
    for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; d += `C${[b.x + (c.x - a.x) / 6, b.y + (c.y - a.y) / 6, c.x - (e.x - b.x) / 6, c.y - (e.y - b.y) / 6, c.x, c.y].map((n) => n.toFixed(1)).join(' ')}`; }
    return d;
  }
  function build() {
    G = size(scene.clientWidth, scene.clientHeight); paint($('paint'), $('bloom'), Math.min(2, devicePixelRatio || 1)); sky.setAttribute('viewBox', `0 0 ${G.w} ${G.h}`);
    while (sky.childNodes.length > 1) sky.removeChild(sky.lastChild);
    P = DAYS.map((o) => place(o.moon.alt, o.moon.az));
    el('g', { id: 'trail' }, sky);                                       // 前後 14 日の月の通り道（細い点線）と、見つけた日の点
    // 句: 右の列から
    const ku = el('g', { 'aria-hidden': 'true', fill: '#2b2723' }, sky);
    kuAt().forEach((c, i) => {
      el('path', { d: c.d, id: ['ku-nanohana', 'ku-moon', 'ku-sun', 'ku-name'][i], transform: `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) scale(${c.z.toFixed(4)})` }, ku);
    });
    // 方角
    const dy = G.hy + (G.small ? 22 : 28);
    [['東', 90], ['南', 180], ['西', 270]].forEach(([t, z]) => { const p = place(0, z); el('text', { class: 'dir', x: Math.max(16, Math.min(G.w - 16, p.x)), y: dy, 'text-anchor': 'middle', stroke: '#f4ead3', 'stroke-width': 4, 'paint-order': 'stroke' }, sky, t); });
    const clip = el('clipPath', { id: 'above' }, sky); el('rect', { x: 0, y: 0, width: G.w, height: G.hy }, clip);
    el('circle', { id: 'sun', r: G.r, fill: '#d9482b', 'clip-path': 'url(#above)' }, sky);
    const m = el('g', { id: 'luna' }, sky);
    el('circle', { r: G.r, id: 'luna-d', fill: '#8b83ad' }, m); el('path', { id: 'luna-l', fill: '#fffbe9' }, m); el('circle', { r: G.r, id: 'luna-r', fill: 'none', stroke: '#2b2723', 'stroke-width': 1.5 }, m);
    el('text', { id: 'luna-t', 'text-anchor': 'middle' }, sky);
    strip(); draw(shown); text();
  }

  function draw(v) {
    const a = Math.floor(v), b = Math.min(N, a + 1), t = v - a, o = at(Math.round(v)), p = P[a + N], q = P[b + N];
    const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t, s = place(o.sun.alt, o.sun.az), under = y > G.hy;
    $('sun').setAttribute('cx', s.x); $('sun').setAttribute('cy', G.hy - G.r * .2);
    const ang = muki(o.moon, o.sun);
    $('luna').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    $('luna-l').setAttribute('d', phase(G.r, o.moon.illum)); $('luna-l').setAttribute('transform', `rotate(${ang.toFixed(1)})`);
    $('luna-d').setAttribute('fill-opacity', under ? 0 : .55); $('luna-l').setAttribute('fill-opacity', under ? .55 : 1);
    $('luna-r').setAttribute('stroke-dasharray', under ? '4 4' : 'none');
    const tr = $('trail'); tr.textContent = '';
    const L = []; for (let j = -14; j <= 14; j++) { const n = Math.round(v) + j; if (Math.abs(n) <= N) L.push(n); }
    el('path', { d: curve(L.map((n) => P[n + N])), fill: 'none', stroke: '#2b2723', 'stroke-opacity': .42, 'stroke-width': 1.2, 'stroke-linecap': 'round', 'stroke-dasharray': '.1 5' }, tr);
    for (const n of L) if (lit(at(n)) && n !== Math.round(v)) el('circle', { cx: P[n + N].x.toFixed(1), cy: P[n + N].y.toFixed(1), r: G.small ? 3 : 4, fill: '#efb81c', stroke: '#2b2723', 'stroke-width': .8 }, tr);
    const lt = $('luna-t'), depth = Math.round(-o.moon.alt); lt.textContent = under && depth > 0 ? '地平線の下 ' + depth + '°' : '';
    const left = x < G.w / 2 - 60, right = x > G.w / 2 + 60;
    lt.setAttribute('x', x + (left ? G.r + 10 : right ? -G.r - 10 : 0) + (left || right ? 0 : G.r + 10)); lt.setAttribute('y', y + 5); lt.setAttribute('text-anchor', right ? 'end' : 'start');
    scene.classList.toggle('hit', at(Math.round(v)).match);
    const cur = $('cur'); if (cur) cur.setAttribute('transform', `translate(${cellX(v).toFixed(1)} 0)`);
  }

  /* ---- 121 日の帯 ---- */
  let cw = 1;
  const cellX = (v) => (v + N + .5) * cw;
  function strip() {
    const w = cells.clientWidth; cw = w / (2 * N + 1); cells.textContent = ''; cells.setAttribute('viewBox', `0 0 ${w} 96`);
    const y0 = 62;
    for (const o of DAYS) {
      const x = cellX(o.k), g = Math.max(1, cw * .62), on = lit(o), h = on ? 34 : 14, got = found.has(o.iso);
      el('rect', { x: (x - g / 2).toFixed(2), y: y0 - h, width: (on ? Math.max(g, cw * .86) : g).toFixed(2), height: h, fill: on && got ? '#efb81c' : on ? '#f4ead3' : '#b9aa88', stroke: on && !got ? '#a87b00' : 'none', 'stroke-width': 1.2, class: o.iso === fresh ? 'new' : '' }, cells);
      if (o.lunar.d === 1 || o.k === -N) { if (o.lunar.d === 1) el('rect', { x: (x - cw / 2).toFixed(2), y: 6, width: 1, height: y0 - 6, fill: '#cdbf9f' }, cells); if (o.k !== -N || o.lunar.d < 15) el('text', { x: x - cw / 2 + 5, y: 13 }, cells, '旧暦' + o.lunar.m + '月'); }
    }
    el('rect', { x: 0, y: y0, width: w, height: 1.5, fill: '#2b2723' }, cells);
    const S0 = DAYS.filter((o) => o.seen), a = cellX(S0[0].k) - cw / 2, b = cellX(S0[S0.length - 1].k) + cw / 2;
    el('path', { d: `M${a} ${y0 + 4}V${y0 + 10}H${b}V${y0 + 4}`, fill: 'none', stroke: '#2b2723', 'stroke-width': 1.5 }, cells);
    el('text', { class: 'mk', x: b, y: y0 + 27, 'text-anchor': 'end' }, cells, '見た日の推定');
    const c = cellX(0); el('path', { d: `M${c} ${y0 + 3}l5 8h-10z`, fill: '#2b2723' }, cells); el('text', { class: 'mk', x: c - 5, y: y0 + 27 }, cells, '詠んだ日');
    const cur = el('g', { id: 'cur' }, cells); el('rect', { x: -2, y: 26, width: 4, height: y0 - 24, fill: '#2b2723' }, cur); el('circle', { cx: 0, cy: 28, r: 11, fill: '#2b2723' }, cur); el('path', { d: 'M-3.5 23.5l-4 4.5l4 4.5M3.5 23.5l4 4.5l-4 4.5', fill: 'none', stroke: '#f4ead3', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, cur);
  }

  function text() {
    const o = at(k), under = o.moon.alt <= 0;
    $('date').textContent = `1774年${o.m}月${o.d}日`;
    $('lunar').textContent = `旧暦${o.lunar.m}月${o.lunar.d}日`; $('set').textContent = `日の入り ${S.hm(o.ms)}　月の出 ${S.riseText(o)}`;
    $('moon').textContent = under ? S.moonText(o) : S.moonText(o) + '、日は西';
    $('sky-t').textContent = `1774年${o.m}月${o.d}日の日の入りの空。${S.moonText(o)}、日は西の地平線。`;
    range.value = k; range.setAttribute('aria-valuetext', `${o.m}月${o.d}日、${S.moonText(o)}`);
    $('prev').disabled = k <= -N; $('next').disabled = k >= N; SoraLink.set('nanohana', '?d=' + o.iso, S, o);
  }

  function go(to, jump) {
    to = Math.max(-N, Math.min(N, to)); if (to === k && shown === k) return;
    k = to; $('msg').textContent = ''; $('card').hidden = true; text();
    try { history.replaceState(null, '', location.pathname + '?d=' + at(k).iso); } catch (e) { /* 枠の中で開いた時 */ }
    cancelAnimationFrame(raf);
    if (still.matches || !jump) { shown = k; draw(k); if (jump) rest(); } else {
      const from = shown, t0 = performance.now(), T = Math.min(900, 260 + Math.abs(k - from) * 30);
      (function f(now) { const u = Math.min(1, Math.max(0, (now - t0) / T)), e = u * u * (3 - 2 * u); shown = from + (k - from) * e; if (u >= 1) shown = k; draw(shown); if (u >= 1) rest(); else raf = requestAnimationFrame(f); })(t0);
    }
    if (window.yzUsed) window.yzUsed();
  }

  /* 帯を動かしている間は、つまみの読み上げだけにする（下の文と二重に読まない） */
  for (const r of [range]) { r.addEventListener('focus', () => $('live').setAttribute('aria-live', 'off')); r.addEventListener('blur', () => $('live').setAttribute('aria-live', 'polite')); }
  range.addEventListener('input', () => go(+range.value, false));
  range.addEventListener('change', rest);                               // 指を離した日だけを数える
  $('prev').addEventListener('click', () => go(k - 1, true));
  $('next').addEventListener('click', () => go(k + 1, true));
  $('made').addEventListener('click', () => go(0, true));
  $('answer').addEventListener('click', () => {
    answer = !answer; $('answer').textContent = answer ? '合う日を隠す' : '合う日を表示';
    strip(); draw(shown);
  });

  /* ---- シェアの画像（1200×630）。画面と同じ絵を、この端末の canvas で描く ---- */
  function picture(o) {
    const keep = G, W = 1200, H = 630, SH = 520, c = document.createElement('canvas'), back = document.createElement('canvas'), front = document.createElement('canvas');
    c.width = W; c.height = H; const x = c.getContext('2d');
    try {
      G = size(W, SH); paint(back, front, 1);
      x.fillStyle = '#f4ead3'; x.fillRect(0, 0, W, H); x.drawImage(back, 0, 0); if (o.match) x.drawImage(front, 0, 0);
      const s = place(o.sun.alt, o.sun.az), m = place(o.moon.alt, o.moon.az), r = G.r, under = m.y > G.hy;
      x.save(); x.beginPath(); x.rect(0, 0, W, G.hy); x.clip(); x.fillStyle = '#d9482b'; x.beginPath(); x.arc(s.x, G.hy - r * .2, r, 0, 7); x.fill(); x.restore();
      x.fillStyle = '#2b2723';
      kuAt().forEach((k4, i) => { x.save(); x.globalAlpha = i === 1 && !o.match ? .45 : 1; x.translate(k4.x, k4.y); x.scale(k4.z, k4.z); x.fill(new Path2D(k4.d)); x.restore(); });
      x.save(); x.translate(m.x, m.y);
      if (!under) { x.fillStyle = 'rgba(139,131,173,.55)'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }
      x.save(); x.rotate(muki(o.moon, o.sun) * RAD); x.globalAlpha = under ? .55 : 1; x.fillStyle = '#fffbe9'; x.fill(new Path2D(phase(r, o.moon.illum))); x.restore();
      x.strokeStyle = '#2b2723'; x.lineWidth = 1.5; x.setLineDash(under ? [4, 4] : []); x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.restore();
      const f = getComputedStyle(document.body).fontFamily, put = (t, px, py, sz, al, w) => { x.font = `${w || 700} ${sz}px ${f}`; x.textAlign = al; x.fillText(t, px, py); };
      x.fillStyle = '#2b2723';
      [['東', 90], ['南', 180], ['西', 270]].forEach(([t, z]) => put(t, Math.max(24, Math.min(W - 24, place(0, z).x)), G.hy + 32, 22, 'center'));
      x.fillStyle = '#f4ead3'; x.fillRect(0, SH, W, H - SH); x.fillStyle = '#2b2723';
      put(`1774年${o.m}月${o.d}日`, 40, SH + 50, 40, 'left'); put(`旧暦${o.lunar.m}月${o.lunar.d}日の日の入り　${S.moonText(o)}`, 40, SH + 88, 24, 'left');
      put('蕪村『菜の花や』の句の日の空', W - 40, SH + 48, 26, 'right'); put('ほしぞらさんぽ', W - 40, SH + 86, 22, 'right', 400);
    } finally { G = keep; }
    return c;
  }
  const link = () => location.origin + location.pathname + '?d=' + at(k).iso;
  const words = (o) => `1774年${o.m}月${o.d}日の日の入り、${S.moonText(o)}。菜の花や月は東に日は西に（蕪村）`;
  function card(c, o) {
    const u = c.toDataURL('image/jpeg', .92);
    $('card-img').src = u; $('card-img').alt = words(o); $('card-save').href = u; $('card-save').download = `buson-${o.iso}.jpg`;
    $('card').hidden = false; $('card').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  }
  $('share').addEventListener('click', async () => {
    const o = at(k), c = picture(o);
    if (navigator.canShare && matchMedia('(pointer: coarse)').matches) {
      const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92)), data = { files: [new File([b], `buson-${o.iso}.jpg`, { type: 'image/jpeg' })], text: words(o) + '\n' + link() };
      if (navigator.canShare(data)) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
    }
    card(c, o);
  });
  $('card-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(words(at(k)) + '\n' + link()); $('msg').textContent = 'リンクをコピーしました'; } catch (e) { $('msg').textContent = link(); }
  });

  const rows = [['詠んだとされる日', '3月23日', '5月3日', [0]], ['景色を見た日の推定', '3月10〜15日ごろ', '4月20〜25日ごろ', [-13, -8]]];
  for (const [a, b, c, ks] of rows) {
    const tr = document.createElement('tr'), t = ks.length === 1 ? S.moonText(at(ks[0])) + Math.round(-at(ks[0]).moon.alt) + '°' : `20日は高さ${Math.round(at(ks[0]).moon.alt)}°、25日は高さ${Math.round(at(ks[1]).moon.alt)}°`;
    for (const v of [a, '旧暦' + b, c, t]) { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); } $('setsu').appendChild(tr);
  }

  { const o = at(0), h2 = Math.round((S.rise(o).ms - o.ms) / 1800000), half = Math.floor(h2 / 2) + '時間' + (h2 % 2 ? '半' : ''), b = document.createElement('b'); b.textContent = '詠んだとされる日の日の入りに、月は地平線の下。'; $('made-line').append(b, `月が出るのは日の入りの約${half}後、${S.riseText(o)}。`); }
  count();
  let last = 0; new ResizeObserver(() => { const w = scene.clientWidth * 10000 + scene.clientHeight; if (w !== last) { last = w; build(); } }).observe(scene);
})();
