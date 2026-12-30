'use strict';
/* 画面。計算と字は sora.js、都の絵は miyako.js、記事は kiji.js。日付は URL の ?d=（ユリウス暦） */
(function () {
  const S = window.AnohiRikkokushi, M = window.AnohiMiyako, { el } = window.AnohiShokuE, $ = (id) => document.getElementById(id), RAD = Math.PI / 180, L = S.L;
  const scene = $('scene'), cv = $('paint'), still = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width:980px)');
  const SHU = '#c23a1e', HI = '#f6b42c', FONT = getComputedStyle(document.body).fontFamily, MIN = getComputedStyle($('mincho')).fontFamily;
  const tag = (n, c, ...k) => { const e = document.createElement(n); if (c) e.className = c; e.append(...k); return e; }, svg = (at, p) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const a in at) e.setAttribute(a, at[a]); if (p) p.append(e); return e; };
  let i = S.parse(new URLSearchParams(location.search).get('d'));

  /* ---- 印。欠けた太陽は食分のとおり、夜は黒い丸、昼だが欠けない日は丸い太陽、食の無い日は点線の丸、記事の無い日は線だけの太陽 ---- */
  let no = 0;
  /** 円（中心 0,0 半径 r）から、月に隠れた所を除いた形 */
  function kake(o, r) {
    const d = o.gap * r, q = o.k * r; if ((1 + o.k - o.gap) / 2 < .003) return `M${-r} 0a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
    const ux = -Math.sin(o.v * RAD), uy = -Math.cos(o.v * RAD), a = (d * d + r * r - q * q) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a)), n = (v) => v.toFixed(2), p = [a * ux - h * uy, a * uy + h * ux], s = [a * ux + h * uy, a * uy - h * ux];
    return `M${n(p[0])} ${n(p[1])}A${r} ${r} 0 ${a > 0 ? 1 : 0} 1 ${n(s[0])} ${n(s[1])}A${n(q)} ${n(q)} 0 ${a > d ? 1 : 0} 0 ${n(p[0])} ${n(p[1])}z`;
  }
  function mark(g, r, R) {
    const j = r.j, full = { gap: 9, k: 1 }, thin = R < 7;
    if (j.kind === 'kaketa') { const o = S.sky(r, j.at), d = kake(o, R); if (r.kiji) { el('circle', { r: R - .4, fill: 'rgba(16,58,86,.45)', stroke: '#fff', 'stroke-width': thin ? .6 : 1 }, g); el('path', { d, fill: HI }, g); } else { el('circle', { r: R - .6, fill: 'none', stroke: '#fff', 'stroke-width': thin ? 1 : 1.2, 'stroke-dasharray': thin ? 'none' : '2 2.4' }, g); if (!thin) el('path', { d: kake(o, R - .6), fill: 'none', stroke: '#fff', 'stroke-width': 1.8 }, g); } }
    else if (j.kind === 'yoru') el('circle', { r: R - .5, fill: '#07090f', stroke: '#aab4cf', 'stroke-width': thin ? .7 : 1.3 }, g);
    else if (j.kind === 'hiru') el('path', { d: kake(full, R), fill: HI }, g);
    else el('circle', { r: R - 1, fill: 'none', stroke: '#fff', 'stroke-width': thin ? 1.2 : 2, 'stroke-dasharray': thin ? '1.6 1.4' : '4 3.4' }, g);
  }
  const ue = (r) => r.j.kind === 'kaketa', [X0, X1] = [792, 888];
  /** 年の帯の並べ方。横は日付、重なる時は帯から離れる方へずらす */
  function narabe(w, d) { const px = (y) => d / 2 + 1 + (y - X0) / (X1 - X0) * (w - d - 2), last = { true: [], false: [] }; return { px, P: L.map((r) => { const x = px(r.x), T = last[ue(r)]; let k = 0; while (T[k] != null && x - T[k] < d) k++; T[k] = x; return { x, k }; }), up: last.true.length, down: last.false.length }; }
  const label = (r) => `${S.west(r.iso)}、${r.kiji ? `${r.s0.name}、${r.wareki}` : '記事はない'}。${S.words(r).ans.join('')}`;
  /** 帯の全体の絵。d は印の間かく、box は印を置く所。書の名前と年を軸に書く */
  let OBI = null;
  function obi(box, d, jiku, yohaku) {
    const w = box.clientWidth, IRO = ['#9c4a35', '#4a7f79', '#8a6a9a', '#7d7a3a'], { px, P, up, down } = narabe(w, d), y0 = up * d + yohaku, nen = jiku < 24 ? 16 : 0, h = Math.ceil(y0 + jiku + down * d + yohaku) + nen, s = svg({ width: w, height: h, viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true' }), pos = P.map((p, k) => [p.x, ue(L[k]) ? y0 - (p.k + .5) * d - 2 : y0 + jiku + (p.k + .5) * d + 2]);
    box.style.height = h + 'px'; $('hyo').style.setProperty('--y0', y0 + 'px'); $('hyo').style.setProperty('--y1', y0 + jiku + 'px');
    el('rect', { x: 0, y: y0, width: w, height: jiku, fill: '#4a4d5a' }, s); const small = jiku < 24, fs = small ? 13 : 14;
    S.SHO.forEach((m, k) => { const a = k ? px(S.year(m.from)) : 0, b = k === 3 ? w : px(S.year(m.to)); el('rect', { x: a, y: y0, width: b - a - 1, height: jiku, fill: IRO[k] }, s); const nm = [m.name, m.tan].find((t) => t.length * fs + 6 <= b - a); if (nm) el('text', { x: (a + b) / 2, y: y0 + jiku / 2 + fs * .36, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 700, fill: '#fff' }, s, nm); });
    for (let y = 800; y <= 880; y += 10) { const x = px(y); el('path', { d: `M${x} 0V${y0}M${x} ${y0 + jiku}V${h - nen}`, stroke: 'rgba(255,255,255,.2)', 'stroke-width': 1 }, s); if (small && y % 20 === 0) el('text', { x, y: h - 4, 'text-anchor': 'middle', 'font-size': 13, fill: '#d5daea' }, s, y === 800 ? '800年' : y); }
    el('path', { class: 'hari', stroke: SHU, 'stroke-width': small ? 2 : 3 }, s); box.replaceChildren(s); return { s, pos, w, h, y0, y1: y0 + jiku, d };
  }
  const B = [];
  function bands() {
    B.length = 0; const nar = narrow.matches; $('obi').className = nar ? 'obi naz' : 'obi'; $('narabi').hidden = !nar; $('nen').replaceChildren();
    if (nar) {
      OBI = obi($('obi'), Math.max(8.4, Math.min(16, $('obi').clientWidth / 38)), 18, 5); OBI.pos.forEach(([x, y], k) => mark(el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, OBI.s), L[k], OBI.d / 2 - .4)); el('circle', { class: 'maru', r: OBI.d / 2 + 2.5, fill: 'none', stroke: SHU, 'stroke-width': 2.5 }, OBI.s);
      $('retsu').replaceChildren(...L.map((r, k) => button(r, k, 17)));
    } else { OBI = obi($('obi'), Math.max(24, Math.min(27, $('obi').clientWidth / 34)), 26, 6); OBI.pos.forEach(([x, y], k) => { const b = button(L[k], k, OBI.d / 2 - 2); b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = b.style.height = OBI.d + 'px'; $('obi').append(b); }); }
    const N = narabe(OBI.w, OBI.d).px; if (!nar) for (let y = 800; y <= 880; y += 10) { const s = tag('span', '', y + (y === 800 ? '年' : '')); s.style.left = N(y) + 'px'; $('nen').append(s); }
    press(false);
  }
  function button(r, k, R) {
    const b = tag('button', ue(r) ? 'in ue' : 'in shita'), s = svg({ width: R * 2 + 2, height: R * 2 + 2, viewBox: `${-R - 1} ${-R - 1} ${R * 2 + 2} ${R * 2 + 2}`, 'aria-hidden': 'true' }, b); mark(el('g', {}, s), r, R); b.type = 'button'; b.setAttribute('aria-label', label(r)); b.append(tag('span', 'yy', narrow.matches ? String(r.y) : `${r.y}年`)); b.addEventListener('click', () => go(k)); return (B[k] = b);
  }
  function press(smooth) {
    B.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === i)); b.tabIndex = k === i ? 0 : -1; }); const [x, y] = OBI.pos[i], u = ue(L[i]);
    OBI.s.querySelector('.hari').setAttribute('d', u ? `M${x} ${y + OBI.d / 2 + 1}V${OBI.y0}` : `M${x} ${OBI.y1}V${y - OBI.d / 2 - 1}`); const c = OBI.s.querySelector('.maru'); if (c) { c.setAttribute('cx', x); c.setAttribute('cy', y); }
    if (narrow.matches) { const n = $('narabi'), b = B[i]; n.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - n.clientWidth / 2, behavior: smooth && !still.matches ? 'smooth' : 'auto' }); }
  }
  /* 狭い画面の帯は、指でなぞった所に近い件を選ぶ */
  const pick = (e) => { const r = $('obi').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = 0, m = 1e9; OBI.pos.forEach((p, k) => { const side = y < (OBI.y0 + OBI.y1) / 2 === ue(L[k]) ? 0 : 60, d = Math.hypot(p[0] - x, (p[1] - y) * .6) + side; if (d < m) { m = d; b = k; } }); if (b !== i) go(b, false); };
  let naz = false; $('obi').addEventListener('pointerdown', (e) => { if (!narrow.matches) return; naz = true; try { $('obi').setPointerCapture(e.pointerId); } catch (x) { /* 指が離れた後 */ } pick(e); }); $('obi').addEventListener('pointermove', (e) => { if (naz) pick(e); }); for (const n of ['pointerup', 'pointercancel']) $('obi').addEventListener(n, () => { naz = false; });
  document.querySelector('.hyo').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || !e.target.closest('.in')) return; e.preventDefault(); if (L[i + d]) { go(i + d); B[i].focus({ preventScroll: true }); } });

  /* ---- 空の絵 ---- */
  const mix = (a, b, f) => a.map((v, k) => Math.round(v + (b[k] - v) * f)), rgb = (c, a) => a == null ? `rgb(${c.join(',')})` : `rgba(${c.join(',')},${a})`;
  const HIRU = [[31, 98, 140], [94, 160, 186], [219, 232, 214]], YU = [[45, 62, 104], [166, 112, 112], [246, 176, 104]], YORU = [[7, 10, 26], [17, 25, 54], [44, 58, 96]];
  const say = (x, s, a, b, sz, al, col, back, f) => { x.font = `700 ${sz}px ${f || FONT}`; x.textAlign = al; if (back) { x.strokeStyle = back; x.lineWidth = sz * .2; x.lineJoin = 'round'; x.strokeText(s, a, b); } x.fillStyle = col; x.fillText(s, a, b); };
  let back = null;
  function tate(x, s, a, b, sz, col, shadow) { x.save(); if (shadow) { x.shadowColor = shadow; x.shadowBlur = sz * .35; } [...s].forEach((c, k) => say(x, c, a, b + sz * (.86 + k * 1.1), sz, 'center', col, null, MIN)); x.restore(); }
  function draw(x, w, h, d, r) {
    const small = w < 640, G = { w, h, small, hy: Math.round(h * .7) }, o = S.sky(r, r.j.at), alt = o.alt, dir = M.dirOf(o), kind = r.j.kind, R = Math.min(h * .2, w * .16), hy = G.hy, cx = w * (small ? .43 : .47);
    const f = alt > 0 ? [YU, HIRU, Math.min(1, alt / 9)] : [YU, YORU, Math.min(1, -alt / 14)], kage = .4 * Math.max(0, o.area - .3), sky = [0, 1, 2].map((k) => mix(mix(f[0][k], f[1][k], f[2]), [24, 34, 60], alt > 0 ? kage : 0));
    const g = x.createLinearGradient(0, 0, 0, hy); [0, .55, 1].forEach((p, k) => g.addColorStop(p, rgb(sky[k]))); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const yoru = Math.max(0, Math.min(1, -(alt + 4) / 9));
    if (yoru) { const q = M.rnd(r.day / 86400000 & 0xffff); q(); for (let k = 0; k < w * hy / 900; k++) { const a = q() * w, b = Math.pow(q(), 1.15) * hy, z = q(), s = z > .985 ? 1.9 : z > .9 ? 1.25 : .7; x.fillStyle = `rgba(${q() > .8 ? '255,226,190' : '226,236,255'},${(yoru * (.35 + z * .6) * (1 - b / hy * .55)).toFixed(2)})`; x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); } }
    /* 太陽。日の出と日の入りの時は、山の端に掛けて描く（山は絵）。山と重なる所は、後から点線で書く */
    const cy = alt < 1 ? hy - h * .12 - R * .3 : h * .32, sun = (kind !== 'yoru'), low = alt < 1, kaketa = kind === 'kaketa', ux = -Math.sin(o.v * RAD), uy = -Math.cos(o.v * RAD);
    if (sun) {
      const l = x.createRadialGradient(cx, cy, R * .8, cx, cy, R * 2.6); l.addColorStop(0, `rgba(255,244,208,${(.85 - .5 * o.area).toFixed(2)})`); l.addColorStop(.3, 'rgba(255,240,200,.24)'); l.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = l; x.fillRect(cx - R * 2.6, cy - R * 2.6, R * 5.2, R * 5.2);
      x.save(); x.translate(cx, cy); if (kaketa) { x.fillStyle = rgb(mix(sky[0], sky[1], .45)); x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); } x.fillStyle = '#fff5cf'; x.shadowColor = '#ffe9a8'; x.shadowBlur = R * .16; x.fill(new Path2D(kake(o, R))); x.restore();
    }
    if (!back || back.w !== w || back.h !== h || back.key !== r.m0.id + dir + r.y) { const c = document.createElement('canvas'); c.width = w * d; c.height = h * d; const q = c.getContext('2d'); q.scale(d, d); M.draw(q, G, r.m0.id, dir, r.y); back = { c, w, h, key: r.m0.id + dir + r.y }; }
    const t = document.createElement('canvas'); t.width = back.c.width; t.height = back.c.height; const q = t.getContext('2d'); q.drawImage(back.c, 0, 0); q.globalCompositeOperation = 'source-atop';
    if (alt < 9) { q.fillStyle = alt > 0 ? `rgba(196,96,44,${(.2 * (1 - alt / 9)).toFixed(3)})` : `rgba(8,12,32,${(.3 + .37 * Math.min(1, -alt / 12)).toFixed(3)})`; q.fillRect(0, 0, t.width, t.height); } if (kage && alt > 0) { q.fillStyle = `rgba(20,28,52,${kage.toFixed(3)})`; q.fillRect(0, 0, t.width, t.height); }
    x.drawImage(t, 0, 0, w, h);
    if (yoru) { const p = M.rnd(41 + r.m0.id.length); p(); for (let k = 0; k < (small ? 9 : 18); k++) { const a = p() * w, b = hy + (h - hy) * (.12 + p() * .6), s = 1 + (b - hy) / (h - hy) * 2.2, l = x.createRadialGradient(a, b, 0, a, b, s * 7); l.addColorStop(0, 'rgba(255,190,96,.75)'); l.addColorStop(.25, 'rgba(255,160,70,.28)'); l.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = l; x.fillRect(a - s * 7, b - s * 7, s * 14, s * 14); } }
    if (sun && low) { x.save(); x.strokeStyle = 'rgba(255,248,220,.9)'; x.lineWidth = 1.6; x.setLineDash([4, 4]); x.beginPath(); x.rect(0, cy, w, h); x.clip(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.restore(); }
    if (kaketa) {                                                          // 月の円と、欠けた長さ
      const a = 1 - 2 * o.mag, P = (k) => [cx + ux * R * k, cy + uy * R * k]; x.save(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 1.6; x.setLineDash([5, 5]); x.beginPath(); x.arc(cx + ux * o.gap * R, cy + uy * o.gap * R, o.k * R, 0, 7); x.stroke(); x.restore();
      if (o.mag > .1) { for (const [col, lw] of [['#fff', 7], [SHU, 4]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(...P(a)); x.lineTo(...P(1)); x.stroke(); } }
      const sz = small ? 15 : 18, off = o.gap * R + o.k * R + sz * .9; let mx = cx + ux * off, my = cy + uy * off + sz * .36; if (my < sz * 1.2 || my > hy - 4) { mx = cx + ux * o.gap * R + (ux < 0 ? -1 : 1) * (o.k * R + sz); my = Math.max(sz * 1.3, Math.min(hy - 6, cy + uy * o.gap * R)); } mx = Math.max(sz, Math.min(w * (r.kiji ? .8 : .95), mx)); say(x, '月', mx, my, sz, 'center', '#fff', 'rgba(20,40,70,.75)');
    }
    if (kind === 'yoru') {                                                 // 地平線の下の太陽
      const q2 = small ? 15 : 19, y = hy + (h - hy) * .54, s = R * .42; x.save(); x.fillStyle = 'rgba(6,9,24,.55)'; x.beginPath(); x.arc(cx, y, s * 1.02, 0, 7); x.fill(); x.strokeStyle = '#ffd98a'; x.lineWidth = 2; x.setLineDash([4, 4]); x.beginPath(); x.arc(cx, y, s, 0, 7); x.stroke(); x.restore(); say(x, '太陽', cx, y + q2 * .36, q2, 'center', '#ffd98a', 'rgba(6,9,24,.8)');
      x.strokeStyle = '#ffd98a'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx, hy + 2); x.lineTo(cx, y - s); x.stroke(); say(x, `地平線の下${Math.max(1, Math.round(-alt))}°`, cx + (small ? 8 : 12), hy + (y - s - hy) * .5 + q2 * .4, q2, 'left', '#ffe9bd', 'rgba(6,9,24,.85)');
    }
    /* 記事の字と、都の名前 */
    const z = small ? Math.min(38, h * .125) : Math.min(62, h * .135); if (r.kiji) tate(x, /日有?蝕(之|無光)?/.exec(r.honbun)[0], w * (small ? .885 : .86), h * .05, z, '#fff', 'rgba(8,16,44,.75)'); else tate(x, '記事なし', w * (small ? .9 : .87), h * .05, z * .56, 'rgba(255,255,255,.92)', 'rgba(8,16,44,.75)');
    const ms = small ? 25 : 40; x.save(); x.shadowColor = 'rgba(8,16,44,.75)'; x.shadowBlur = 10; say(x, r.m0.name, small ? 14 : 28, small ? 34 : 56, ms, 'left', '#fff', null, MIN); x.restore(); say(x, r.m0.ima, small ? 15 : 30, small ? 54 : 82, small ? 13 : 15, 'left', '#fff', 'rgba(8,16,44,.45)');
    x.fillStyle = 'rgba(0,0,0,0)';
  }
  function paint() { const w = scene.clientWidth, h = scene.clientHeight, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; const x = cv.getContext('2d'); x.scale(d, d); draw(x, w, h, d, L[i]); }

  /* ---- 欠け始めから終わりまでの 5 つの太陽 ---- */
  function keika() {
    const r = L[i], j = r.j, s = $('keika'), w = s.clientWidth, R = Math.min(20, w * .055), n = 5; s.replaceChildren(); s.setAttribute('viewBox', `0 0 ${w} 74`); if (j.kind !== 'kaketa') return;
    const A = Math.max(j.start, j.rise), Z = Math.min(j.end, j.set), T = [A, (A + j.at) / 2, j.at, (j.at + Z) / 2, Z], one = j.at - A < 2 || Z - j.at < 2, U = one ? [A, A + (Z - A) / 3, A + (Z - A) * 2 / 3, Z] : T;
    U.forEach((t, k) => { const x = R + 2 + (w - R * 2 - 4) * k / (U.length - 1), g = el('g', { transform: `translate(${x.toFixed(1)} ${R + 3})` }, s); el('circle', { r: R, fill: '#2d6f92' }, g); el('path', { d: kake(S.sky(r, t), R), fill: HI }, g); const end = k === 0 || k === U.length - 1, top = Math.abs(t - j.at) < .01; if (top) el('circle', { r: R + 1.5, fill: 'none', stroke: SHU, 'stroke-width': 2.5 }, g);
      if (end || top) { const an = k === 0 ? 'start' : k === U.length - 1 ? 'end' : 'middle', q = k === 0 ? 0 : k === U.length - 1 ? w : x, nm = k === 0 ? (j.rising ? '日の出' : '始め') : k === U.length - 1 ? (j.setting ? '日の入り' : '終わり') : '最大'; el('text', { x: q, y: R * 2 + 19, 'text-anchor': an }, s, nm); el('text', { x: q, y: R * 2 + 34, 'text-anchor': an, class: top ? 'sh' : '' }, s, S.clock(t)); } });
  }
  function text() {
    const r = L[i], q = S.words(r); $('date').textContent = r.kiji ? r.wareki : S.west(r.iso); $('west').textContent = r.kiji ? `${S.west(r.iso)}　${r.kan}` : `${r.s0.name}に記事はない`; $('ji').replaceChildren(...(r.kiji ? [tag('span', '', S.moto(r)), tag('b', '', r.honbun)] : []));
    $('ans').replaceChildren(...(q.ans.length > 1 ? [q.ans[0], tag('b', '', q.ans[1]), q.ans[2]] : q.ans)); $('ans').className = 'ans ' + r.j.kind; $('sub').textContent = q.sub; cv.setAttribute('aria-label', `${S.west(r.iso)}の${r.m0.name}の空。${q.ans.join('')}。${q.sub}。`); $('prev').disabled = i <= 0; $('next').disabled = i >= L.length - 1;
    SoraLink.set('rikkokushi', '?d=' + r.iso, S, r);
  }
  const link = () => `${location.origin}${location.pathname}?d=${L[i].iso}`;
  function show() { paint(); text(); keika(); }
  function go(k, smooth = true) { i = k; press(smooth); show(); $('msg').textContent = ''; if (window.yzUsed) window.yzUsed(); try { history.replaceState(null, '', link()); } catch (e) { /* 枠の中で開いた時 */ } }
  $('prev').addEventListener('click', () => go(i - 1)); $('next').addEventListener('click', () => go(i + 1));
  $('copy').addEventListener('click', async () => { const r = L[i], q = S.words(r), w = `${r.kiji ? `${r.s0.name}の日食の記事。${r.wareki}（${S.west(r.iso)}）` : `${r.s0.name}に記事のない日食。${S.west(r.iso)}`}の${r.m0.name}の空。${q.ans.join('')}。`; try { await navigator.clipboard.writeText(w + '\n' + link()); $('msg').textContent = 'リンクをコピーしました'; } catch (e) { $('msg').textContent = 'コピーできませんでした。リンク: ' + link(); } });

  /* ---- 数と、下の一覧 ---- */
  $('sho').replaceChildren(...S.SHO.map((m, k) => { const g = tag('i', ''); g.style.width = m.kaketa / m.kiji * 100 + '%'; const e = tag('li', `s${k}`, tag('span', 'na', m.name), tag('span', 'ne', m.nen), tag('p', '', '都で欠けた', tag('b', '', String(m.kaketa)), `/ ${m.kiji}件`), tag('span', 'gu', g)); return e; }));
  for (const e of document.querySelectorAll('[data-n]')) e.textContent = S.KAZU[e.dataset.n]; $('n-mienai').textContent = S.KAZU.yoru + S.KAZU.hiru;
  for (const [id, r] of [['l-nai', L.find((r) => r.iso === '846-12-22')], ['l-yoru', L.find((r) => r.j.kind === 'yoru')], ['l-hiru', L.find((r) => r.j.kind === 'hiru')], ['l-nashi', L.find((r) => r.j.kind === 'nashi')]]) mark(el('g', {}, svg({ width: 22, height: 22, viewBox: '-11 -11 22 22', 'aria-hidden': 'true' }, $(id))), r, 10); for (const e of document.querySelectorAll('.kazu li')) e.prepend(e.querySelector('svg'));
  /* 国立天文台「日月食等データベース」の各地予報（2026-12-30 に取得。都の座標、日本標準時、ΔT は S2020） */
  const NAO = { '794-05-04': ['14:58', '0.752'], '795-04-24': ['5:09', '0.529'], '815-09-07': ['11:26', '0.844'], '818-07-07': ['17:27', '0.767'], '829-11-30': ['16:47', '0.098'], '837-12-31': ['16:44', '0.955'], '848-06-05': ['11:51', '0.717'], '855-07-18': ['4:55', '0.230'], '860-10-18': ['14:16', '0.712'], '867-06-06': ['11:44', '0.045'], '867-11-30': null, '873-07-28': ['12:34', '0.896'], '877-11-09': ['8:47', '0.351'] };
  const cell = (a, up) => tag('td', '', ...(a ? [a[0], up, '食分 ' + a[1]].filter(Boolean).map((v) => tag('span', '', v)) : ['見えない']));
  $('kurabe').append(...Object.entries(NAO).map(([d, v]) => { const r = L.find((r) => r.iso === d), j = r.j, n = Math.floor(j.at + 540 - r.m0.lon * 4 + 1e-6), up = j.rising && j.at - j.rise < 1 ? '日の出' : j.setting && j.set - j.at < 1 ? '日の入り' : '', th = tag('th', '', S.west(d)); th.scope = 'row'; return tag('tr', '', th, cell(j.mag ? [`${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`, j.mag.toFixed(3)] : null, up), cell(v, up)); }));
  const WAKE = { yoru: '都は夜', hiru: '昼だが欠けない', nashi: '食がない' };
  $('ichiran').append(...L.map((r, k) => { const a = tag('a', '', S.west(r.iso)); a.href = '?d=' + r.iso; a.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(k, false); document.querySelector('.hyo').scrollIntoView({ block: 'start' }); }); const th = tag('th', '', a, SoraLink.row(S.west(r.iso), 'rikkokushi', '?d=' + r.iso, S, r)); th.scope = 'row'; return tag('tr', '', th, tag('td', '', tag('span', '', r.s0.tan), tag('span', '', r.kiji ? (r.maki ? `巻${r.maki}` : '逸文') : '記事なし')), tag('td', '', r.wareki), tag('td', '', r.j.kind === 'kaketa' ? `食分${r.j.mag.toFixed(3)}` : WAKE[r.j.kind])); }));

  text(); let last = ''; new ResizeObserver(() => { const w = [scene.clientWidth, scene.clientHeight, $('obi').clientWidth, $('keika').clientWidth, narrow.matches].join(); if (w === last || scene.clientWidth < 200) return; last = w; bands(); show(); }).observe(document.querySelector('main'));
})();
