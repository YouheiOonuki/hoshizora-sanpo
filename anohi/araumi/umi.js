'use strict';
/* 手前の絵。荒海（直江津・出雲崎）と、田と家並み（高田）。どちらも絵で、計算はしない。1 度だけ描いて使い回す */
(function (root) {
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), rgb = (c, a = 1) => `rgba(${c},${a})`;
  /** 波。奥は細かく低く、手前は大きく高い。波がしらのとがったトロコイドの波を重ね、風下へ白い泡をくずす */
  function umi(x, w, h) {
    const r = rnd(1689), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2d5a76'); g.addColorStop(.1, '#1b425c'); g.addColorStop(1, '#071422'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let k = 0; k < h * 1.6; k++) { const q = Math.pow(r(), 1.5), L = 3 + r() * (6 + 46 * q); x.fillStyle = rgb(r() < .5 ? [150, 194, 212] : [6, 20, 36], .08 + .2 * r()); x.fillRect(r() * w - L / 2, 1 + q * h * .24, L, .7 + q); }
    const n = 13; x.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const q = (k + .6) / n, y = h * (.09 + .93 * Math.pow(q, 1.3)), len = h * (.13 + 1.05 * Math.pow(q, 1.15)), A = len * .125, p1 = r() * 9, p2 = r() * 9, p3 = r() * 9, P = [];
      for (let a = -len; a < w + len; a += Math.max(1.2, len / 90)) { const v = a / len, e = Math.pow(Math.max(0, .5 + .5 * Math.sin(v * 1.31 + p1) * Math.sin(v * .53 + p2) + .12 * Math.sin(v * 2.9 + p3)), 1.5), f = (v + .16 * Math.sin(v * 1.7 + p3)) * 2 * Math.PI, c = Math.cos(f), u = A * (.3 + 1.15 * e); P.push({ x: a - Math.min(u, len * .1) * Math.sin(f) + u * .42 * Math.max(0, c) * c, y: y - u * c - u * .07 * Math.sin(f * 5 + p2), c, e, u, s: Math.sin(f) }); }
      const top = mix([58, 112, 138], [40, 90, 118], q), low = mix([17, 48, 70], [4, 14, 27], q), hi = Math.min(...P.map((o) => o.y)); x.beginPath(); x.moveTo(P[0].x, h + 2); for (const o of P) x.lineTo(o.x, o.y); x.lineTo(P[P.length - 1].x, h + 2); x.closePath(); const f = x.createLinearGradient(0, hi, 0, y + len * .36); f.addColorStop(0, rgb(top)); f.addColorStop(.4, rgb(mix(top, low, .6))); f.addColorStop(1, rgb(low)); x.fillStyle = f; x.fill();
      for (const o of P) {                                               // 腹の筋。斜面にそって流す
        if (r() < .3) { const d = r(), L = len * (.03 + .07 * r()), t = o.s > 0 ? 1 : -1; x.strokeStyle = rgb([132, 184, 206], (.05 + .16 * r()) * (1 - d * .6)); x.lineWidth = .6 + 1.1 * q; const X = o.x, Y = o.y + o.u * (.2 + 1.5 * d); x.beginPath(); x.moveTo(X - L, Y - L * .3 * t); x.quadraticCurveTo(X, Y + L * .16, X + L, Y + L * .34 * t); x.stroke(); }
      }
      x.strokeStyle = rgb([170, 208, 222], .28); x.lineWidth = .8; x.beginPath(); P.forEach((o, i) => (i ? x.lineTo(o.x, o.y) : x.moveTo(o.x, o.y))); x.stroke();
      if (k < 2) continue;
      for (const o of P) {                                               // 波がしらの白い線と、風下へくずれる細かい泡
        const v = (o.c - .62) / .38 * (1.45 * o.e - .2); if (v < .1) continue; const u = Math.min(1, (v - .1) / .8); x.fillStyle = rgb([228, 240, 242], .15 + .8 * u); x.beginPath(); x.ellipse(o.x, o.y + .4, 1 + len * .02, .4 + len * .0055 * u, 0, 0, 7); x.fill();
        const m = Math.round(5 * u); for (let j = 0; j < m; j++) { const d = r(), a = o.x + (.1 + r() * .75) * o.u * d, b = o.y + 1 + d * o.u * (.25 + .85 * u); x.fillStyle = rgb([210, 230, 236], .42 * (1 - d) * (.3 + u) + .03); x.fillRect(a, b, .8 + len * .02 * r() * (1 - d), .6 + len * .004 * r()); }
        if (u > .55 && r() < .16) { x.fillStyle = rgb([236, 244, 244], .2 + .45 * r()); x.beginPath(); x.arc(o.x + (r() - .1) * o.u * .8, o.y - r() * r() * o.u * .4, .4 + len * .0035 * r(), 0, 7); x.fill(); }
      }
    }
  }
  /** 高田の田と農家。茅の屋根と木立 */
  function machi(x, w, h) {
    const r = rnd(1614), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a4d57'); g.addColorStop(.16, '#19343d'); g.addColorStop(1, '#070f17'); x.fillStyle = g; x.fillRect(0, 0, w, h); const yo = (q) => 2 + Math.pow(q, 1.8) * h;
    for (let k = 1; k < 15; k++) { const y = yo(k / 15), y2 = yo((k + .8) / 15); let a = -r() * 80; while (a < w) { const b = (30 + r() * 120) * (.4 + 2.2 * k / 15); x.fillStyle = r() < .5 ? `rgba(120,170,160,${.03 + .07 * r()})` : `rgba(4,12,20,${.08 + .12 * r()})`; x.fillRect(a, y, b, y2 - y); a += b; } x.fillStyle = `rgba(150,196,204,${.22 - .012 * k})`; x.fillRect(0, y, w, .7 + k * .05); }      // 田と、あぜ
    for (let k = 0; k < w * 1.3; k++) { const q = .35 + .65 * r(), y = yo(q), z = 2 + 7 * q * q, a = r() * w; x.strokeStyle = `rgba(126,176,160,${.05 + .13 * r()})`; x.lineWidth = .8; x.beginPath(); x.moveTo(a, y); x.quadraticCurveTo(a, y - z * .7, a + (r() - .3) * z, y - z); x.stroke(); }      // 稲
    const tree = (a, y, s) => { for (let n = 0; n < 4; n++) { const X = a + (n - 1.5) * s * .2 + (r() - .5) * s * .08, H = s * (.72 + r() * .5), W = s * (.13 + r() * .05); x.beginPath(); x.moveTo(X, y - H); for (let k = 1; k <= 9; k++) { const q = k / 9; x.lineTo(X + W * q * (.75 + r() * .4), y - H * (1 - q * .92)); x.lineTo(X + W * q * .62, y - H * (1 - q * .92) - H * .012); } for (let k = 9; k >= 1; k--) { const q = k / 9; x.lineTo(X - W * q * .62, y - H * (1 - q * .92) - H * .012); x.lineTo(X - W * q * (.75 + r() * .4), y - H * (1 - q * .92)); } x.closePath(); x.fill(); x.fillRect(X - s * .015, y - H * .1, s * .03, H * .11); } };      // 杉の屋敷林
    const ie = (a, y, v, e) => { x.fillRect(a + v * .2, y - v * .42, v * 1.6, v * .44); x.beginPath(); x.moveTo(a, y - v * .36); x.quadraticCurveTo(a + v * .3, y - v * .84, a + v * .62, y - v * 1.06); x.lineTo(a + v * 1.38, y - v * 1.06); x.quadraticCurveTo(a + v * 1.7, y - v * .84, a + v * 2, y - v * .36); x.closePath(); x.fill(); x.strokeStyle = e; x.lineWidth = 1; x.stroke(); x.fillRect(a + v * .56, y - v * 1.13, v * .88, v * .1); };
    for (const [q, z, c, e, m] of [[.5, .13, '#102a34', 'rgba(150,196,206,.2)', 5], [.8, .3, '#06101a', 'rgba(150,196,206,.3)', 3]]) {
      const y = yo(q), v = h * z; for (let k = 0; k < m; k++) { const a = w * ((k + .12 + .5 * r()) / m); x.fillStyle = c; tree(a - v * .3, y, v * (1.5 + r() * .5)); if (r() < .7) tree(a + v * 2.2, y, v * (1.2 + r() * .6)); ie(a, y, v, e); x.fillStyle = c; for (let j = 0; j < 22; j++) { x.beginPath(); x.ellipse(a + v * (r() * 3.6 - .9), y, v * (.1 + .14 * r()), v * (.06 + .1 * r()), 0, 0, 7); x.fill(); } }
    }
  }
  const memo = new Map();
  /** 手前の絵 1 枚。d = 画面の細かさ */
  function front(kind, w, h, hy, d) {
    const k = [kind, w, h, hy, d].join(); if (memo.has(k)) return memo.get(k); if (memo.size > 6) memo.clear(); const c = document.createElement('canvas'); c.width = w * d; c.height = (h - hy) * d; const x = c.getContext('2d'); x.scale(d, d); (kind === 'takada' ? machi : umi)(x, w, h - hy); memo.set(k, c); return c;
  }
  root.AnohiUmi = { front };
})(window);
