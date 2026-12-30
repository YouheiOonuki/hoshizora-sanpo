'use strict';
/* 鎌倉の景色の絵。太陽か月の方角（e 東・s 南・w 西と北）ごとに描く。空は透明のまま
   絵なので、位置と大きさは測った物ではない。南は由比ヶ浜の海（左が飯島の側、右が稲村ヶ崎の側）、東と西は町と山。名前のある寺社は描かない */
(function (root) {
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  /* 山並み。P は [左右の位置 0〜1, 高さ 0〜1, 幅]。縁に木の丸みを付ける */
  function yama(x, w, hy, H, P, col, rim, r) {
    const y = (a) => { let v = 0; for (const [c, h, s] of P) { const d = Math.abs(a / w - c) / s; if (d < 1) v = Math.max(v, h * (Math.cos(d * Math.PI) + 1) / 2); } return hy - v * H; };
    x.fillStyle = col; x.beginPath(); x.moveTo(-9, hy + 2); for (let a = -9; a <= w + 9; a += 3) x.lineTo(a, y(a)); x.lineTo(w + 9, hy + 2); x.fill();
    for (let a = -6; a < w + 6; a += H * .055) { const b = y(a); if (b > hy - H * .05) continue; const s = H * (.035 + r() * .035); x.fillStyle = col; x.beginPath(); x.arc(a, b + s * .35, s, 0, 7); x.fill(); x.strokeStyle = rim; x.lineWidth = 1; x.beginPath(); x.arc(a, b + s * .35, s, Math.PI * 1.05, Math.PI * 1.9); x.stroke(); }
  }
  /* 板葺きの家。石を載せた切妻の屋根 */
  function ie(x, a, b, s) {
    x.fillStyle = '#b9a27c'; x.fillRect(a - s * .8, b - s * .55, s * 1.6, s * .55); x.fillStyle = 'rgba(50,34,22,.65)'; x.fillRect(a - s * .55, b - s * .42, s * .34, s * .42); x.fillRect(a + s * .1, b - s * .4, s * .5, s * .22);
    x.fillStyle = '#7b6249'; x.beginPath(); x.moveTo(a - s * 1.1, b - s * .5); x.lineTo(a - s * .72, b - s * 1.12); x.lineTo(a + s * .72, b - s * 1.12); x.lineTo(a + s * 1.1, b - s * .5); x.fill(); x.fillStyle = '#5a4433'; x.fillRect(a - s * .76, b - s * 1.17, s * 1.52, s * .1);
    if (s > 9) { x.strokeStyle = 'rgba(40,28,18,.35)'; x.lineWidth = 1; for (const k of [.32, .64]) { x.beginPath(); x.moveTo(a - s * (.72 + .38 * k), b - s * (1.12 - .62 * k)); x.lineTo(a + s * (.72 + .38 * k), b - s * (1.12 - .62 * k)); x.stroke(); } x.fillStyle = '#a59a88'; for (const [p, q] of [[-.4, .92], [.2, .92], [-.1, .7], [.55, .7]]) { x.beginPath(); x.ellipse(a + s * p, b - s * q, s * .07, s * .045, 0, 0, 7); x.fill(); } }
  }
  /* 松。幹は斜め、葉は横に平たい雲の形 */
  function matsu(x, a, b, s, dir) {
    x.strokeStyle = '#4b3826'; x.lineCap = 'round'; x.lineWidth = s * .07; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + dir * s * .06, b - s * .45, a + dir * s * .28, b - s * .9); x.stroke(); x.lineWidth = s * .035; x.beginPath(); x.moveTo(a + dir * s * .1, b - s * .5); x.lineTo(a - dir * s * .22, b - s * .66); x.stroke();
    for (const [p, q, W] of [[-.24, .68, .24], [.3, .72, .27], [.14, .88, .3], [.34, 1, .24]]) { x.fillStyle = '#2f5a41'; x.beginPath(); x.ellipse(a + dir * s * p, b - s * q, s * W, s * .085, 0, 0, 7); x.fill(); x.fillStyle = '#4d7c55'; x.beginPath(); x.ellipse(a + dir * s * p, b - s * (q + .025), s * W * .82, s * .045, 0, 0, 7); x.fill(); }
  }
  function fune(x, a, b, s) { x.fillStyle = '#5b4330'; x.beginPath(); x.moveTo(a - s, b - s * .28); x.quadraticCurveTo(a, b + s * .16, a + s * 1.1, b - s * .4); x.lineTo(a + s * .8, b); x.quadraticCurveTo(a, b + s * .22, a - s * .8, b); x.fill(); x.strokeStyle = '#d8c6a0'; x.lineWidth = Math.max(1, s * .05); x.beginPath(); x.moveTo(a - s, b - s * .28); x.quadraticCurveTo(a, b + s * .12, a + s * 1.1, b - s * .4); x.stroke(); }
  /** 景色の全体。G は { w, h, hy, small }。umi は海の光の筋の [左右の位置, 色] か null */
  function draw(x, G, dir, umi) {
    const { w, h, hy, small } = G, D = h - hy, H = h * (dir === 's' ? .2 : .13), r = rnd(1180 + dir.charCodeAt(0)); r();
    if (dir === 's') {
      const g = x.createLinearGradient(0, hy, 0, h); g.addColorStop(0, '#86aebb'); g.addColorStop(.6, '#4f8596'); g.addColorStop(1, '#3f7485'); x.fillStyle = g; x.fillRect(0, hy, w, D);
      yama(x, w, hy + 1, H * .62, [[0, 1, .2], [.13, .62, .12]], '#6b8f86', '#54776e', r); yama(x, w, hy + 1, H * .95, [[1, 1, .2], [.9, .72, .1]], '#5c8372', '#44695a', r);
      x.fillStyle = 'rgba(255,255,255,.2)'; for (let k = 0; k < 90; k++) { const f = Math.pow(r(), 1.5), b = hy + 3 + f * D * .6, l = 6 + f * 46; x.fillRect(r() * w, b, l, .8 + f); }
      if (umi) { x.fillStyle = umi[1]; for (let k = 0; k < 70; k++) { const f = k / 70, b = hy + 2 + f * D * .62, l = (6 + f * w * .12) * (.4 + r()); x.globalAlpha = .75 - f * .45; x.fillRect(umi[0] - l / 2 + (r() - .5) * (6 + f * w * .06), b, l, 1 + f * 1.6); } x.globalAlpha = 1; }
      const s = x.createLinearGradient(0, hy + D * .6, 0, h); s.addColorStop(0, '#d9cfb0'); s.addColorStop(1, '#bba97f'); const hama = (o) => { x.beginPath(); x.moveTo(0, h); x.lineTo(0, hy + D * (.52 + o)); x.bezierCurveTo(w * .25, hy + D * (.74 + o), w * .6, hy + D * (.8 + o), w, hy + D * (.58 + o)); x.lineTo(w, h); x.fill(); };
      x.fillStyle = 'rgba(255,255,255,.75)'; hama(-.035); x.fillStyle = s; hama(0); fune(x, w * .3, hy + D * .88, small ? 20 : 38); fune(x, w * .4, hy + D * .95, small ? 17 : 32);
      matsu(x, w * .93, hy + D * .84, h * .27, -1); matsu(x, w * (small ? .82 : .86), hy + D * .92, h * .19, -1); ie(x, w * .1, hy + D * .84, small ? 13 : 25); ie(x, w * .035, hy + D * .97, small ? 15 : 29);
    } else {
      const e = dir === 'e'; yama(x, w, hy + 1, H, e ? [[.08, .7, .2], [.34, .95, .22], [.62, .72, .2], [.9, 1, .24]] : [[.06, 1, .22], [.34, .74, .2], [.6, .92, .2], [.92, .8, .22]], '#7da091', '#62877a', r); yama(x, w, hy + D * .06, H * .62, e ? [[.2, .8, .16], [.5, .62, .18], [.8, .86, .16]] : [[.14, .7, .18], [.46, .84, .16], [.78, .66, .2]], '#4f7f63', '#3b6850', r);
      const g = x.createLinearGradient(0, hy, 0, h); g.addColorStop(0, '#93a874'); g.addColorStop(1, '#6f874f'); x.fillStyle = g; x.fillRect(0, hy + D * .04, w, D);
      const cx = w * .5; x.fillStyle = '#cbbd97'; x.beginPath(); x.moveTo(cx - w * .008, hy + D * .08); x.lineTo(cx + w * .008, hy + D * .08); x.lineTo(cx + w * .13, h); x.lineTo(cx - w * .13, h); x.fill();
      for (let k = 0; k < 7; k++) { const f = Math.pow((k + 1) / 7, 1.7), b = hy + D * (.1 + f * .86), s = (small ? 3.5 : 6) + f * (small ? 14 : 28), n = Math.ceil(w / (s * 3.1)); for (let q = -n; q <= n; q++) { const a = cx + (q + (q < 0 ? -.05 : .05)) * s * 3 + (r() - .5) * s, road = w * (.012 + f * .13) + s * 1.2; if (Math.abs(a - cx) < road || a < -s || a > w + s) { r(); continue; } if (r() < .74) ie(x, a, b, s); else matsu(x, a, b, s * 2.1, q < 0 ? 1 : -1); } }
    }
  }
  const dirOf = (o) => (o.az >= 128 && o.az <= 238 ? 's' : o.az < 128 ? 'e' : 'w');
  root.AnohiKamakura = { draw, dirOf, rnd };
})(typeof window !== 'undefined' ? window : globalThis);
