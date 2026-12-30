'use strict';
/* 画面。計算と字は sora.js、景色の絵は kamakura.js、記事は kiji.js。日付は URL の ?d=（記事の日。ユリウス暦） */
(function () {
  const S = window.AnohiAzumakagami, M = window.AnohiKamakura, { el } = window.AnohiShokuE, $ = (id) => document.getElementById(id), RAD = Math.PI / 180, L = S.L;
  const scene = $('scene'), cv = $('paint'), still = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width:980px)');
  const SHU = '#c23a1e', HI = '#f6b42c', GIN = '#e9ecef', DO = '#b4553a', FONT = getComputedStyle(document.body).fontFamily, MIN = getComputedStyle($('mincho')).fontFamily;
  const tag = (n, c, ...k) => { const e = document.createElement(n); if (c) e.className = c; e.append(...k); return e; }, svg = (at, p) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const a in at) e.setAttribute(a, at[a]); if (p) p.append(e); return e; };
  let i = S.parse(new URLSearchParams(location.search).get('d')), t = L[i].j.at;

  /* ---- 欠けた形と印 ---- */
  /** 円（中心 0,0 半径 r）から、月か地球の影に隠れた所を除いた形。全部隠れたら空 */
  function kake(o, r) {
    const d = o.gap * r, q = o.k * r; if (o.gap >= 1 + o.k) return `M${-r} 0a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`; if (o.gap <= o.k - 1) return '';
    const ux = -Math.sin(o.v * RAD), uy = -Math.cos(o.v * RAD), a = (d * d + r * r - q * q) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a)), n = (v) => v.toFixed(2), p = [a * ux - h * uy, a * uy + h * ux], s = [a * ux + h * uy, a * uy - h * ux];
    return `M${n(p[0])} ${n(p[1])}A${r} ${r} 0 ${a > 0 ? 1 : 0} 1 ${n(s[0])} ${n(s[1])}A${n(q)} ${n(q)} 0 ${a > d ? 1 : 0} 0 ${n(p[0])} ${n(p[1])}z`;
  }
  /** 印。欠けた件は食分のとおりの形、地平線の下は黒い丸、欠けない日と夜は点線の丸。縁の色は日食が金、月食が銀 */
  function mark(g, r, R) {
    const j = r.j, c = r.sun ? HI : GIN;
    if (j.kind === 'kaketa') { const o = S.sky(r, j.at); el('circle', { r: R, fill: r.sun ? '#2a4a63' : j.full ? DO : '#4e4550', stroke: r.sun ? c : j.full ? '#f0b59f' : c, 'stroke-width': 1 }, g); const d = kake(o, R); if (d) el('path', { d, fill: c }, g); }
    else if (j.kind === 'shita') el('circle', { r: R - .5, fill: '#05070f', stroke: c, 'stroke-width': 1.6 }, g);
    else el('circle', { r: R - .8, fill: 'none', stroke: c, 'stroke-width': 1.8, 'stroke-dasharray': '3 2.6' }, g);
  }
  const marker = (r, R) => { const s = svg({ width: R * 2 + 2, height: R * 2 + 2, viewBox: `${-R - 1} ${-R - 1} ${R * 2 + 2} ${R * 2 + 2}`, 'aria-hidden': 'true' }); mark(el('g', {}, s), r, R); return s; };
  const label = (r) => { const w = S.words(r); return `${r.kiji ? r.wareki + '、' : ''}${S.west(r.iso)}、記事は${w.kiroku.filter(Boolean).join('、')}、計算は${w.ans.join('')}`; };

  /* ---- 年の帯 ---- */
  const [X0, X1] = [1187.5, 1268], LANE = { 見えた: '見えた', 見えず: '見えず', 字のみ: 'ほか', 前後の日: 'ほか', 記事なし: '記事なし' }, B = [];
  function bands() {
    const nar = narrow.matches, d = nar ? 18 : 25; $('nen').replaceChildren();
    for (const e of document.querySelectorAll('.lane')) {
      const w = e.clientWidth, px = (y) => (y - X0) / (X1 - X0) * w, last = [], Q = L.map((r, k) => [r, k]).filter(([r]) => !r.tsui && LANE[r.ku] === e.dataset.l).map(([r, k]) => { const x = Math.max(d / 2 + 1, Math.min(w - d / 2 - 1, px(r.x))); let n = 0; while (last[n] != null && x - last[n] < d) n++; last[n] = x; return [r, k, x, n]; });
      const h = Math.max(e.parentNode.firstElementChild.clientHeight * (nar ? 0 : 1), last.length * d + 12), y0 = (h - last.length * d) / 2; e.style.height = h + 'px';
      e.replaceChildren(...[1190, 1200, 1210, 1220, 1230, 1240, 1250, 1260].map((y) => { const q = tag('i'); q.style.left = px(y) + 'px'; return q; }), ...Q.map(([r, k, x, n]) => { const b = tag('button', 'in', marker(r, d / 2 - 1.5), tag('span', '', `${r.y}年`)); b.type = 'button'; b.setAttribute('aria-label', label(r)); b.style.cssText = `left:${x}px;top:${y0 + (n + .5) * d}px;width:${d}px;height:${d}px`; b.addEventListener('click', () => { go(k); kao(); }); return (B[k] = b); }));
      if (e.dataset.l === '記事なし') $('nen').append(...[1190, 1200, 1210, 1220, 1230, 1240, 1250, 1260].filter((y) => !nar || y % 20 === 0).map((y) => { const s = tag('span', '', y + (y === 1200 ? '年' : '')); s.style.left = px(y) + 'px'; return s; }));
    }
    press();
  }
  const press = () => { B.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === i)); b.tabIndex = k === i || (!B[i] && k === B.findIndex(Boolean)) ? 0 : -1; }); for (const b of $('fuda').children) b.setAttribute('aria-pressed', String(b.dataset.d === L[i].iso)); };
  /* 選んだ後、空が画面の外なら、空まで動かす */
  const kao = () => { const q = $('sora').getBoundingClientRect(); if (q.top < -60 || q.top > innerHeight * .6) $('sora').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }); };
  $('hyo').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || !e.target.closest('.in')) return; e.preventDefault(); let k = i + d; while (L[k] && !B[k]) k += d; if (L[k]) { go(k); B[k].focus({ preventScroll: true }); } });

  /* ---- 空の絵 ---- */
  const mix = (a, b, f) => a.map((v, k) => Math.round(v + (b[k] - v) * f)), rgb = (c, a) => a == null ? `rgb(${c.join(',')})` : `rgba(${c.join(',')},${a})`;
  const HIRU = [[31, 98, 140], [94, 160, 186], [219, 232, 214]], YU = [[45, 62, 104], [166, 112, 112], [246, 176, 104]], YORU = [[7, 10, 26], [17, 25, 54], [44, 58, 96]];
  const say = (x, s, a, b, sz, al, col, back, f) => { x.font = `700 ${sz}px ${f || FONT}`; x.textAlign = al; if (back) { x.strokeStyle = back; x.lineWidth = sz * .2; x.lineJoin = 'round'; x.strokeText(s, a, b); } x.fillStyle = col; x.fillText(s, a, b); };
  const tate = (x, s, a, b, sz, col) => { x.save(); x.shadowColor = 'rgba(8,16,44,.8)'; x.shadowBlur = sz * .35; [...s].forEach((c, k) => say(x, c, a, b + sz * (.86 + k * 1.08), sz, 'center', col, null, MIN)); x.restore(); };
  let back = null;
  function taiyo(x, cx, cy, R, o, sky) {
    const l = x.createRadialGradient(cx, cy, R * .8, cx, cy, R * 2.6); l.addColorStop(0, `rgba(255,244,208,${(.85 - .5 * o.area).toFixed(2)})`); l.addColorStop(.3, 'rgba(255,240,200,.24)'); l.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = l; x.fillRect(cx - R * 2.6, cy - R * 2.6, R * 5.2, R * 5.2);
    x.save(); x.translate(cx, cy); if (o.mag) { x.fillStyle = rgb(mix(sky[0], sky[1], .45)); x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); } x.fillStyle = '#fff5cf'; x.shadowColor = '#ffe9a8'; x.shadowBlur = R * .16; x.fill(new Path2D(kake(o, R))); x.restore();
  }
  /* 月。影の中は銅の色、影の縁の近くは少し暗い（半影） */
  function tsuki(x, cx, cy, R, o) {
    const ux = -Math.sin(o.v * RAD), uy = -Math.cos(o.v * RAD), sx = ux * o.gap * R, sy = uy * o.gap * R, lit = kake(o, R), a = o.area, l = x.createRadialGradient(cx, cy, R * .85, cx, cy, R * 2.3); l.addColorStop(0, lit ? `rgba(226,234,255,${(.42 * (1 - a)).toFixed(2)})` : 'rgba(214,120,84,.2)'); l.addColorStop(1, 'rgba(214,220,255,0)'); x.fillStyle = l; x.fillRect(cx - R * 2.4, cy - R * 2.4, R * 4.8, R * 4.8);
    x.save(); x.translate(cx, cy); x.beginPath(); x.arc(0, 0, R, 0, 7); x.clip();
    if (o.mag) { const f = Math.min(1, o.mag), q = x.createRadialGradient(sx, sy, 0, sx, sy, o.k * R); q.addColorStop(0, rgb(mix([54, 44, 52], [112, 42, 28], f))); q.addColorStop(.6, rgb(mix([62, 52, 60], [158, 66, 42], f))); q.addColorStop(1, rgb(mix([84, 74, 82], [206, 118, 80], f))); x.fillStyle = q; x.fillRect(-R, -R, R * 2, R * 2); }
    if (lit) { x.save(); const p = new Path2D(lit); x.clip(p); const q = x.createRadialGradient(sx, sy, o.k * R, sx, sy, Math.max(o.half, o.k + .1) * R); q.addColorStop(0, '#b3a58f'); q.addColorStop(.3, '#e6dfcd'); q.addColorStop(1, '#fdfbf0'); x.fillStyle = q; x.fillRect(-R, -R, R * 2, R * 2); x.restore(); }
    for (const [a1, b1, c1, d1, e1] of [[-.3, -.32, .34, .27, .3], [.28, -.24, .24, .22, 0], [.5, .06, .17, .24, .2], [-.52, .1, .2, .34, -.2], [-.16, .34, .28, .16, .3], [.2, .02, .16, .16, 0]]) { x.save(); x.translate(a1 * R, b1 * R); x.rotate(e1); x.scale(c1 * 1.35, d1 * 1.35); const m = x.createRadialGradient(0, 0, 0, 0, 0, R), c = `rgba(40,40,60,${lit ? .2 : .24})`; m.addColorStop(0, c); m.addColorStop(.5, c); m.addColorStop(1, 'rgba(40,40,60,0)'); x.fillStyle = m; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); x.restore(); }
    const v = x.createRadialGradient(-R * .1, -R * .15, R * .3, 0, 0, R); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,8,20,.28)'); x.fillStyle = v; x.fillRect(-R, -R, R * 2, R * 2); x.restore();
  }
  function draw(x, w, h, d, r) {
    const small = w < 640, G = { w, h, small, hy: Math.round(h * .74) }, o = S.sky(r, t), hi = o.hi, alt = o.alt, dir = M.dirOf(o), shita = alt < S.RIM, R = Math.min(h * .19, w * .15), hy = G.hy, cx = w * (small ? .42 : .46);
    const f = hi > 0 ? [YU, HIRU, Math.min(1, hi / 9)] : [YU, YORU, Math.min(1, -hi / 14)], kage = r.sun ? .4 * Math.max(0, o.area - .3) : 0, sky = [0, 1, 2].map((k) => mix(mix(f[0][k], f[1][k], f[2]), [24, 34, 60], hi > 0 ? kage : 0));
    const g = x.createLinearGradient(0, 0, 0, hy); [0, .55, 1].forEach((p, k) => g.addColorStop(p, rgb(sky[k]))); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const yoru = Math.max(0, Math.min(1, -(hi + 4) / 9)), tsukiyo = r.sun || shita ? 0 : 1 - o.area;                                                // 満月の夜は星が少なく、皆既の間は増える
    if (yoru) { const q = M.rnd(r.jd & 0xffff); q(); for (let k = 0; k < w * hy / 700; k++) { const a = q() * w, b = Math.pow(q(), 1.15) * hy, z = q(), s = z > .985 ? 1.9 : z > .9 ? 1.25 : .7, c = q() > .8; if (z < .72 * tsukiyo) continue; x.fillStyle = `rgba(${c ? '255,226,190' : '226,236,255'},${(yoru * (.35 + z * .6) * (1 - b / hy * .55) * (1 - .45 * tsukiyo)).toFixed(2)})`; x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); } }
    /* 高さ 13° までは地平線からの高さに合わせて上下し、それより上は同じ所に描く。地平線に掛かる時は、下を海か山が隠す */
    const cy = hy - R * .2 - (hy - R * .2 - h * .36) * Math.min(1, Math.max(0, alt + .85) / 14); if (!shita) { if (r.sun) taiyo(x, cx, cy, R, o, sky); else tsuki(x, cx, cy, R, o); }
    const umi = shita ? null : [cx, r.sun ? 'rgba(255,240,200,.55)' : o.area > .98 ? 'rgba(216,130,92,.4)' : 'rgba(240,240,226,.7)'], key = [dir, w, h, umi && umi[1]].join();
    if (!back || back.key !== key) { const c = document.createElement('canvas'); c.width = w * d; c.height = h * d; const q = c.getContext('2d'); q.scale(d, d); M.draw(q, G, dir, null); let u = null; if (umi && dir === 's') { u = document.createElement('canvas'); u.width = c.width; u.height = c.height; const z = u.getContext('2d'); z.scale(d, d); M.draw(z, G, dir, umi); } back = { c, u, key }; }
    const T = document.createElement('canvas'); T.width = back.c.width; T.height = back.c.height; const q = T.getContext('2d'), kura = (hi > 0 ? 0 : (.3 + .4 * Math.min(1, -hi / 12)) * (1 - .22 * tsukiyo)); q.drawImage(back.c, 0, 0); q.globalCompositeOperation = 'source-atop';
    if (hi < 9) { q.fillStyle = hi > 0 ? `rgba(196,96,44,${(.2 * (1 - hi / 9)).toFixed(3)})` : `rgba(8,12,32,${kura.toFixed(3)})`; q.fillRect(0, 0, T.width, T.height); } if (kage && hi > 0) { q.fillStyle = `rgba(20,28,52,${kage.toFixed(3)})`; q.fillRect(0, 0, T.width, T.height); }
    if (back.u) { q.globalAlpha = .55; q.drawImage(back.u, 0, 0); q.globalAlpha = 1; q.fillStyle = `rgba(8,12,32,${(kura * .5).toFixed(3)})`; q.fillRect(0, 0, T.width, T.height); }
    x.drawImage(T, 0, 0, w, h);
    if (yoru && dir !== 's') { const p = M.rnd(41); p(); for (let k = 0; k < (small ? 8 : 16); k++) { const a = p() * w, b = hy + (h - hy) * (.16 + p() * .6), s = 1 + (b - hy) / (h - hy) * 2.2, l = x.createRadialGradient(a, b, 0, a, b, s * 7); l.addColorStop(0, 'rgba(255,190,96,.75)'); l.addColorStop(.25, 'rgba(255,160,70,.28)'); l.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = l; x.fillRect(a - s * 7, b - s * 7, s * 14, s * 14); } }
    if (o.mag && !shita) {                                                 // 隠している物の円: 日食は月、月食は地球の影
      const ux = -Math.sin(o.v * RAD), uy = -Math.cos(o.v * RAD), a = cx + ux * o.gap * R, b = cy + uy * o.gap * R; x.save(); x.beginPath(); x.rect(0, 0, w, hy); if (r.sun) x.arc(cx, cy, R + 1, 0, 7); x.clip('evenodd'); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.5; x.setLineDash([5, 6]); x.beginPath(); x.arc(a, b, o.k * R, 0, 7); x.stroke(); x.restore();
      const sz = small ? 14 : 16; if (r.sun) { const n = o.k * R + sz * .9; let my = b + uy * n + sz * .36, mx = a + ux * n; if (my < sz * 1.3 || my > hy - 5) { my = Math.max(sz * 1.4, Math.min(hy - 6, b)); mx = a + (ux < 0 ? -1 : 1) * (o.k * R + sz); } say(x, '月', Math.max(sz, Math.min(w * .78, mx)), my, sz, 'center', '#fff', 'rgba(20,40,70,.75)'); }
      else { const lx = Math.min(cx + R * 1.5, w * (small ? .66 : .74)), q2 = Math.sqrt(Math.max(0, (o.k * R) ** 2 - (lx - a) ** 2)), up = [b - q2, b + q2].filter((v) => v > (small ? 74 : 100) && v < hy - 16 && Math.hypot(lx + sz * 2 - cx, v - cy) > R * 1.25)[0]; if (q2 && up) say(x, '地球の影', lx, up - 6, sz, 'left', '#fff', 'rgba(10,14,36,.8)'); }
    }
    if (shita) {                                                           // 地平線の下
      const q2 = small ? 15 : 19, y = hy + (h - hy) * .6, s = R * .36, c = r.sun ? '#ffd98a' : '#e4e8f4'; x.save(); x.fillStyle = 'rgba(6,9,24,.6)'; x.beginPath(); x.arc(cx, y, s * 1.04, 0, 7); x.fill(); x.strokeStyle = c; x.lineWidth = 2; x.setLineDash([4, 4]); x.beginPath(); x.arc(cx, y, s, 0, 7); x.stroke(); x.restore(); say(x, r.sun ? '太陽' : '月', cx, y + q2 * .36, q2, 'center', c, 'rgba(6,9,24,.8)');
      x.strokeStyle = c; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx, hy + 2); x.lineTo(cx, y - s); x.stroke(); say(x, `地平線の下${Math.max(1, Math.round(-alt))}°`, cx + 12, hy - 10, q2, 'left', '#fff', 'rgba(6,9,24,.85)');
    }
    /* 記事の字と、天気の字 */
    const z = Math.min(small ? 40 : 62, (h * .92 - 12) / (r.dai.length * 1.08 + .3)) * (r.kiji ? 1 : .7), tx = w - z * .85; tate(x, r.dai, tx, h * .045, z, '#fff'); const ten = r.id === 'M51' ? '天晴' : r.ten.replace('のち', ''); if (ten) tate(x, r.ten.includes('のち') ? r.ten : ten, tx - z * .5 - z * .42, h * .05, z * .46, 'rgba(255,255,255,.92)');
    x.save(); x.shadowColor = 'rgba(8,16,44,.75)'; x.shadowBlur = 10; say(x, '鎌倉', small ? 14 : 28, small ? 34 : 54, small ? 25 : 38, 'left', '#fff', null, MIN); x.restore(); say(x, `${S.way(o.az)}の空　${S.clock(r, t)}`, small ? 15 : 30, small ? 55 : 82, small ? 13 : 16, 'left', '#fff', 'rgba(8,16,44,.5)');
  }
  function paint() { const w = scene.clientWidth, h = scene.clientHeight, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; const x = cv.getContext('2d'); x.scale(d, d); draw(x, w, h, d, L[i]); }

  /* ---- 時刻。欠けた件だけ、始めから終わりまで動かせる ---- */
  function keika() {
    const r = L[i], j = r.j, s = $('keika'), w = s.clientWidth, on = j.kind === 'kaketa', R = 17, n = w > 320 ? 9 : 7; if (on) delete $('jikan').dataset.off; else $('jikan').dataset.off = ''; s.replaceChildren(); if (!on) return;
    s.setAttribute('viewBox', `0 0 ${w} 44`); const q = $('toki'); q.min = Math.floor(j.start); q.max = Math.ceil(j.end); q.value = Math.round(t);
    for (let k = 0; k < n; k++) { const v = j.start + (j.end - j.start) * k / (n - 1), o = S.sky(r, v), g = el('g', { transform: `translate(${(R + 2 + (w - R * 2 - 4) * k / (n - 1)).toFixed(1)} 21)`, opacity: o.alt > S.RIM ? 1 : .28 }, s); el('circle', { r: R, fill: r.sun ? '#2d6f92' : o.mag >= 1 ? DO : '#5a4f58' }, g); const p = kake(o, R); if (p) el('path', { d: p, fill: r.sun ? HI : '#c9c6ba' }, g); el('circle', { r: R, fill: 'none', stroke: '#6b6350', 'stroke-width': 1 }, g); }
    ima();
  }
  const ima = () => { const r = L[i], o = S.sky(r, t); $('ima').textContent = `${S.clock(r, t)}　${o.alt < S.RIM ? '地平線の下' : o.mag >= 1 && !r.sun ? '皆既' : `食分${o.mag.toFixed(2)}`}`; };
  $('toki').addEventListener('input', (e) => { t = +e.target.value; paint(); ima(); });

  /* ---- 字 ---- */
  const dai = (r, q) => q.length > 1 ? [q[0], tag('b', '', q[1]), q[2]].filter(Boolean) : [tag('b', '', q[0])];
  function text() {
    const r = L[i], q = S.words(r); $('date').textContent = r.kiji ? r.wareki : S.west(r.iso); $('west').textContent = r.kiji ? [S.west(r.iso), r.kan, r.sun ? '日食' : '月食'].filter(Boolean).join('　') : '日食';
    $('kiroku').replaceChildren(tag('b', '', q.kiroku[0]), ...(q.kiroku[1] ? [tag('span', '', '天気: ' + q.kiroku[1])] : [])); $('ans').replaceChildren(...dai(r, q.ans)); $('sub').textContent = [q.chu && q.chu + '。', q.sub].filter(Boolean).join('');
    const c = S.chigai(r), koma = () => { const a = tag('a', '', r.id === 'M23' || r.id === 'M24' ? '国史大系' : '吉川本'); a.href = 'https://dl.ndl.go.jp/pid/' + r.koma; return a; };
    $('ji').replaceChildren(...(r.kiji ? [koma(), tag('b', '', r.honbun), ...(r.kokushi ? [tag('span', 'k', '国史大系'), tag('b', '', r.kokushi)] : [])] : ['吾妻鏡に、この日の日食の記事は見つからない。']));
    cv.setAttribute('aria-label', `${S.west(r.base)}の鎌倉の空。${q.ans.join('')}。${q.sub}`); $('prev').disabled = i <= 0; $('next').disabled = i >= L.length - 1;
    SoraLink.set('azumakagami', '?d=' + r.iso, S, r); return c;
  }
  const link = () => `${location.origin}${location.pathname}?d=${L[i].iso}`;
  function show() { paint(); text(); keika(); }
  function go(k) { i = k; t = L[k].j.at; press(); show(); $('msg').textContent = ''; if (window.yzUsed) window.yzUsed(); try { history.replaceState(null, '', link()); } catch (e) { /* 枠の中で開いた時 */ } }
  $('prev').addEventListener('click', () => go(i - 1)); $('next').addEventListener('click', () => go(i + 1));
  for (const b of $('fuda').children) b.addEventListener('click', () => go(S.parse(b.dataset.d)));
  $('copy').addEventListener('click', async () => { const r = L[i], q = S.words(r), w = r.kiji ? `吾妻鏡の${r.sun ? '日食' : '月食'}の記事。${r.wareki}（${S.west(r.iso)}）。記事は${q.kiroku[0]}、鎌倉の空の計算は${q.ans.join('')}。` : `吾妻鏡に記事が見つからない日食。${S.west(r.iso)}、鎌倉で${q.ans.join('')}。`; try { await navigator.clipboard.writeText(w + '\n' + link()); $('msg').textContent = 'リンクをコピーしました'; } catch (e) { $('msg').textContent = 'コピーできませんでした。リンク: ' + link(); } });

  /* ---- 数と、下の表 ---- */
  for (const e of document.querySelectorAll('[data-n]')) e.textContent = S.KAZU[e.dataset.n];
  [['S16'], ['M26'], ['M30'], ['S5'], ['M46']].forEach(([id], k) => $('hanrei').children[k].prepend(marker(L.find((r) => r.id === id), 11)));
  const hi = (r, ji, ...ato) => { const a = tag('a', '', ji); a.href = '?d=' + r.iso; a.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(r.i); $('sora').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }); }); const h = tag('th', '', a, ...ato); h.scope = 'row'; return h; }, by = (id) => L.find((r) => r.id === id), sei = (r) => tag('span', 'sei', tag('span', '', S.west(r.iso)), tag('span', '', r.sun ? '日食' : '月食'));
  const AWA = L.filter((r) => r.awa === '合わない' && !r.tsui).sort((a, b) => (b.id === 'M51') - (a.id === 'M51') || a.i - b.i);
  $('awanai').append(...AWA.map((r) => { const c = S.chigai(r); return tag('tr', '', hi(r, r.wareki, sei(r)), tag('td', '', c[0]), tag('td', '', c[1])); }));
  $('harete').append(...L.filter((r) => r.ku === '見えず' && r.hare).map((r) => { const q = S.words(r); return tag('tr', '', hi(r, r.wareki, sei(r)), tag('td', 'gen', `${r.ten}　${r.dai}`), tag('td', '', q.ans.join('') + (r.j.kind === 'kaketa' ? `。${S.han(r, r.j.a, r.j.z)}` : ''))); }));
  $('nakatta').append(...L.filter((r) => !r.kiji).map((r) => tag('tr', '', hi(r, S.west(r.iso)), tag('td', '', S.clock(r, r.j.at)), tag('td', '', r.j.mag.toFixed(2)), tag('td', '', r.j.rising || r.j.setting ? `${Math.max(0, Math.round(S.sky(r, r.j.at).alt))}°（${r.j.rising ? '欠けて昇る' : '欠けて沈む'}）` : `${Math.round(S.sky(r, r.j.at).alt)}°`))));
  { const r = by('S追'); $('g-yoshi').textContent = r.honbun; $('g-koku').textContent = r.kokushi; $('g-kei').textContent = `日食。${S.chigai(r)[1]}`; $('g-link').addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(r.i); $('sora').scrollIntoView({ block: 'start' }); }); }
  /* 国立天文台「日月食等データベース」の各地予報（2026-12-30 に取得。鎌倉の座標、ΔT は S2020）。日本標準時に 18.2 分を足した地方時 */
  const NAO = { '1207-08-09': ['21:47', '0.566'], '1210-12-18': ['7:49', '0.909'], '1214-09-20': ['1:43', '0.270'], '1214-10-05': ['14:05', '0.618'], '1215-09-09': ['1:44', '1.607'], '1223-09-26': ['13:11', '0.836'], '1226-08-09': ['19:27', '1.883'], '1227-07-15': ['8:23', '0.114'], '1237-12-19': ['14:13', '0.876'], '1241-10-21': ['21:50', '0.699'], '1244-02-25': ['18:56', '1.817'], '1245-07-25': ['17:41', '0.892'], '1258-11-12': ['3:22', '1.609'], '1263-02-24': ['3:18', '0.541'], '1265-01-19': ['9:39', '0.674'] }, hm = (n) => `${Math.floor(((n % 1440) + 1440) % 1440 / 60)}:${String(Math.floor(((n % 60) + 60) % 60)).padStart(2, '0')}`;
  $('kurabe').append(...Object.entries(NAO).map(([d, v]) => { const r = L.find((r) => r.iso === d), c = (a, b) => tag('td', '', tag('span', '', a), tag('span', '', '食分 ' + b)), h = hi(r, S.west(d)); h.append(tag('span', 'sei', r.sun ? '日食' : '月食')); return tag('tr', '', h, c(hm(Math.round(r.j.at)), r.j.mag.toFixed(3)), c(v[0], v[1])); }));
  $('ichiran').append(...S.X.map((r) => { const q = S.words(r); return tag('tr', '', hi(r, r.wareki, sei(r), SoraLink.row(S.west(r.iso), 'azumakagami', '?d=' + r.iso, S, r)), tag('td', '', q.kiroku[0], ...(q.kiroku[1] ? [tag('span', 'sei2', `（${q.kiroku[1]}）`)] : [])), tag('td', '', r.j.kind === 'kaketa' ? `${r.j.full ? '皆既、' : ''}食分${r.j.mag.toFixed(2)}` : q.ans.join('')), tag('td', 'gen', r.honbun)); }));

  let last = ''; new ResizeObserver(() => { const w = [scene.clientWidth, scene.clientHeight, $('hyo').clientWidth, narrow.matches].join(); if (w === last || scene.clientWidth < 200) return; last = w; bands(); show(); }).observe(document.querySelector('main')); text();
})();
