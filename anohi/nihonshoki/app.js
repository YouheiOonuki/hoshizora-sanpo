'use strict';
/* 画面。計算は sora.js、太陽と月の絵の部品は ../shoku-e.js、陸の形は chizu.js。日付と時刻は URL の ?d=（ユリウス暦）&t=（飛鳥の時刻） */
(function () {
  const S = window.AnohiNihonshoki, K = window.AnohiShoku, { el, rnd, say, yama, taiyo, tsuki, muki, sunlet, knob } = window.AnohiShokuE, $ = (id) => document.getElementById(id);
  const scene = $('scene'), cv = $('paint'), still = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width:980px)');
  const INK = '#1b2a24', SHU = '#b3361b', RAD = Math.PI / 180, MAKI = { 22: '推古天皇', 23: '舒明天皇', 29: '天武天皇 下', 30: '持統天皇' };
  const J = S.L.map((r) => S.judge(r)), seen = (j) => j.kind === 'mieru';
  const WHY = { yama: ['山に隠れる', 'ころ'], yoru: ['飛鳥は', '夜'], hiru: ['昼だが', '欠けない'], nashi: ['日食が', 'ない日'] };
  const r5 = (v) => Math.round(v / 5) * 5;
  /** 時刻の帯の範囲（分） */
  const SPAN = S.L.map((r, i) => { const j = J[i]; if (!r.E) return [Math.ceil(j.rise / 30) * 30, Math.floor(j.set / 30) * 30]; if (j.kind === 'yama') return [r5(j.kakure - 16), Math.floor(j.set / 5) * 5]; if (seen(j)) return [r5(Math.max(j.start, j.rise) - 20), r5(Math.min(j.end + 20, j.set + 20))]; return [Math.max(0, r5(j.at - 90)), r5(j.at + 90)]; });
  const lunar = (r) => `${r.era}${r.lunar[0]}年${r.lunar[1]}月${r.lunar[2]}日`, west = (r) => `${r.y}年${r.m}月${r.d}日`;
  const first = (k) => J[k].kind === 'yama' ? Math.floor(J[k].kakure) - 1 : Math.round(J[k].at);   // 開いた時の時刻。山に隠れる日は、隠れる少し前
  const dark = (o) => o.alt < -6 ? '飛鳥は夜' : t > 720 ? '飛鳥は日の入りの後' : '飛鳥は日の出の前';
  function parse(d, t) { const i = Math.max(0, S.L.findIndex((r) => r.iso === d)), m = /^([01]\d|2[0-3])([0-5]\d)$/.exec(t || ''), n = m ? +m[1] * 60 + +m[2] : -1; return { i, t: n >= SPAN[i][0] && n <= SPAN[i][1] ? n : first(i) }; }
  const Q = new URLSearchParams(location.search); let { i, t } = parse(Q.get('d'), Q.get('t'));

  /* ---- 記事 11 件。山の上が、飛鳥で欠けた日 ---- */
  const tag = (n, c, ...k) => { const e = document.createElement(n); if (c) e.className = c; e.append(...k); return e; };
  function mark(j, r) {                                                    // 1 件の太陽の絵
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), R = narrow.matches ? 20 : seen(j) || j.kind === 'yama' ? 34 : 24, c = R + 3; s.setAttribute('width', c * 2); s.setAttribute('height', c * 2); s.setAttribute('viewBox', `0 0 ${c * 2} ${c * 2}`); s.setAttribute('aria-hidden', 'true');
    if (j.kind === 'yama') {                                               // 山に半分隠れた、欠けていない太陽
      sunlet(s, c, c, R, { gap: 9, k: 1, v: 0 }); const g = el('g', narrow.matches ? { transform: `matrix(0 1 1 0 0 0)` } : {}, s); const hill = (a, W, h, fill) => el('path', { d: `M${a - W} ${c * 2 + 2}a${W} ${h} 0 0 1 ${W * 2} 0z`, fill }, g); hill(c * .8, c * 1.35, c, '#5f9a7c'); hill(c * 1.45, c * 1.05, c * .7, '#3f7759');
    } else if (seen(j)) sunlet(s, c, c, R, S.sky(r, j.at));
    else if (j.kind === 'yoru') el('circle', { cx: c, cy: c, r: R, fill: '#10151f', stroke: '#8e97a8', 'stroke-width': 1.5 }, s);
    else if (j.kind === 'hiru') sunlet(s, c, c, R, { gap: 9, k: 1, v: 0 });
    else el('circle', { cx: c, cy: c, r: R, fill: 'none', stroke: '#e9dccb', 'stroke-width': 2, 'stroke-dasharray': '5 5' }, s);
    return s;
  }
  function hills(n, no) {                                                  // 1 巻の景色。狭い画面では横に倒す
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), W = n * 100, side = narrow.matches, w = side ? n * 64 : W, r = rnd(no * 7919); r(); s.setAttribute('viewBox', side ? `0 0 231 ${w}` : `0 0 ${W} 326`); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true');
    const g = side ? el('g', { transform: 'matrix(0 1 1 0 0 0)' }, s) : s;
    const base = side ? 126 : 184, end = side ? 231 : 326, up = side ? 13 : 26;
    el('rect', { x: 0, y: 0, width: w, height: end, fill: '#2f7391' }, g);
    const m = Math.max(2, n * 2), row = (y, h, col) => { for (let k = 0; k <= m; k++) el('ellipse', { cx: ((k + (r() - .5) * .5) / m * w).toFixed(1), cy: y, rx: (w / m * (.62 + r() * .3)).toFixed(1), ry: (h * (.6 + r() * .4)).toFixed(1), fill: col }, g); };
    row(base, up, '#5f9a7c'); row(base + 4, up * .6, '#3f7759'); el('rect', { x: 0, y: base + 2, width: w, height: end - base, fill: '#3a2c23' }, g); return s;
  }
  const B = [];
  function hyo() {
    B.length = 0; $('makis').replaceChildren(...Object.keys(MAKI).map((m) => {
      const I = S.L.filter((r) => r.maki === +m).map((r) => r.i), n = I.filter((k) => seen(J[k])).length, sec = tag('section', 'maki'), kei = tag('div', 'kei', hills(I.length, +m)); sec.style.setProperty('--n', I.length);
      for (const k of I) {
        const r = S.L[k], j = J[k], b = tag('button', 'hi-b' + (j.kind === 'yama' ? ' set' : '')), ten = tag('span', 'ten'), chi = tag('span', 'chi'), hi = tag('span', 'hi', tag('b', '', `${r.y}年`), `${r.m}月${r.d}日`); b.type = 'button';
        if (seen(j)) ten.append(tag('span', 'p', S.pct(j.mag).slice(0, -1), tag('i', '', '%')), mark(j, r)); else { (j.kind === 'yama' ? ten : chi).append(mark(j, r)); chi.append(tag('span', '', WHY[j.kind][0], document.createElement('br'), WHY[j.kind][1])); }
        b.setAttribute('aria-label', `${lunar(r)}、${west(r)}。${seen(j) ? `飛鳥で太陽の直径の${S.pct(j.mag)}が欠けた` : j.kind === 'yama' ? '太陽が西の山に隠れるころに欠け始めた' : WHY[j.kind].join('')}`); b.append(ten, chi, hi);
        b.addEventListener('click', () => { go(k); $('sora').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }); }); kei.append(b); B[k] = b;
      }
      sec.append(tag('h2', '', tag('b', '', `巻${m}`), tag('span', '', MAKI[m])), kei); sec.setAttribute('aria-label', `巻${m} ${MAKI[m]}、${I.length}件のうち飛鳥で欠けたのは${n}件`); return sec;
    })); press();
  }
  const press = () => B.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  $('n-ten').textContent = J.filter(seen).length; $('n-yama').textContent = J.filter((j) => j.kind === 'yama').length; $('n-chi').textContent = J.filter((j) => !seen(j) && j.kind !== 'yama').length;

  /* ---- 空の絵。R は太陽の半径 ---- */
  function size(w, h) { const small = w < 640, R = Math.min(h * .215, w * .175); return { w, h, small, R, cx: w * (small ? .42 : .45), cy: h * (small ? .42 : .41), hy: Math.round(h * .8) }; }
  const mix = (a, b, f) => a.map((v, k) => Math.round(v + (b[k] - v) * f)), rgb = (c) => `rgb(${c.join(',')})`;
  const DAY = [[37, 111, 147], [91, 160, 180], [207, 228, 216]], DUSK = [[43, 66, 104], [150, 106, 112], [240, 160, 92]], NIGHT = [[13, 19, 38], [22, 32, 58], [38, 52, 82]];
  function heaven(x, G, alt) {                                             // 高さ 8°より上は昼、0°で夕焼け、-14°より下は夜
    const f = alt > 0 ? [DUSK, DAY, Math.min(1, alt / 8)] : [DUSK, NIGHT, Math.min(1, -alt / 14)], g = x.createLinearGradient(0, 0, 0, G.hy); [0, .55, 1].forEach((p, k) => g.addColorStop(p, rgb(mix(f[0][k], f[1][k], f[2])))); x.fillStyle = g; x.fillRect(0, 0, G.w, G.h);
  }
  let back = null, tmp = null;                                                         // 山と建物。空は透明のまま、1 枚だけ描く
  function ground(G, d, nishi) {
    const { w, h, hy, small } = G, c = document.createElement('canvas'); c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.scale(d, d); const u = small ? 13 : Math.min(21, h * .042);
    if (!nishi) { x.save(); x.beginPath(); x.rect(0, 0, w, hy); x.clip(); yama(x, w, hy + 6, hy - h * .05, small ? 5 : 8, 628, '#7ba38c', '#5b8a72'); yama(x, w, hy + 6, hy - h * .025, small ? 7 : 13, 720, '#4b8265', '#34664c'); x.restore(); }
    x.fillStyle = '#6d8a4c'; x.fillRect(0, hy, w, h - hy); const r = rnd(645); r();
    x.strokeStyle = 'rgba(40,66,34,.55)'; x.lineWidth = 1.4; for (let k = 0; k < w * (h - hy) / 420; k++) { const a = r() * w, b = hy + 5 + r() * (h - hy - 6); x.beginPath(); x.moveTo(a - 3, b); x.lineTo(a, b - 5); x.lineTo(a + 3, b); x.stroke(); }
    const roof = (a, b, W, H, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(a - W * .62, b); x.quadraticCurveTo(a - W * .42, b - H * .3, a - W * .34, b - H); x.lineTo(a + W * .34, b - H); x.quadraticCurveTo(a + W * .42, b - H * .3, a + W * .62, b); x.closePath(); x.fill(); };
    const hall = (a, b, W, kawara) => {                                     // 柱の並ぶ建物。寺は瓦、宮は板
      x.fillStyle = '#d8d3c2'; x.fillRect(a - W * .58, b - 2, W * 1.16, u * .34); x.fillStyle = '#efe9d8'; x.fillRect(a - W * .45, b - u * 1.15, W * .9, u * 1.15);
      x.fillStyle = kawara ? '#a8432c' : '#6b4a2f'; const n = Math.round(W / u * 1.1); for (let k = 0; k <= n; k++) x.fillRect(a - W * .45 + k / n * W * .9 - 1.5, b - u * 1.15, 3, u * 1.15); x.fillRect(a - W * .47, b - u * 1.2, W * .94, 3);
      roof(a, b - u * 1.1, W, u * 1.05, kawara ? '#4a5257' : '#8d6a45'); x.fillStyle = kawara ? '#333a3e' : '#5d4229'; x.fillRect(a - W * .37, b - u * 2.24, W * .74, u * .2);
    };
    const tower = (a, b) => {                                              // 飛鳥寺の塔
      for (let k = 0; k < 5; k++) { const W = u * (3 - k * .36), y = b - k * u * 1.16; x.fillStyle = '#efe9d8'; x.fillRect(a - W * .33, y - u * .62, W * .66, u * .62); x.fillStyle = '#a8432c'; for (const p of [-.33, -.11, .11, .33]) x.fillRect(a + W * p - 1.2, y - u * .62, 2.4, u * .62); roof(a, y - u * .56, W, u * .62, '#4a5257'); }
      x.strokeStyle = '#8a6a2a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(a, b - u * 5.8); x.lineTo(a, b - u * 7.5); x.stroke(); x.lineWidth = 1.6; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(a - u * .2, b - u * (6 + k * .24)); x.lineTo(a + u * .2, b - u * (6 + k * .24)); x.stroke(); }
    };
    const y = hy + (h - hy) * .42; x.strokeStyle = '#efe9d8'; x.lineWidth = u * .42; x.beginPath(); x.moveTo(w * (small ? .56 : .6), y + u * .5); x.lineTo(w * .995, y + u * .5); x.stroke(); x.strokeStyle = '#4a5257'; x.lineWidth = u * .2; x.beginPath(); x.moveTo(w * (small ? .55 : .595), y + u * .22); x.lineTo(w, y + u * .22); x.stroke();
    tower(w * (small ? .78 : .8), y - u * .1); hall(w * (small ? .94 : .9), y + u * .1, u * 5, true); if (!small) hall(w * .7, y + u * .1, u * 4.2, true);
    const z = hy + (h - hy) * .62; hall(w * (small ? .2 : .17), z, u * (small ? 7 : 9), false); if (!small) { hall(w * .05, z + u * .7, u * 5, false); hall(w * .31, z + u * .8, u * 6, false); } return { c, w, h, d, nishi };
  }
  /* 山に隠れる日の空。太陽と稜線を同じ縮尺で描く（太陽の半径 q が 0.27°）。隠れた後の太陽は、山の上に破線で出す */
  function nishi(x, G, o) {
    const { w, h, hy, small } = G, q = Math.min(h * .1, w * .11), px = q / o.rs, A0 = 260.5, X = (az) => w * .42 + (az - A0) * px, Y = (deg) => h * .4 - (deg - S.ridge(A0)) * px;
    const g = { ...G, R: q, cx: Math.max(q * 1.3, Math.min(w * (small ? .6 : .7), X(o.az))), cy: Math.max(q * 1.4, Math.min(h * .69, Y(S.lift(o.alt)))) };
    if (!o.hid) taiyo(x, g, o);
    const L = []; for (let a = 0; a <= w + 4; a += 4) L.push([a, Y(S.ridge(Math.max(255, Math.min(271.7, A0 + (a - w * .42) / px))))]);
    const m = x.createLinearGradient(0, h * .36, 0, hy); m.addColorStop(0, '#3c5f50'); m.addColorStop(1, '#557a5c'); x.fillStyle = m; x.beginPath(); x.moveTo(0, hy + 2); L.forEach((p) => x.lineTo(...p)); x.lineTo(w, hy + 2); x.closePath(); x.fill(); x.strokeStyle = '#2b473b'; x.lineWidth = 2; x.beginPath(); L.forEach((p) => x.lineTo(...p)); x.stroke();
    say(x, '葛城の山', small ? 14 : 28, hy - 14, small ? 14 : 17, 'left', '#fff', 'rgba(20,45,36,.8)');
    if (o.hid) {
      x.save(); x.beginPath(); x.arc(g.cx, g.cy, q, 0, 7); x.fillStyle = 'rgba(255,246,214,.16)'; x.fill(); x.clip(); if (o.raw > 0) { x.fillStyle = 'rgba(12,32,30,.75)'; x.beginPath(); x.arc(g.cx - Math.sin(o.v * RAD) * o.gap * q, g.cy - Math.cos(o.v * RAD) * o.gap * q, o.k * q, 0, 7); x.fill(); } x.restore();
      x.strokeStyle = '#fff'; x.lineWidth = 2; x.setLineDash([5, 5]); x.beginPath(); x.arc(g.cx, g.cy, q, 0, 7); x.stroke(); x.setLineDash([]);
    }
  }
  function draw(x, G, d, o) {
    const { w, h, R, hy, small } = G, west = J[i].kind === 'yama'; if (!back || back.w !== w || back.h !== h || back.d !== d || back.nishi !== west) back = ground(G, d, west);
    heaven(x, G, o.alt); const night = Math.max(0, Math.min(1, -o.alt / 14)), hz = hy - h * .04;
    const far = o.gap >= 3.2, down = far && Math.cos(o.v * Math.PI / 180) < -.5, g = { ...G, cy: Math.max(down ? h * .32 : G.cy, hz - R * (o.alt + .58) / .27) };   // 地平線の近くでは、太陽の半径を物差しに沈んでいく
    if (west) nishi(x, G, o); else if (o.up) { taiyo(x, g, o); if (!far) tsuki(x, g, o, h); }
    if (o.alt >= 4) x.drawImage(back.c, 0, 0, w, h);
    else {                                                                 // 夕方と夜は、山と建物だけを暗くする
      tmp = tmp || document.createElement('canvas'); tmp.width = back.c.width; tmp.height = back.c.height; const q = tmp.getContext('2d'); q.drawImage(back.c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(10,14,32,${(.4 * night + .3 * Math.min(1, (4 - o.alt) / 8)).toFixed(3)})`; q.fillRect(0, 0, tmp.width, tmp.height); x.drawImage(tmp, 0, 0, w, h);
    }
    if (o.up && far && !west) muki(x, g, o, `月は${o.sep.toFixed(1)}°先`);
    if (!o.up) { const f = small ? 17 : 22, cx = G.cx, y = h * .42; say(x, dark(o), cx, y, f * 1.3, 'center', '#fff'); say(x, `太陽は地平線の下${Math.round(-o.alt)}°`, cx, y + f * 1.7, f, 'center', '#fff', null, 400); }
  }
  let G = null, ctx = null, dpr = 1;
  function build() { const w = scene.clientWidth, h = scene.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); G = size(w, h); cv.width = w * dpr; cv.height = h * dpr; ctx = cv.getContext('2d'); ctx.scale(dpr, dpr); strip(); text(); chizu(); }

  /* ---- 時刻の帯 ---- */
  let tx = null;
  function strip() {
    const a = $('g-time'), w = a.clientWidth, y = 41, y0 = 58, [A, Z] = SPAN[i], long = Z - A, step = [5, 10, 15, 20, 30, 60].find((s) => long / s <= (w > 420 ? 13 : 9)) || 60, n = Math.floor(long / step), r = Math.min(13, w / (n + 1) * .42), c = S.L[i], j = J[i];
    tx = (v) => r + (v - A) / long * (w - r * 2); const e = $('time'); e.min = A; e.max = Z; e.style.left = r - 8 + 'px'; e.style.width = w - r * 2 + 16 + 'px'; a.textContent = ''; a.setAttribute('viewBox', `0 0 ${w} 92`);
    for (let k = 0; k <= n; k++) { const v = A + k * step, o = S.sky(c, v); if (o.hid) el('circle', { cx: tx(v), cy: y, r, fill: '#4b7360' }, a); else if (o.up) sunlet(a, tx(v), y, r, o); else el('circle', { cx: tx(v), cy: y, r, fill: '#10151f' }, a); }
    el('rect', { x: 0, y: y0, width: w, height: 1.5, fill: INK }, a); const near = seen(j) ? tx(j.at) : -999;
    const T = [A, Z]; for (let v = Math.ceil(A / 60) * 60; v <= Z; v += 60) if (tx(v) - tx(A) > 100 && tx(Z) - tx(v) > 100 && (long <= 240 || v % 180 === 0) && Math.abs(tx(v) - near) > 36) T.push(v);
    for (const v of T) { el('rect', { x: tx(v), y: y0, width: 1, height: 5, fill: INK }, a); el('text', { x: v === A ? 0 : v === Z ? w : tx(v), y: y0 + 18, 'text-anchor': v === A ? 'start' : v === Z ? 'end' : 'middle' }, a, S.clock(v)); }
    if (seen(j)) { el('path', { d: `M${near} ${y0 + 3}l5 8h-10z`, fill: SHU }, a); const s = '最大 ' + S.clock(j.at), m = 62; el('text', { class: 'sh', x: Math.max(m, Math.min(w - m, near)), y: y0 + 33, 'text-anchor': 'middle' }, a, s); }
    if (j.kind === 'yama') for (const [v, s, e] of [[j.kakure, '隠れる ', 1], [j.start, '欠け始め ', 0]]) { el('path', { d: `M${tx(v)} ${y0 + 3}l5 8h-10z`, fill: SHU }, a); el('text', { class: 'sh', x: tx(v) + (e ? 5 : -5), y: y0 + 33, 'text-anchor': e ? 'end' : 'start' }, a, s + S.clock(v)); }
    knob(a, 'k-time'); move();
  }
  const move = () => $('k-time').setAttribute('transform', `translate(${tx(t).toFixed(1)} 0)`);

  /* ---- 日食が見えた地域。3°ごとに食の間の最大の食分を出し、間をなめらかにつなぐ ---- */
  const FIELD = {}, LON0 = -40, GX = 121, GY = 61, H = 3600000;
  function field(k) {
    if (FIELD[k]) return FIELD[k]; const E = S.L[k].E, f = new Float32Array(GX * GY);
    for (let b = 0; b < GY; b++) for (let a = 0; a < GX; a++) { const p = { lat: Math.max(-89.5, Math.min(89.5, 90 - b * 3)), lon: LON0 + a * 3 }; let m = -1; for (let q = -3; q <= 3; q += .1) { const o = K.bessel(E, p, E.t0 + q * H - E.dt * 1000, E.dt); if (o.z > -.01 && o.mag > m) m = o.mag; } f[b * GX + a] = m; }
    return (FIELD[k] = f);
  }
  function chizu() {
    const r = S.L[i], c = $('map'), j = J[i]; c.hidden = $('hanrei').hidden = !r.E; const w = Math.max(280, $('chizu').clientWidth - parseFloat(getComputedStyle($('chizu')).paddingLeft) - parseFloat(getComputedStyle($('chizu')).paddingRight));
    if (!r.E) { $('h-chizu').textContent = '636年2月12日の前後の日食は、635年11月16日と636年4月11日。どちらも日本では見えない。'; return; }
    $('h-chizu').textContent = 'この日食が見えた地域'; const h = Math.round(w / 2), d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), Y = Math.round(h * d); c.width = W; c.height = Y; const x = c.getContext('2d'), P = (lon, lat) => [((lon - LON0 + 720) % 360) / 360 * w, (90 - lat) / 180 * h];
    x.save(); x.scale(d, d); x.fillStyle = '#cfdcdb'; x.fillRect(0, 0, w, h); x.fillStyle = '#f6f5ea'; x.strokeStyle = '#7f938a'; x.lineWidth = .6;
    for (const s of [-360, 0, 360]) for (const q of CHIZU) { x.beginPath(); for (let k = 0; k < q.length; k += 2) x.lineTo((q[k] / 10 + s - LON0) / 360 * w, (90 - q[k + 1] / 10) / 180 * h); x.closePath(); x.fill(); x.stroke(); } x.restore();
    const f = field(i), img = x.getImageData(0, 0, W, Y), D = img.data, at = S.world(r), ms = S.msOf(r, at);
    for (let b = 0; b < Y; b++) for (let a = 0; a < W; a++) {
      const u = a / W * (GX - 1), v = b / Y * (GY - 1), m = Math.floor(u), n = Math.floor(v), e = u - m, g = v - n, s = n * GX + m, val = (f[s] * (1 - e) + f[s + 1] * e) * (1 - g) + (f[s + GX] * (1 - e) + f[s + GX + 1] * e) * g, o = (b * W + a) * 4;
      if (val > 0) { const col = val > .5 ? [221, 138, 46] : [240, 207, 116], z = .72; for (let q = 0; q < 3; q++) D[o + q] = D[o + q] * (1 - z) + col[q] * z; }
    }
    x.putImageData(img, 0, 0);
    const z0 = (lat, lon) => K.bessel(r.E, { lat, lon }, ms, r.dt).z; x.save(); x.scale(d, d); x.fillStyle = 'rgba(28,44,74,.55)';
    for (let a = 0; a < w; a++) { const lon = LON0 + (a + .5) / w * 360; let from = null; for (let b = 0; b <= h; b++) { const dark = b < h && z0(90 - (b + .5) / h * 180, lon) < 0; if (dark && from == null) from = b; if (!dark && from != null) { x.fillRect(a, from, 1, b - from); from = null; } } }
    const [ax, ay] = P(S.ASUKA.lon, S.ASUKA.lat); x.fillStyle = SHU; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(ax, ay, 5, 0, 7); x.fill(); x.stroke(); say(x, '飛鳥', ax + 9, ay + 5, 15, 'left', SHU, '#fff'); x.restore();
    c.setAttribute('aria-label', `${west(r)}の日食が見えた地域の世界地図。飛鳥は見えた地域の${seen(j) ? '中' : j.kind === 'yama' ? '端' : '外'}。`);
  }

  /* ---- 字 ---- */
  function state(o) {
    const j = J[i], c = S.clock(t); if (!S.L[i].E) return [`${c}、`, '日食はない']; if (!o.up) return [`${c}、`, dark(o)];
    if (o.hid) return [`${c}、`, t < j.start ? '太陽は山のかげ' : '山のかげで太陽が欠けている']; if (!seen(j) && j.kind !== 'yama') return [`${c}、`, '太陽は欠けていない']; if (t < j.start) return [`${c}、`, 'まだ欠けていない']; if (t > j.end) return [`${c}、`, '日食は終わっている']; return [`${c}、`, '直径の', S.pct(o.mag), 'が欠けている'];
  }
  function more(o) { if (!o.up) return `太陽は地平線の下${Math.round(-o.alt)}°`; const s = `太陽は${S.way(o.az)}、高さ${Math.max(0, Math.round(o.alt))}°`; if (J[i].kind === 'yama') return `${S.clock(J[i].kakure)}に山に隠れ、${Math.round(J[i].start) % 60}分に欠け始める`; return o.mag > 0 ? `隠れた面積 ${S.pct(o.area)}　${s}` : `太陽と月の中心の間隔 ${o.sep.toFixed(1)}°　${s}`; }
  function text() {
    const o = S.sky(S.L[i], t), r = S.L[i], s = state(o); draw(ctx, G, dpr, o); move();
    $('date').textContent = lunar(r); $('west').textContent = `巻${r.maki}　${west(r)}`; $('shoku').replaceChildren(tag('span', '', s[0]), tag('span', '', ...(s.length > 2 ? [s[1], tag('i', '', s[2]), s[3]] : [s[1]]))); $('sub').textContent = more(o);
    cv.setAttribute('aria-label', `${lunar(r)}の飛鳥の空。${s.join('')}。${more(o)}。`); $('time').value = t; $('time').setAttribute('aria-valuetext', s.join('')); $('prev').disabled = i <= 0; $('next').disabled = i >= S.L.length - 1; SoraLink.set('nihonshoki', link().replace(/^[^?]*/, ''), S, r, t);
  }
  const link = () => `${location.origin}${location.pathname}?d=${S.L[i].iso}&t=${String(Math.floor(t / 60)).padStart(2, '0')}${String(t % 60).padStart(2, '0')}`;
  function after() { $('msg').textContent = ''; if (window.yzUsed) window.yzUsed(); try { history.replaceState(null, '', link()); } catch (e) { /* 枠の中で開いた時 */ } }
  function go(k) { i = k; t = first(k); press(); strip(); text(); chizu(); after(); }
  $('prev').addEventListener('click', () => go(i - 1)); $('next').addEventListener('click', () => go(i + 1));
  $('time').addEventListener('focus', () => $('live').setAttribute('aria-live', 'off')); $('time').addEventListener('blur', () => $('live').setAttribute('aria-live', 'polite'));
  $('time').addEventListener('input', () => { t = +$('time').value; text(); after(); });
  $('copy').addEventListener('click', async () => {
    const o = S.sky(S.L[i], t), w = `日本書紀の日食の記事。${lunar(S.L[i])}（${west(S.L[i])}）の飛鳥の空。${state(o).join('')}。`;
    try { await navigator.clipboard.writeText(w + '\n' + link()); $('msg').textContent = 'リンクをコピーしました'; } catch (e) { $('msg').textContent = 'コピーできませんでした。リンク: ' + link(); }
  });

  /* ---- 下の表。国立天文台の値は「日月食等データベース」の各地予報（2026-12-28 に取得。北緯 34.4736°・東経 135.8206°、ΔT は予測値） ---- */
  const NAO = { '628-04-10': ['9:15', '0.901'], '637-04-01': ['8:13', '0.924'], '680-11-27': ['12:00', '0.855'], '681-11-16': ['9:55', '0.230'], '693-10-05': ['17:32', '0.226'] };
  const hm = (v) => { const s = Math.floor(v + 540 - S.ASUKA.lon * 4 + 1e-6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, two = (a) => a.filter(Boolean).map((v) => tag('span', '', v));
  $('kurabe').append(...S.L.map((r, k) => { const j = J[k], a = r.E ? '見えない' : '日食なし', at = j.setting ? '日の入り' : '', th = tag('th', '', west(r), SoraLink.row(west(r), 'nihonshoki', '?d=' + r.iso, S, r, first(k))); th.scope = 'row'; return tag('tr', '', th, tag('td', '', ...(j.mag ? two([hm(j.at), at, '食分 ' + j.mag.toFixed(3)]) : [a])), tag('td', '', ...(NAO[r.iso] ? two([NAO[r.iso][0], at, '食分 ' + NAO[r.iso][1]]) : [a]))); }));

  hyo(); narrow.addEventListener('change', hyo);
  let last = 0; new ResizeObserver(() => { const w = scene.clientWidth * 10000 + scene.clientHeight; if (w !== last && scene.clientWidth > 200) { last = w; build(); } }).observe(scene);
})();
