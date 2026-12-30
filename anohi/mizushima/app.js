'use strict';
/* 画面。計算は sora.js、小さい太陽と山の部品は ../shoku-e.js、縦書きの字は ku.js。端末には何も保存しない。時刻は URL の ?t=（地方時） */
(function () {
  const S = window.AnohiMizushima, { el, rnd, say, yama, sunlet, knob } = window.AnohiShokuE, $ = (id) => document.getElementById(id);
  const scene = $('scene'), cv = $('paint'), still = matchMedia('(prefers-reduced-motion: reduce)'), RAD = Math.PI / 180;
  const INK = '#1b2333', KAMI = '#f4efe3', SHU = '#b3361b', DARK = [7, 10, 20], TIMES = S.times(), TOP = Math.round(TIMES.top);
  let t = S.parse(new URLSearchParams(location.search).get('t')), raf = 0; if (t == null) t = TOP;

  /* ---- 絵。日食の空・同じ明るさの夕方・月のない夜の 3 つを、同じ景色と同じ決まり（照度の対数）で暗くする ---- */
  const mix = (a, b, k) => a.map((v, j) => Math.round(v + (b[j] - v) * k)), rgb = (c) => `rgb(${c.join(',')})`;
  const HI = [54, 124, 158], MID = [126, 178, 188], LOW = [222, 226, 204], EVE = [240, 206, 150];
  const veil = (e) => (1 - S.tone(e)) * .97;                              // 闇の色を重ねる割合
  function box(w, h) {
    const g = 6, small = w < 640; if (small) { const a = Math.round(h * .6), b = Math.round((w - g) * .66); return { w, h, small, P: [[0, 0, w, a], [0, a + g, b, h - a - g], [b + g, a + g, w - b - g, h - a - g]] }; }
    const a = Math.round((w - g * 2) * .53), b = Math.round((w - g * 2) * .3); return { w, h, small, P: [[0, 0, a, h], [a + g, 0, b, h], [a + b + g * 2, 0, w - a - b - g * 2, h]] };
  }
  /* 軍船。seki は旗の色 */
  function fune(x, a, b, u, flag, seed) {
    const r = rnd(seed); r(); x.lineJoin = 'round';
    x.fillStyle = '#5d3b22'; x.strokeStyle = '#2f1d12'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(a - u * 2.5, b - u * .62); x.quadraticCurveTo(a - u * 1.9, b + u * .5, a, b + u * .46); x.quadraticCurveTo(a + u * 1.9, b + u * .5, a + u * 2.7, b - u * .82); x.lineTo(a + u * 2.2, b - u * .3); x.lineTo(a - u * 2.1, b - u * .22); x.closePath(); x.fill(); x.stroke();
    for (let k = 0; k < 9; k++) { const X = a - u * 1.8 + k * u * .44; x.fillStyle = '#2b2a33'; x.beginPath(); x.arc(X + u * .1, b - u * (.88 + r() * .16), u * .15, 0, 7); x.fill(); if (r() < .6) { x.strokeStyle = '#4b3423'; x.beginPath(); x.moveTo(X + u * .2, b - u * .4); x.lineTo(X + u * (.2 + (r() - .5) * .4), b - u * (1.5 + r() * .35)); x.stroke(); } }
    for (let k = 0; k < 9; k++) { const X = a - u * 2 + k * u * .46; x.fillStyle = k % 2 ? '#e7dcc0' : '#d6c496'; x.strokeStyle = '#4b3423'; x.fillRect(X, b - u * .78, u * .4, u * .62); x.strokeRect(X, b - u * .78, u * .4, u * .62); }
    const X = a + u * 1.9, Y = b - u * 3.5; x.strokeStyle = '#3a2718'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(X, b - u * .4); x.lineTo(X, Y - u * .1); x.stroke();
    x.fillStyle = flag; x.strokeStyle = 'rgba(40,20,14,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X, Y); x.lineTo(X - u * .62, Y + u * .04); x.quadraticCurveTo(X - u * .95, Y + u * 1.1, X - u * .7, Y + u * 2.1); x.lineTo(X - u * .12, Y + u * 2); x.quadraticCurveTo(X - u * .3, Y + u * 1.1, X, Y + u * .5); x.closePath(); x.fill(); x.stroke();
  }
  function matsu(x, a, b, u) {
    x.strokeStyle = '#4c3322'; x.lineWidth = Math.max(1.5, u * .16); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + u * .3, b - u * .8, a - u * .1, b - u * 1.7); x.stroke();
    for (const [p, q, s] of [[-.6, -1.2, .75], [.55, -1.45, .7], [-.1, -1.95, .8]]) { x.fillStyle = '#2f6a4b'; x.strokeStyle = '#1f4a35'; x.lineWidth = 1; x.beginPath(); x.ellipse(a + p * u, b + q * u, u * s, u * s * .42, 0, 0, 7); x.fill(); x.stroke(); }
  }
  /* 動かない景色（空・島・海・船）。大きさと場所ごとに 1 枚だけ描く */
  const keep = {};
  function ground(n, w, h, d, small) {
    const k = [n, w, h, d].join(); if (keep[n] && keep[n].k === k) return keep[n]; const c = document.createElement('canvas'); c.width = w * d; c.height = h * d; const x = c.getContext('2d'), hy = Math.round(h * (small ? .66 : .7)); x.scale(d, d);
    const g = x.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, rgb(HI)); g.addColorStop(.6, rgb(MID)); g.addColorStop(1, rgb(n === 1 ? EVE : LOW)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const s = Math.min(1, h / 420), u = small ? 9 : Math.max(10, 17 * s), W = w / 130;
    yama(x, w, hy + 4, hy - h * .06, Math.max(3, Math.round(W * .9)), 118 + n, '#7fa79a', '#5f8a80');
    yama(x, w * .42, hy + 4, hy - h * .12, 2, 33 + n * 7, '#4d8a68', '#336349'); x.save(); x.translate(w * .74, 0); yama(x, w * .4, hy + 4, hy - h * .095, 2, 71 + n * 5, '#4d8a68', '#336349'); x.restore();
    for (const f of n === 0 ? [.06, .1, .27, .84, .9] : [.12, .86]) matsu(x, w * f, hy + 3, u * .8);
    const q = x.createLinearGradient(0, hy, 0, h); q.addColorStop(0, n === 1 ? '#5f93a0' : '#4b89a0'); q.addColorStop(1, '#1f4d74'); x.fillStyle = q; x.fillRect(0, hy, w, h - hy);
    const r = rnd(1183 + n); r(); x.lineWidth = 1.3; x.lineCap = 'round';
    for (let k2 = 0; k2 < w / 9; k2++) { const a = r() * w, b = hy + 5 + r() * (h - hy - 6), e = u * (.35 + (b - hy) / (h - hy) * .8); x.strokeStyle = `rgba(226,240,232,${.3 + r() * .4})`; x.beginPath(); x.moveTo(a - e, b); x.quadraticCurveTo(a - e * .5, b - e * .5, a, b); x.quadraticCurveTo(a + e * .5, b - e * .5, a + e, b); x.stroke(); }
    const R = '#c23a22', M = '#f6f2e6', L = n === 0 ? [[.3, .16, .72, R], [.62, .14, .7, M], [.14, .42, 1, R], [.45, .5, 1.05, R], [.84, .46, 1.05, M]] : n === 1 ? [[.24, .3, .85, R], [.72, .5, 1, M]] : [[.5, .42, 1, R]];
    for (const [a, b, z, f] of L) fune(x, w * a, hy + (h - hy) * b + u * .9, u * z, f, Math.round(a * 999)); return (keep[n] = { k, c, hy, u });
  }
  const glyph = (x, s, px, py, ch, col) => { const z = ch / 106; x.save(); x.translate(px, py); x.scale(z, z); x.fillStyle = col; x.fill(new Path2D(KU.find((q) => q.t === s).d)); x.restore(); };
  function pane(x, n, r, d, small, e, inner) {
    const [a, b, w, h] = r, g = ground(n, w, h, d, small), v = veil(e); x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); x.drawImage(g.c, 0, 0, w, h); x.fillStyle = `rgba(${DARK.join(',')},${v})`; x.fillRect(0, 0, w, h); inner(w, h, g.hy, v, g.u); x.restore();
  }
  function hi(x, cx, cy, R, glow, v) {
    const g = x.createRadialGradient(cx, cy, R * .85, cx, cy, R * 2.3); g.addColorStop(0, `rgba(255,243,205,${.7 * glow + .12})`); g.addColorStop(.4, `rgba(255,240,200,${.2 * glow + .04})`); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(cx - R * 2.4, cy - R * 2.4, R * 4.8, R * 4.8);
    x.fillStyle = '#fff6d6'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
  }
  function draw(x, w, h, d, o) {
    const G = box(w, h), { small } = G, f = small ? 14 : 16, F = small ? 16 : 21, back = 'rgba(12,22,38,.72)', two = (a, b, y) => { say(x, a, small ? 10 : 16, y, f, 'left', '#fff', back); say(x, b, small ? 10 : 16, y + F * 1.25, F, 'left', '#fff', back); }, m = S.same(o.lux);
    pane(x, 0, G.P[0], d, small, o.lux, (W, H, hy, v) => {
      const R = Math.min(H * .19, W * .15), cx = W * (small ? .5 : .52), cy = hy * (small ? .47 : .46); hi(x, cx, cy, R, o.rest, v);
      const mx = cx - Math.sin(o.v * RAD) * o.gap * R, my = cy - Math.cos(o.v * RAD) * o.gap * R, r = o.k * R, col = rgb(mix(mix(HI, MID, .7), DARK, v));
      x.save(); x.beginPath(); x.arc(cx, cy, R + .6, 0, 7); x.clip(); x.fillStyle = col; x.beginPath(); x.arc(mx, my, r, 0, 7); x.fill(); x.restore();
      if (o.rest < 1) { x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.setLineDash([3, 6]); x.beginPath(); x.arc(mx, my, r, 0, 7); x.stroke(); x.setLineDash([]); if (o.gap < 1.1) say(x, '月', mx, my + f * .36, f, 'center', '#fff', back); }
      const ch = small ? 17 : Math.min(27, H / 17), bw = ch * (small ? 3.5 : 3.8), X = W - bw; x.fillStyle = KAMI; x.strokeStyle = 'rgba(27,35,51,.35)'; x.lineWidth = 1; for (const k of [1, 0]) { x.beginPath(); x.rect(X, k ? -2 : -1, bw + 2, ch * 6.5); if (k) x.stroke(); else x.fill(); }
      glyph(x, '寿永二年', W - ch * 1.5, ch * .6, ch, INK); glyph(x, '閏十月一日', W - ch * 2.95, ch * .75, ch, INK); glyph(x, '水島', W - ch * 1.3, ch * 5, ch * .66, INK);
      two('日食の空', S.clock(o.t), small ? 24 : 32);
    });
    pane(x, 1, G.P[1], d, small, S.lux(m.alt), (W, H, hy, v) => {
      const R = Math.min(H * .085, W * .085), a = Math.min(m.alt, 32), cy = hy - R - (hy - R * 3) * a / 34; hi(x, W * (small ? .91 : .66), cy, R, .8, v);
      two('同じ明るさの夕方の空', S.from(m.d), small ? 21 : 32);
    });
    pane(x, 2, G.P[2], d, small, S.NIGHT, (W, H) => {
      const r = rnd(99); r(); for (let k = 0; k < W * H / 1500; k++) { const z = r(); x.fillStyle = `rgba(230,236,255,${.25 + z * .5})`; x.beginPath(); x.arc(r() * W, r() * H * .6, .5 + z * .7, 0, 7); x.fill(); }
      say(x, small ? '月のない夜' : '月のない夜の空', small ? 10 : 16, small ? 21 : 32, f, 'left', '#fff'); const ch = Math.min(small ? 17 : 30, H / 11); glyph(x, '闇の夜の如く', W / 2 - ch / 2, small ? 36 : H * .2, ch, '#e9e2cf');
    });
  }

  let ctx = null, dpr = 1, size = [0, 0], tx = null, lx = null;
  function build() { const w = scene.clientWidth, h = scene.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); size = [w, h]; cv.width = w * dpr; cv.height = h * dpr; ctx = cv.getContext('2d'); ctx.scale(dpr, dpr); strips(); text(); }

  /* ---- 時刻の帯と、照度の目盛 ---- */
  function strips() {
    const a = $('g-time'), w = a.clientWidth, y = 41, y0 = 58, r = Math.min(13, w / 15 * .42); tx = (v) => r + (v - S.T0) / (S.T1 - S.T0) * (w - r * 2); $('time').style.left = r - 8 + 'px'; $('time').style.width = w - r * 2 + 16 + 'px'; a.textContent = ''; a.setAttribute('viewBox', `0 0 ${w} 92`);
    for (let v = S.T0; v <= S.T1; v += 15) sunlet(a, tx(v), y, r, S.sky(v)); el('rect', { x: 0, y: y0, width: w, height: 1.5, fill: INK }, a);
    for (let v = S.T0; v <= S.T1; v += 60) { el('rect', { x: tx(v), y: y0, width: 1, height: 5, fill: INK }, a); if (v !== 720 || w > 520) el('text', { x: v === S.T0 ? 0 : tx(v), y: y0 + 18, 'text-anchor': v === S.T0 ? 'start' : 'middle' }, a, S.clock(v)); }
    const m = tx(TIMES.top); el('path', { d: `M${m} ${y0 + 3}l5 8h-10z`, fill: SHU }, a); el('text', { class: 'sh', x: m, y: y0 + 32, 'text-anchor': 'middle' }, a, '最も欠ける ' + S.clock(TIMES.top)); knob(a, 'k-time');
    const c = $('g-lux'), W = c.clientWidth, H0 = 30, B = 16, A = Math.log10(2e5), Z = Math.log10(2e-4); lx = (e) => (A - Math.log10(e)) / (A - Z) * W; c.textContent = ''; c.setAttribute('viewBox', `0 0 ${W} 92`);
    const id = el('linearGradient', { id: 'lg' }, el('defs', {}, c)); for (let k = 0; k <= 12; k++) { const e = 10 ** (A + (Z - A) * k / 12); el('stop', { offset: k / 12, 'stop-color': rgb(mix(MID, DARK, veil(e))) }, id); }
    el('rect', { x: 0, y: H0, width: W, height: B, fill: 'url(#lg)', stroke: INK, 'stroke-width': 1 }, c);
    for (const [e, n, at] of [[S.sky(TIMES.top).full, '日食なし', 'first'], [S.lux(-.8333), '日の入り', 'middle'], [S.lux(S.alt(S.SET + 30)), 'その30分後', 'middle'], [S.NIGHT, '月のない夜', 'end']]) { const X = lx(e); el('rect', { x: X - .75, y: H0 - 3, width: 1.5, height: B + 8, fill: INK }, c); el('text', { class: 'mk', x: at === 'end' ? W : at === 'first' ? 0 : X, y: H0 + B + 20, 'text-anchor': at === 'first' ? 'start' : at }, c, n); el('text', { x: at === 'end' ? W : at === 'first' ? 0 : X, y: H0 + B + 37, 'text-anchor': at === 'first' ? 'start' : at }, c, S.sig(e)); }
    const g = el('g', { id: 'k-lux' }, c); el('path', { d: `M0 ${H0 + B}V${H0 - 5}l-6 -8h12l-6 8`, fill: SHU, stroke: SHU, 'stroke-width': 2.5 }, g); el('text', { class: 'sh', id: 'n-lux', y: 13 }, c);
  }

  const state = (o) => o.t < TIMES.start ? '日食の前' : o.t > TIMES.end ? '日食の後' : '';
  const left = (o) => (o.rest < 1 ? Math.min(99, Math.round(o.rest * 100)) : 100) + '%';
  function text() {
    const o = S.sky(t), m = S.same(o.lux), p = left(o), s = state(o), say2 = s ? `${S.clock(t)}、${s}` : `${S.clock(t)}、残る太陽の光は${p}`; draw(ctx, size[0], size[1], dpr, o);
    const sp = (v, tag) => { const q = document.createElement(tag); q.append(...v); return q; }; $('shoku').replaceChildren(sp([S.clock(t) + '、'], 'span'), sp(s ? [s] : ['残る太陽の光は', sp([p], 'i')], 'span'));
    $('onaji').replaceChildren(sp(['晴れなら、'], 'span'), sp([sp([S.from(m.d)], 'b')], 'span'), sp(['と同じ明るさ'], 'span')); $('sub').textContent = `照度 約${S.sig(o.lux)}ルクス　太陽は${S.way(o.az)}、高さ${Math.round(o.alt)}°`;
    cv.setAttribute('aria-label', `水島の空。${say2}。晴れていれば、${S.from(m.d)}と同じ明るさ。隣に、同じ明るさの夕方の空と、月のない夜の空。`);
    $('time').value = t; $('time').setAttribute('aria-valuetext', `${say2}。${S.from(m.d)}と同じ明るさ`); $('k-time').setAttribute('transform', `translate(${tx(t).toFixed(1)} 0)`);
    const X = lx(o.lux); $('k-lux').setAttribute('transform', `translate(${X.toFixed(1)} 0)`); const n = $('n-lux'); n.textContent = `${S.clock(t)}　${S.sig(o.lux)}`; n.setAttribute('x', Math.max(0, X - 10).toFixed(1)); $('top').disabled = t === TOP && !raf;
    $('g-lux').setAttribute('aria-label', `照度の目盛。${S.clock(t)}は${S.sig(o.lux)}ルクス、日食がなければ${S.sig(S.sky(TIMES.top).full)}ルクス、日の入りは${S.sig(S.lux(-.8333))}ルクス、その30分後は${S.sig(S.lux(S.alt(S.SET + 30)))}ルクス、月のない夜は${S.NIGHT}ルクス。`);
    SoraLink.set('mizushima', link().replace(/^[^?]*/, ''), S, t);
  }
  const link = () => `${location.origin}${location.pathname}?t=${Math.floor(t / 60)}${String(t % 60).padStart(2, '0')}`;
  function halt() { cancelAnimationFrame(raf); raf = 0; $('play').textContent = '日食を再生'; $('live').setAttribute('aria-live', 'polite'); }
  function go(v, run) {
    if (!run) halt(); t = Math.max(S.T0, Math.min(S.T1, Math.round(v))); $('msg').textContent = ''; $('card').hidden = true; text(); if (window.yzUsed) window.yzUsed(); if (run) return;
    try { history.replaceState(null, '', link()); } catch (e) { /* 枠の中で開いた時 */ }
  }
  $('time').addEventListener('focus', () => $('live').setAttribute('aria-live', 'off')); $('time').addEventListener('blur', () => $('live').setAttribute('aria-live', 'polite')); $('time').addEventListener('input', () => go(+$('time').value));
  $('top').addEventListener('click', () => go(TOP));
  $('play').addEventListener('click', () => {
    if (raf) { go(t); return; } const t0 = performance.now(); $('play').textContent = '停止'; $('live').setAttribute('aria-live', 'off');
    (function f(now) { const u = Math.min(1, Math.max(0, (now - t0) / 9000)); go(S.T0 + (S.T1 - S.T0) * u, true); if (u < 1) raf = requestAnimationFrame(f); else go(S.T1); })(t0);
  });

  /* ---- シェアの画像（1200×630）。画面と同じ絵を、この端末の canvas で描く ---- */
  const words = () => { const o = S.sky(t), s = state(o); return `水島の戦いの日の日食。寿永2年閏10月1日（1183年11月17日）の${S.clock(t)}、${s || `残る太陽の光は${left(o)}`}。晴れていれば、${S.from(S.same(o.lux).d)}と同じ明るさ。`; };
  function picture() {
    const o = S.sky(t), c = document.createElement('canvas'), W = 1200, H = 630, SH = 520, x = c.getContext('2d'); c.width = W; c.height = H; x.fillStyle = KAMI; x.fillRect(0, 0, W, H); draw(x, W, SH, 1, o);
    const s = state(o); say(x, `${S.clock(t)}　${s || `残る太陽の光は${left(o)}`}`, 40, SH + 50, 32, 'left', INK); say(x, `晴れていれば、${S.from(S.same(o.lux).d)}と同じ明るさ`, 40, SH + 87, 22, 'left', INK);
    say(x, '水島の戦いの日の日食と、空の明るさ', W - 40, SH + 48, 24, 'right', INK); say(x, 'ほしぞらさんぽ', W - 40, SH + 85, 20, 'right', INK, null, 400); return c;
  }
  $('share').addEventListener('click', async () => {
    if (raf) go(t); const c = picture(), name = `mizushima-${Math.floor(t / 60)}${String(t % 60).padStart(2, '0')}.jpg`;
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

  /* ---- 下の表。国立天文台の値は「日月食等データベース」の各地予報（ΔT 966.8 秒。2026-12-30 に取得） ---- */
  const row = (to, L) => { const r = document.createElement('tr'); L.forEach((v, j) => { const e = document.createElement(j ? 'td' : 'th'); if (!j) e.scope = 'row'; e.textContent = v; r.append(e); }); $(to).append(r); };
  const o = S.sky(TIMES.top), at = (e) => S.from(S.same(e).d);
  for (const [n, k] of [['晴れ', 1], ['太陽に薄い雲', 2], ['太陽にふつうの雲', 3], ['空一面に暗い雲', 10]]) row('kumo', [n, k === 1 ? '—' : `${k}分の1`, S.sig(o.lux / k), at(o.lux / k)]);
  for (const d of [S.DT, 1100, 1560, 2020]) { const q = S.sky(S.times(d).top, d); row('okure', [`${Math.round(d)}秒${d === S.DT ? '\u200b（上の空）' : ''}`, S.clock(q.t), (q.rest * 100).toFixed(1) + '%', at(q.lux)]); }
  const kyo = S.times(null, S.KYOTO), hm = (v) => S.clock(v); row('kyoto', ['このページの計算', hm(kyo.start), hm(kyo.top), hm(kyo.end)]);
  const z = S.times(966.8), y = S.sky(z.top, 966.8), hms = (v) => { const s = Math.round(S.jst(v) * 60); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  [['欠け始め', hms(z.start), '10:05:35'], ['最大', hms(z.top), '11:43:43'], ['終わり', hms(z.end), '13:27:27'], ['隠れた面積', y.rest ? (1 - y.rest).toFixed(3) : '', '0.897']].forEach((L) => row('kurabe', L));
  let last = 0; new ResizeObserver(() => { const w = scene.clientWidth * 10000 + scene.clientHeight; if (w !== last && scene.clientWidth > 200) { last = w; build(); } }).observe(scene);
})();
