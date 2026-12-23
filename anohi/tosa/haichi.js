'use strict';
/* 月の絵の置き場所（ブラウザでも Node でも読める）。本文の字は、計算していない方位の側の端に置く。
   縦も横も 1 度の長さは同じ。山が高い点では縮め、月・山・水平線の高さの比はいつも本当のまま */
(function (root) {
  const S = typeof module !== 'undefined' ? require('./sora.js') : root.AnohiTosa;
  function size(w, h) { const small = w < 560, fg = small ? 92 : 88; return { w, h, small, fg, hy: h - fg, pw: small ? 84 : Math.min(150, Math.round(w * .22)), sz: small ? 14 : 16 }; }
  /** 点 i の見え方。s = 1 度の px、a0 = 左の端の方位 */
  function view(G, d, i) {
    const p = S.PTS[d][i], c = S.cross(d, i), rise = S.DAYS[d].rise, s = (G.hy - 10) / Math.max(G.small ? 6.5 : 7.2, (p.deg || 0) * 1.12 + 3), wd = Math.min(G.w - G.pw, Math.floor((p.k[1] - p.k[0]) * s)), x0 = rise ? G.w - wd : 0, x1 = x0 + wd, W = wd / s;   // 計算していない方位は描かず、本文の紙を広げる
    const a0 = Math.max(p.k[0], Math.min(p.k[1] - W, c.moon.az - W * (rise ? .34 : .62)));
    return { p, c, rise, x0, x1, s, a0, a1: a0 + W, X: (az) => x0 + (az - a0) * s, Y: (alt) => G.hy - (alt - p.dip) * s, r: c.moon.size / 2 * s };
  }
  /** 10 分ごと（縮めた時は 20 分ごと）の月。水平線の上に在る物だけ */
  function moons(G, V, d) {
    const D = S.DAYS[d], o = [], step = V.s < 20 ? 20 : 10; for (let n = -16; n <= 16; n++) { if (!n) continue; const t = V.c.t + n * step; if (t < D.from - 60 || t > D.to + 60) continue; const q = S.sky(d, t, V.p), x = V.X(q.moon.az), y = V.Y(q.moon.alt); if (q.moon.alt > V.p.dip && x > V.x0 + V.r && x < V.x1 - V.r && y > V.r) o.push({ q, x, y, hid: D.rise ? n < 0 : n > 0 }); } return o;
  }
  /** 絵の中の字。x y は左上 */
  function labels(G, V, d, wide) {
    const z = G.sz, cx = V.X(V.c.moon.az), cy = V.Y(V.c.moon.alt), o = [], box = (kind, t, x, y, sz) => o.push({ kind, t, x, y, w: wide(t, sz), h: sz * 1.25, sz });
    const m = V.rise ? '月の出' : '月の入り', mw = wide(m, z + 1); box('moon', m, V.rise ? Math.max(V.x0 + 6, cx - V.r - 9 - mw) : Math.min(V.x1 - 6 - mw, cx + V.r + 9), cy - V.r - z * 1.35, z + 1);
    if (V.p.deg != null) { const t = V.p.deg.toFixed(1) + '°', bx = cx + (V.rise ? 1 : -1) * (V.r + 9); box('deg', t, V.rise ? bx + 8 : bx - 8 - wide(t, z + 2), (cy + G.hy) / 2 - (z + 2) * .62, z + 2); o.bar = { x: bx, y0: cy, y1: G.hy }; }
    const h = '水平線', hw = wide(h, z - 1); box('sea', h, V.rise ? V.x1 - 8 - hw : V.x0 + 8, G.hy - z * 1.25 - 2, z - 1);
    const st = [5, 10, 20].find((v) => v * V.s > z * 4.2) || 20; for (let a = Math.ceil(V.a0 / st) * st, n = 0; a <= V.a1; a += st) { const t = (n ? '' : '方位') + a + '°', w = wide(t, z - 1), x = V.X(a); if (x - w / 2 < V.x0 + 4 || x + w / 2 > V.x1 - 4) continue; n++; o.push({ kind: 'az', t, x: x - w / 2, y: G.hy + 9, w, h: (z - 1) * 1.25, sz: z - 1, at: x }); }
    return o;
  }
  /** 月の直径が 10px に満たない時の拡大図。月と稜線のまわりを丸の中に k 倍で描く。x y R = 丸、t = 「拡大」の字。月と字に重ならない、月にいちばん近い所に置く */
  function zoom(G, V, L) {
    if (V.r * 2 >= 10) return null;
    const R = G.small ? 40 : 54, cx = V.X(V.c.moon.az), cy = V.Y(V.c.moon.alt), z = G.sz - 1, near = { x: cx - V.r - 6, y: cy - V.r - 6, w: V.r * 2 + 12, h: V.r * 2 + 12 }, bar = L.bar && { x: L.bar.x - 7, y: L.bar.y0 - 2, w: 14, h: L.bar.y1 - L.bar.y0 + 4 };
    let best = null;
    for (let x = V.x0 + R + 6; x <= V.x1 - R - 6; x += 4) for (let y = R + 6; y <= G.h - R - 6; y += 4) {
      const b = { x: x - R - 5, y: y - R - 5, w: R * 2 + 10, h: R * 2 + 10 }, d = Math.hypot(x - cx, y - cy) + (y + R > G.hy ? 40 : 0);
      if ((!best || d < best.d) && !hit(b, near) && !(bar && hit(b, bar)) && !L.some((l) => hit(b, l))) best = { x, y, d };
    }
    return best && { x: best.x, y: best.y, R, k: R * .42 / V.r, cx, cy, t: '拡大', sz: z };
  }
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const api = { size, view, moons, labels, zoom, hit };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiTosaE = api;
})(typeof window !== 'undefined' ? window : globalThis);
