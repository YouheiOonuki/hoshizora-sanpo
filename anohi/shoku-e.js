'use strict';
/* 日食の絵の部品。本能寺の変の前日（honnoji/）と、日本書紀の日食（nihonshoki/）が使う。計算は shoku.js。
   o は { gap, k, v, mag, area }（長さは太陽の半径が 1。v は真上が 0°、左回り）、G は { w, cx, cy, R, small }（R は太陽の半径） */
(function () {
  const RAD = Math.PI / 180, NS = 'http://www.w3.org/2000/svg', INK = '#12272f', KAMI = '#eef3f0', SHU = '#b3361b', SUN = '#e0a11f', pct = window.AnohiShoku.pct, FONT = getComputedStyle(document.body).fontFamily;
  const el = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  function say(x, s, px, py, sz, al, col, back, w) { x.font = `${w || 700} ${sz}px ${FONT}`; x.textAlign = al; if (back) { x.strokeStyle = back; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeText(s, px, py); } x.fillStyle = col; x.fillText(s, px, py); }
  /* 山並み。丸い山を並べる */
  function yama(x, w, base, top, n, seed, col, rim) {
    const r = rnd(seed); r(); x.fillStyle = col; x.strokeStyle = rim; x.lineWidth = 2;
    for (let k = 0; k <= n; k++) { const c = (k + (r() - .5) * .5) / n * w, a = w / n * (.62 + r() * .35), b = (base - top) * (.62 + r() * .38); x.beginPath(); x.ellipse(c, base, a, b, 0, Math.PI, 0); x.fill(); x.stroke(); }
  }
  /* 太陽の円と光 */
  function taiyo(x, G, o) {
    const { cx, cy, R } = G, g = x.createRadialGradient(cx, cy, R * .9, cx, cy, R * 2.1); g.addColorStop(0, `rgba(255,243,205,${.75 - .3 * o.area})`); g.addColorStop(.35, 'rgba(255,240,200,.22)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(cx - R * 2.2, cy - R * 2.2, R * 4.4, R * 4.4);
    x.fillStyle = '#fff6d6'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
  }
  /* 太陽に重なる月と、欠けた長さ。lid より下には月を描かない。食分が 0.75 より大きい時は、「月」の字を円の外に置く（線と重なるため） */
  function tsuki(x, G, o, lid) {
    const { w, cx, cy, R, small } = G, dx = -Math.sin(o.v * RAD), dy = -Math.cos(o.v * RAD), mx = cx + dx * o.gap * R, my = cy + dy * o.gap * R, r = o.k * R;
    x.save(); x.beginPath(); x.rect(0, 0, w, lid); x.clip(); x.fillStyle = 'rgba(14,52,74,.2)'; x.beginPath(); x.arc(mx, my, r, 0, 7); x.fill();
    x.save(); x.beginPath(); x.arc(cx, cy, R + .6, 0, 7); x.clip(); x.fillStyle = '#2f7391'; x.beginPath(); x.arc(mx, my, r, 0, 7); x.fill(); x.restore();
    x.strokeStyle = '#fff'; x.lineWidth = 1.8; x.setLineDash([5, 5]); x.beginPath(); x.arc(mx, my, r, 0, 7); x.stroke(); x.setLineDash([]); x.restore();
    const sz = small ? 14 : 17, off = o.mag > .75 ? r + sz : r * .52; if (my + dy * off < lid - sz && mx + dx * off > sz) say(x, '月', mx + dx * off, my + dy * off + sz * .36, sz, 'center', '#fff', 'rgba(16,58,80,.8)');
    if (o.mag > 0) {                                                      // 食分: 太陽の直径のうち、隠れた長さ
      const a = 1 - 2 * o.mag, P = (k) => [cx + dx * R * k, cy + dy * R * k], line = (a0, b0, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(...P(a0)); x.lineTo(...P(b0)); x.stroke(); }, tick = (k, col) => { const [a0, b0] = P(k); x.strokeStyle = col; x.lineWidth = 2.5; x.beginPath(); x.moveTo(a0 - dy * 6, b0 + dx * 6); x.lineTo(a0 + dy * 6, b0 - dx * 6); x.stroke(); };
      x.lineCap = 'butt'; line(-1, a, 'rgba(18,39,47,.5)', 1.5); line(a, 1, '#fff', 7); line(a, 1, SHU, 4); tick(1, SHU); tick(a, SHU); tick(-1, 'rgba(18,39,47,.6)');
      if (o.mag > .14) { const [a0, b0] = P((1 + a) / 2), f = small ? 20 : 27, s = dy < 0 ? -1 : 1, q = small ? 24 : 32; say(x, pct(o.mag), a0 + dy * s * q, b0 - dx * s * q + f * .36, f, 'center', '#fff', 'rgba(16,58,80,.9)'); }
    }
  }
  /* 離れている月の向きの矢印 */
  function muki(x, G, o, word) {
    const { cx, cy, R, small } = G, dx = -Math.sin(o.v * RAD), dy = -Math.cos(o.v * RAD), a = R * 1.22, b = R * (small ? 1.75 : 1.9), ex = cx + dx * b, ey = cy + dy * b; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.setLineDash([6, 5]); x.beginPath(); x.moveTo(cx + dx * a, cy + dy * a); x.lineTo(ex, ey); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(ex + dx * 12, ey + dy * 12); x.lineTo(ex - dy * 7, ey + dx * 7); x.lineTo(ex + dy * 7, ey - dx * 7); x.closePath(); x.fill();
    const sz = small ? 14 : 17; say(x, word, ex + dx * 14 + (dx < 0 ? -2 : 2), ey + dy * 14 + (dy < 0 ? -4 : sz), sz, 'center', '#fff', 'rgba(16,58,80,.85)');
  }
  /* 帯と表に置く、欠けた太陽の小さい絵（SVG） */
  let no = 0;
  function sunlet(parent, cx, cy, r, o, on) {
    const id = 'c' + no++, cp = el('clipPath', { id }, parent); el('circle', { cx, cy, r }, cp); el('circle', { cx, cy, r, fill: SUN }, parent);
    if (o.gap < 1 + o.k) el('circle', { cx: (cx - Math.sin(o.v * RAD) * o.gap * r).toFixed(2), cy: (cy - Math.cos(o.v * RAD) * o.gap * r).toFixed(2), r: (o.k * r).toFixed(2), fill: '#2f7391', 'clip-path': `url(#${id})` }, parent);
    el('circle', { cx, cy, r, fill: 'none', stroke: on ? SHU : '#8a6212', 'stroke-width': on ? 2.5 : 1 }, parent);
  }
  function knob(parent, id) { const c = el('g', { id }, parent); el('path', { d: 'M0 13V27M0 55V58', stroke: INK, 'stroke-width': 4 }, c); el('circle', { cx: 0, cy: 11, r: 11, fill: INK }, c); el('path', { d: 'M-3.5 6.5l-4 4.5l4 4.5M3.5 6.5l4 4.5l-4 4.5', fill: 'none', stroke: KAMI, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, c); }
  window.AnohiShokuE = { el, rnd, say, yama, taiyo, tsuki, muki, sunlet, knob };
})();
