'use strict';
/* 都の景色の絵。山・川・町・宮と寺を、都（長岡・平安）と、太陽の方角（e 東・s 南・w 西）ごとに描く。空は透明のまま。
   絵なので、位置と大きさは測った物ではない。並べ方は次の通り
   ・長岡京: 東に桂川、西に西山、南に川と、左に男山、右に天王山
   ・平安京: 東に比叡山・東山と鴨川、西に西山と愛宕山、南は朱雀大路と、左に東寺、右に西寺
   名前のある寺は TERA の物だけを、その年から描く。年を資料で確かめられなかった建物（羅城門、東寺の金堂と塔、西寺の塔）は描かない */
(function (root) {
  const C = { kawara: '#46525a', kawaraD: '#2f393f', ita: '#8a6b4a', itaD: '#5e4631', shu: '#b5402a', kabe: '#f1ead9', kabeD: '#cfc6b1', ishi: '#c9c4b4', midori: '#3f7a63', kin: '#d9a83a' };
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  /* 反った屋根。W は軒の幅の半分、t は棟の半分、H は高さ */
  function roof(x, a, b, W, t, H, col, dark, lines) {
    x.fillStyle = col; x.beginPath(); x.moveTo(a - W, b - H * .1); x.quadraticCurveTo(a - W * .62, b - H * .22, a - t, b - H); x.lineTo(a + t, b - H); x.quadraticCurveTo(a + W * .62, b - H * .22, a + W, b - H * .1); x.quadraticCurveTo(a + W * .6, b + H * .1, a, b + H * .1); x.quadraticCurveTo(a - W * .6, b + H * .1, a - W, b - H * .1); x.closePath(); x.fill();
    if (lines) { x.save(); x.clip(); x.strokeStyle = 'rgba(20,28,32,.28)'; x.lineWidth = Math.max(.6, H * .035); const n = Math.round(W / Math.max(3, H * .17)); for (let k = -n; k <= n; k++) { x.beginPath(); x.moveTo(a + k / n * t, b - H); x.quadraticCurveTo(a + k / n * W * .62, b - H * .25, a + k / n * W, b + H * .12); x.stroke(); } x.restore(); }
    x.fillStyle = dark; x.fillRect(a - t - H * .06, b - H * 1.09, t * 2 + H * .12, H * .15);
  }
  function shibi(x, a, b, s, dir) { x.fillStyle = C.kin; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a - dir * s * .2, b - s, a + dir * s * .75, b - s * 1.15); x.quadraticCurveTo(a + dir * s * .35, b - s * .5, a + dir * s * .62, b); x.closePath(); x.fill(); }
  /* 柱と壁の 1 段 */
  function wall(x, a, b, W, H, n, mado) {
    x.fillStyle = C.kabe; x.fillRect(a - W, b - H, W * 2, H); const s = W * 2 / n;
    if (mado) for (let k = 0; k < n; k++) { const mid = Math.abs(k - (n - 1) / 2) < 1.1; x.fillStyle = mid ? '#7c2d1e' : C.midori; x.fillRect(a - W + k * s + s * .2, b - H * (mid ? .78 : .7), s * .6, H * (mid ? .78 : .45)); }
    x.fillStyle = 'rgba(40,20,10,.22)'; x.fillRect(a - W, b - H, W * 2, H * .16); x.fillStyle = C.shu; for (let k = 0; k <= n; k++) x.fillRect(a - W + k * s - Math.max(.7, s * .07), b - H, Math.max(1.4, s * .14), H); x.fillRect(a - W, b - H * .86, W * 2, Math.max(1, H * .07));
  }
  const dodai = (x, a, b, W, H) => { x.fillStyle = C.ishi; x.fillRect(a - W, b - H, W * 2, H); x.fillStyle = 'rgba(60,55,45,.35)'; x.fillRect(a - W, b - H * .25, W * 2, H * .25); };
  /** 宮と寺の大きな建物。u は柱の高さ、n は柱の間の数 */
  function hall(x, a, b, u, n, two) {
    const W = n * u * .42; dodai(x, a, b, W * 1.16, u * .34); const y = b - u * .34; wall(x, a, y, W, u, n, true);
    if (two) { roof(x, a, y - u * .92, W * 1.32, W * 1.06, u * .5, C.kawara, C.kawaraD, u > 9); wall(x, a, y - u * 1.36, W * .9, u * .55, n, false); roof(x, a, y - u * 1.86, W * 1.26, W * .72, u * 1.1, C.kawara, C.kawaraD, u > 9); shibi(x, a - W * .72, y - u * 2.98, u * .42, 1); shibi(x, a + W * .72, y - u * 2.98, u * .42, -1); }
    else { roof(x, a, y - u * .92, W * 1.32, W * .74, u * 1.1, C.kawara, C.kawaraD, u > 9); shibi(x, a - W * .74, y - u * 2.05, u * .4, 1); shibi(x, a + W * .74, y - u * 2.05, u * .4, -1); }
  }
  /** 瓦をのせた土の塀 */
  function hei(x, a, b, w, s) { x.fillStyle = C.kabe; x.fillRect(a, b - s, w, s); x.fillStyle = 'rgba(120,90,50,.25)'; x.fillRect(a, b - s * .3, w, s * .3); x.fillStyle = C.kawara; x.fillRect(a, b - s * 1.4, w, s * .46); x.fillStyle = C.kawaraD; x.fillRect(a, b - s * 1.5, w, s * .14); }
  /** 塀の中の家。どの寺・役所でもない */
  function yashiki(x, a, b, s) { for (const [p, q, k] of [[-1.7, .5, .9], [1.5, .55, .8], [0, .3, 1.15]]) { const c = b - s * q, W = s * 1.15 * k; x.fillStyle = C.kabeD; x.fillRect(a + p * s - W * .8, c - s * .6 * k, W * 1.6, s * .6 * k); roof(x, a + p * s, c - s * .5 * k, W * 1.2, W * .62, s * .75 * k, C.ita, C.itaD, false); } hei(x, a - s * 3.2, b, s * 6.4, s * .42); }
  function ie(x, a, b, s, k) { const W = s * (1 + k * .5); x.fillStyle = k > .5 ? '#d9ccb0' : '#c4b08d'; x.fillRect(a - W * .7, b - s * .55, W * 1.4, s * .55); x.fillStyle = 'rgba(60,40,24,.55)'; x.fillRect(a - W * .14, b - s * .45, W * .28, s * .45); x.fillStyle = k > .75 ? C.kawara : k > .4 ? C.ita : '#a08a5c'; x.beginPath(); x.moveTo(a - W, b - s * .45); x.lineTo(a - W * .72, b - s * 1.1); x.lineTo(a + W * .72, b - s * 1.1); x.lineTo(a + W, b - s * .45); x.closePath(); x.fill(); x.fillStyle = 'rgba(30,20,12,.35)'; x.fillRect(a - W * .74, b - s * 1.16, W * 1.48, Math.max(1, s * .1)); }
  function ki(x, a, b, s, col) { x.fillStyle = 'rgba(50,40,28,.8)'; x.fillRect(a - s * .06, b - s * .5, s * .12, s * .5); x.fillStyle = col; for (const [p, q, r] of [[-.24, .62, .3], [.24, .66, .3], [0, .95, .34], [0, .6, .34]]) { x.beginPath(); x.arc(a + p * s, b - q * s, r * s, 0, 7); x.fill(); } }
  function yanagi(x, a, b, s) { x.strokeStyle = '#5b4a30'; x.lineWidth = Math.max(1, s * .07); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + s * .05, b - s * .5, a, b - s * .85); x.stroke(); x.fillStyle = '#6f9a55'; x.beginPath(); x.ellipse(a, b - s * .85, s * .36, s * .22, 0, 0, 7); x.fill(); x.strokeStyle = '#7fa85f'; x.lineWidth = Math.max(.8, s * .045); for (let k = -4; k <= 4; k++) { const c = a + k * s * .085, L = s * (.62 - Math.abs(k) * .03); x.beginPath(); x.moveTo(c, b - s * .95); x.quadraticCurveTo(c + k * s * .025, b - s * .6, c + k * s * .035, b - s * .95 + L); x.stroke(); } }
  /* 山。P は [左右の位置 0〜1, 高さ 0〜1, 幅] の山の並び */
  function yama(x, w, hy, H, P, col, rim) { x.fillStyle = col; x.beginPath(); x.moveTo(0, hy + 2); const T = []; for (let a = 0; a <= w; a += 3) { let v = 0; for (const [c, h, s, q] of P) { const d = Math.abs(a / w - c) / s; v = Math.max(v, h * (q ? Math.max(0, 1 - Math.pow(d, 1.25)) : Math.exp(-d * d))); } v += Math.sin(a * .06 + P.length) * .012 + Math.sin(a * .021 + P[0][0] * 9) * .02; T.push([a, hy - Math.max(.02, v) * H]); } T.forEach((p) => x.lineTo(...p)); x.lineTo(w + 3, hy + 2); x.closePath(); x.fill(); if (rim) { x.strokeStyle = rim; x.lineWidth = 1.3; x.beginPath(); T.forEach((p) => x.lineTo(...p)); x.stroke(); } }
  const TOO = ['#93b3ad', '#7fa39b'], NAKA = ['#6f9a80', '#5b866d'];
  const YAMA = {
    nagaoka: { e: [[[.1, .56, .13], [.3, .66, .14], [.5, .6, .13], [.7, .68, .14], [.92, .55, .15]], [[.2, .16, .4], [.8, .18, .4]]], s: [[[.1, .2, .4], [.9, .24, .4]], [[.26, .44, .09], [.88, .74, .13]]], w: [[[.2, .84, .2], [.5, 1, .18], [.84, .8, .2]], [[.08, .56, .2], [.42, .62, .16], [.9, .6, .2]]] },
    heian: { e: [[[.14, .98, .15], [.36, .62, .16], [.62, .6, .18], [.9, .54, .18]], [[.3, .36, .13], [.48, .42, .12], [.66, .38, .12], [.86, .42, .13]]], s: [[[.1, .24, .3], [.5, .16, .4], [.9, .3, .3]], [[.36, .2, .1], [.72, .34, .12]]], w: [[[.08, .5, .2], [.36, .62, .18], [.62, .6, .18], [.86, 1, .13]], [[.18, .36, .18], [.5, .42, .15], [.76, .46, .14]]] },
  };
  /* 川。水平線の近くで細く、手前で広い */
  function kawa(x, w, hy, h, P) { const D = h - hy, at = (f) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(f * n)), g = f * n - i, e = g * g * (3 - 2 * g); return [P[i][0] * (1 - e) + P[i + 1][0] * e, P[i][1] * (1 - g) + P[i + 1][1] * g]; }; const g = x.createLinearGradient(0, hy, 0, h); g.addColorStop(0, '#cfe3df'); g.addColorStop(1, '#6fa3ad'); x.fillStyle = '#d9cfae'; for (const pad of [1.28, 1]) { x.beginPath(); for (let k = 0; k <= 40; k++) { const [c, q] = at(k / 40); x.lineTo((c - q * pad) * w, hy + 3 + D * k / 40); } for (let k = 40; k >= 0; k--) { const [c, q] = at(k / 40); x.lineTo((c + q * pad) * w, hy + 3 + D * k / 40); } x.closePath(); x.fill(); x.fillStyle = g; } x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.1; const r = rnd(77); r(); for (let k = 0; k < 46; k++) { const f = Math.pow(r(), .7), [c, q] = at(f), a = (c + (r() - .5) * q * 1.5) * w, L = 4 + f * 20; x.beginPath(); x.moveTo(a, hy + 3 + D * f); x.lineTo(a + L, hy + 3 + D * f); x.stroke(); } return (a, y) => { const [c, q] = at(Math.max(0, Math.min(1, (y - hy - 3) / D))); return Math.abs(a / w - c) < q * 1.5; }; }

  /** 名前のある寺の建物と、描き始める年。出どころは東寺・京都市の資料で、その年に在ったと言える年から描く */
  const TERA = {
    saijiKondo: { m: 'heian', dir: 's', from: 814 },   // 西寺の金堂。813 年に東西の寺で坐夏（京都市の西寺略年表は「金堂完成」）
    saijiKodo: { m: 'heian', dir: 's', from: 833 },    // 西寺の講堂。832 年に供養
    tojiKodo: { m: 'heian', dir: 's', from: 840 }      // 東寺の講堂。839 年に完成
  };
  const aru = (id, m, dir, y) => TERA[id].m === m && TERA[id].dir === dir && y >= TERA[id].from;

  /** 景色の全体。G は { w, h, hy, small }、m は都の id、dir は方角、y は西暦 */
  function draw(x, G, m, dir, y) {
    const { w, h, hy, small } = G, D = h - hy, H = h * .19, [A, B] = YAMA[m][dir], r = rnd(700 + m.length * 31 + dir.charCodeAt(0)); r();
    yama(x, w, hy, H, A, TOO[0], TOO[1]); yama(x, w, hy, H, B, NAKA[0], NAKA[1]);
    const g = x.createLinearGradient(0, hy - H * .3, 0, hy + 4); g.addColorStop(0, 'rgba(240,240,225,0)'); g.addColorStop(1, 'rgba(240,240,225,.55)'); x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, hy - H * .3, w, H * .3 + 4); x.restore();
    const q = x.createLinearGradient(0, hy, 0, h); q.addColorStop(0, '#a9b683'); q.addColorStop(1, '#7f9458'); x.fillStyle = q; x.fillRect(0, hy, w, D);
    const u = Math.min(D * .2, w * .042), road = dir === 's', vx = w * (small ? .5 : .5), half = (f) => (.004 + f * (small ? .13 : .085)) * w, Y = (f) => hy + 3 + D * f;
    const river = m === 'heian' && dir === 'e' ? kawa(x, w, hy, h, [[.3, .006], [.36, .016], [.3, .024], [.2, .034]]) : m === 'nagaoka' && dir === 'e' ? kawa(x, w, hy, h, [[.62, .008], [.56, .02], [.7, .035], [.78, .05]]) : m === 'nagaoka' && dir === 's' ? kawa(x, w, hy, h, [[.7, .02], [.3, .02], [.12, .03], [-.1, .05]]) : () => false;
    if (road) { x.fillStyle = '#dccba2'; x.beginPath(); x.moveTo(vx - half(0), Y(0)); x.lineTo(vx + half(0), Y(0)); x.lineTo(vx + half(1), h); x.lineTo(vx - half(1), h); x.closePath(); x.fill(); }
    /* 町。奥から手前へ、条坊の通りの間に家を並べる */
    const big = [], put = (f, a, fn) => big.push([f, a, fn]);
    const T = (id) => aru(id, m, dir, y), ya = (f, p) => put(f, p, (a, b, k) => yashiki(x, a, b, k * .62));
    if (m === 'heian') {
      if (T('saijiKondo')) put(.2, small ? .83 : .75, (a, b, k) => { hall(x, a, b, k * .72, 9, true); if (T('saijiKodo')) hall(x, a + k * 6.2, b - k * .3, k * .56, 7); });
      if (T('tojiKodo')) put(.2, small ? .17 : .25, (a, b, k) => hall(x, a, b, k * .66, 9));
      if (dir !== 's') { ya(.2, dir === 'e' ? .66 : .26); ya(.36, dir === 'e' ? .8 : .7); }
    }
    if (m === 'nagaoka') { ya(.34, dir === 's' ? .8 : .24); if (dir === 'w') ya(.22, .68); }
    const N = 9, rows = []; for (let k = 0; k < N; k++) rows.push(.05 + .8 * Math.pow(k / (N - 1), 1.35));
    const sz = (f) => u * (.22 + f * .95), few = m === 'nagaoka' ? .72 : 1;
    rows.forEach((f, k) => {
      const s = sz(f), b = Y(f); if (road) { x.fillStyle = 'rgba(214,199,160,.5)'; x.fillRect(0, b + 1, w, Math.max(1, s * .16)); }
      for (let a = -s + r() * s; a < w + s; a += s * (2.3 + r() * 1.3)) { const v = r(), z = r(); if (v > few || river(a, b)) continue; if (road && Math.abs(a - vx) < half(f) + s * 1.7) continue; if (big.some(([bf, ba, , ]) => f > bf - .13 && f < bf + .1 && Math.abs(a - ba * w) < u * (4.2 + bf * 6))) continue; if (z < .2) ki(x, a, b, s * 1.15, k % 2 ? '#56803f' : '#648f4a'); else ie(x, a, b, s, v / few); }
      for (const [bf, ba, fn] of big) if (bf >= (rows[k - 1] ?? -1) && bf < f + (k === N - 1 ? 9 : 0)) { const kk = u * (.62 + bf * 1.25); fn(ba * w, Y(bf) + kk * .2, kk); }
    });
    if (road) {                                                            // 南の大路の塀と柳
      for (const e of [-1, 1]) { for (let k = 0; k < 60; k++) { const f0 = Math.pow(k / 60, 1.6), f1 = Math.pow((k + 1) / 60, 1.6), X = (f) => vx + e * (half(f) + sz(f) * .45), t0 = sz(f0) * .8, t1 = sz(f1) * .8, quad = (a, b2, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(X(f0), Y(f0) - t0 * b2); x.lineTo(X(f1) + e * .6, Y(f1) - t1 * b2); x.lineTo(X(f1) + e * .6, Y(f1) - t1 * a); x.lineTo(X(f0), Y(f0) - t0 * a); x.closePath(); x.fill(); }; quad(0, 1, C.kabe); quad(.95, 1.45, C.kawara); } for (let k = 1; k <= 8; k++) { const f = Math.pow(k / 8, 1.7) * .9; yanagi(x, vx + e * half(f) * .84, Y(f), sz(f) * 1.7); } }
      const p = rnd(9); p(); for (let k = 0; k < (small ? 5 : 8); k++) { const f = .22 + p() * .6, a = vx + (p() - .5) * half(f) * 1.1, s = sz(f) * .62; x.fillStyle = ['#7a3b46', '#3f6a78', '#c9b36a', '#5b6f45'][k % 4]; x.beginPath(); x.moveTo(a - s * .2, Y(f)); x.lineTo(a - s * .13, Y(f) - s * .72); x.lineTo(a + s * .13, Y(f) - s * .72); x.lineTo(a + s * .2, Y(f)); x.closePath(); x.fill(); x.fillStyle = '#e8c9a4'; x.beginPath(); x.arc(a, Y(f) - s * .84, s * .13, 0, 7); x.fill(); x.fillStyle = '#23201e'; x.fillRect(a - s * .1, Y(f) - s * 1.06, s * .2, s * .16); }
    } else {                                                               // 手前に宮の回廊
      const s = u * 1.15, b = h + s * .15; { const n = Math.ceil(w / (s * .8)); wall(x, w / 2, b, w / 2 + s, s, n + 2, true); x.fillStyle = C.kawara; x.fillRect(0, b - s * 1.55, w, s * .62); x.strokeStyle = 'rgba(20,28,32,.35)'; x.lineWidth = 1; for (let a = 0; a < w; a += s * .22) { x.beginPath(); x.moveTo(a, b - s * 1.52); x.lineTo(a, b - s * .94); x.stroke(); } x.fillStyle = C.kawaraD; x.fillRect(0, b - s * 1.66, w, s * .16); x.fillStyle = 'rgba(20,14,10,.3)'; x.fillRect(0, b - s * .93, w, s * .12); }
    }
  }
  /** 太陽の方角から、絵の向きを選ぶ。夜は、日の出の前が東、日の入りの後が西、ほかは南 */
  const dirOf = (o) => o.alt < -18 ? 's' : o.az < 128 ? 'e' : o.az > 238 ? 'w' : 's';
  root.AnohiMiyako = { draw, dirOf, rnd, TERA, aru };
})(window);
