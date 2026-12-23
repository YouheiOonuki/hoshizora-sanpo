'use strict';
/* =================================================================
   空の絵の寸法と、字の置き場所（ブラウザでも Node でも読める。描くのは app.js）
   ・字は 月 → 斗・牛 → ひしゃくの形 → 斗と牛の間 → 日付 の順に、空いている場所へ置く。空きが無い日付は出さない
   ・字の四角は、ほかの字・大きい月・本文と重ならず、空の絵の端から出ない（tests/anohi-sekiheki.test.js で全部の日と時刻を調べる）
   ================================================================= */
(function (root) {
  const S = typeof module !== 'undefined' ? require('./sora.js') : root.AnohiSekiheki, RAD = Math.PI / 180;
  const T0 = S.TOU.stars[S.TOU.key], G0 = S.GYU.stars[S.GYU.key], turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;
  const hit = (a, b, m = 0) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
  const box = (x, y, r) => ({ x: x - r, y: y - r, w: r * 2, h: r * 2 });

  /** 1° の長さは縦も横も同じ。low = 本文を水の上に置く形（幅が狭く、空の右に置けない時） */
  function size(w, h) {
    const small = w < 640, low = small || (w < 900 && h >= 480), s = small ? w / 121 : low ? Math.min((h * .66 - 16) / 57, w / 121) : Math.min((h * .7 - 16) / 57, (w / 2 - 150) / 62), hy = Math.round(low ? s * 57 + 12 : h * .7);
    const ch = low ? Math.min(small ? 19 : 28, (h - hy - (small ? 40 : 60)) / 7) : Math.min(32, h / 12.5), step = ch * 1.5, tx = w - (small ? 14 : Math.max(24, w * .044)) - ch, ty = low ? hy + (small ? 32 : 46) : Math.max(14, (hy - ch * 7) / 2 - 6);
    return { w, h, small, low, s, hy, r: Math.max(small ? 11 : 15, Math.min(22, s * 3.4)), g: Math.max(5, Math.min(9, s * 1.55)), sz: small ? 13 : 15, text: { ch, step, x: tx, y: ty }, right: low ? w : tx - step * 2 - 6 };   // right = 空で字と印を置いてよい右の端
  }

  /** 2 つの向きの間の大円を点の並びにする */
  function arc(a, b) {
    const v = (o) => [Math.cos(o.alt * RAD) * Math.sin(o.az * RAD), Math.cos(o.alt * RAD) * Math.cos(o.az * RAD), Math.sin(o.alt * RAD)], p = v(a), q = v(b), d = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))), out = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, m = Math.sin((1 - t) * d) / Math.sin(d), n = Math.sin(t * d) / Math.sin(d), w = p.map((e, j) => e * m + q[j] * n); out.push({ alt: Math.asin(w[2]) / RAD, az: (Math.atan2(w[0], w[1]) / RAD + 360) % 360 }); }
    return out;
  }

  /** 絵の左右の真ん中の方位。月と斗の間。月が出ている間は、月が絵の外へ出ないように寄せる。月が沈んでいる時は斗 */
  function center(G, o) {
    const B = o.at(T0).az, d = turn(o.moon.az - B), L = (G.w / 2 - G.r - 14) / G.s, R = (G.right - G.w / 2 - G.r - 14) / G.s, k = Math.max(0, Math.min(1, o.moon.alt / 6 + 1));
    return B + k * k * (3 - 2 * k) * Math.min(d + L, Math.max(d - R, 45 * Math.sin(d * RAD)));
  }

  /** v 日目の t 時の絵。wide(字, 大きさ) は字の幅 */
  function layout(base, v, t, wide) {
    const o = S.sky(v, t), G = { ...base, s: Math.min(base.s, (base.hy - base.r - 24) / Math.max(1, o.moon.alt)) },   // 月が高い時は、月が入る所まで縮める
      c = center(G, o), put = (a) => ({ x: G.w / 2 + turn(a.az - c) * G.s, y: G.hy - a.alt * G.s, alt: a.alt }), P = (a) => put(o.at(a));
    const { sz, r, g, right, hy } = G, up = o.moon.alt > 0, me = put(o.moon), labels = [], busy = [];
    const inside = (b) => b.x >= 3 && b.x + b.w <= right - 3 && b.y >= 2 && b.y + b.h <= hy - 2;
    /** 候補の順に試して、置ければ labels に足す。soft は、避けられれば避ける四角。extra.cost は、もう片方の星に近い・自分の星から遠い時の減点 */
    function set(kind, parts, spots, soft, extra) {
      const W = parts.reduce((a, p) => a + (p.w = wide(p.t, p.sz)), 0) + 5 * (parts.length - 1), H = Math.max(...parts.map((p) => p.sz)) + 4; let best = null;
      for (const [sx, sy] of spots) {
        const b = { x: Math.max(3, Math.min(right - 3 - W, sx - W / 2)), y: sy - H / 2, w: W, h: H }; if (Math.abs(b.x - (sx - W / 2)) > W * .8 || !inside(b) || labels.some((l) => hit(b, l, 2)) || busy.some((q) => hit(b, q, 1))) continue;
        const n = soft.filter((q) => hit(b, q)).length + (extra && extra.cost ? extra.cost(b) : 0); if (!best || n < best.n) best = { ...b, n }; if (n < 1) break;
      }
      if (best) labels.push(Object.assign(best, { kind, parts, H }, extra)); return best;
    }
    const lines = []; for (const [z, star] of [['tou', T0], ['gyu', G0]]) if (up && o.at(star).alt > 0) lines.push(arc(o.moon, o.at(star)).map(put).filter((p) => p.alt > 0));
    const dots = lines.flatMap((L) => L.flatMap((p, i) => (i ? [.25, .5, .75, 1].map((u) => box(L[i - 1].x + (p.x - L[i - 1].x) * u, L[i - 1].y + (p.y - L[i - 1].y) * u, 1.5)) : [])));
    const figs = [S.TOU, S.GYU].map((z) => ({ z, key: P(z.stars[z.key]), V: z.stars.map(P) })), days = Array.from({ length: S.N }, (_, i) => i).filter((i) => Math.abs(i - v) >= .5 && Math.abs(i - v) <= 12).map((i) => { const n = S.sky(i, Math.floor(t * 6) / 6); return { i, n, p: put(n.moon) }; }).filter((d) => d.n.moon.alt > 1.5 && d.p.x > 8 && d.p.x < right - 8 && d.p.y > g + 2);
    const starBox = figs.flatMap((f) => [...f.V.map((p) => box(p.x, p.y, 4)), ...f.z.ln.flatMap(([a, b]) => [.25, .5, .75].map((u) => box(f.V[a].x + (f.V[b].x - f.V[a].x) * u, f.V[a].y + (f.V[b].y - f.V[a].y) * u, 2)))]), dayBox = days.map((d) => box(d.p.x, d.p.y, g));
    if (up) { busy.push(box(me.x, me.y, r + 1)); const q = sz + 3, k = r + q / 2 + 5; set('moon', [{ t: '月', sz: q, c: 'ji' }], [[me.x, me.y - k], [me.x, me.y + k], [me.x - k, me.y], [me.x + k, me.y], [me.x - k, me.y - k * .7], [me.x + k, me.y - k * .7], [me.x - k, me.y + k * .7], [me.x + k, me.y + k * .7]], starBox); }
    const seen = {};
    for (const { z, key, V } of figs) {
      const tou = z === S.TOU, ok = key.alt > 0, vis = V.filter((p) => p.alt > 0 && p.x > 6 && p.x < right - 6); seen[tou ? 'tou' : 'gyu'] = ok; if (!ok || !vis.length) continue;
      const other = figs.find((f) => f.z !== z).V.filter((p) => p.alt > 0), near = (b, L) => Math.min(...L.map((p) => Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h)))), x0 = Math.min(...vis.map((p) => p.x)), x1 = Math.max(...vis.map((p) => p.x)), y0 = Math.min(...vis.map((p) => p.y)), y1 = Math.max(...vis.map((p) => p.y)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const parts = [{ t: z.name, sz: sz + 6, c: 'ki' }]; if (up) parts.push({ t: `月から${Math.round(tou ? o.tou : o.gyu)}°`, sz: sz + 1, c: 'ji' });
      const W = parts.reduce((a, p) => a + wide(p.t, p.sz), 5), H = sz + 10, far = up && me.y < cy ? 1 : -1, first = up && Math.hypot(me.x - cx, me.y - cy) < 90 ? far : tou ? 1 : -1, side = me.x < cx ? 1 : -1, spots = [];
      for (const e of [8, 20, 34, 50, 70, 95]) for (const dx of [0, side * W * .3, side * W * .6, -side * W * .3, -side * W * .6]) for (const f of [first, -first]) spots.push([cx + dx, f > 0 ? y1 + e + H / 2 : y0 - e - H / 2]);
      for (const e of [8, 24, 44]) for (const f of [side, -side]) for (const dy of [0, -14, 14]) spots.push([f > 0 ? x1 + e + W / 2 : x0 - e - W / 2, cy + dy]);
      const l = set(tou ? 'tou' : 'gyu', parts, spots, [...starBox, ...dayBox, ...dots], { cost: (b) => (other.length && near(b, other) < near(b, vis) + 6 ? 60 : 0) + near(b, vis) / 12 });
      if (tou && l) set('kata', [{ t: 'ひしゃくの形', sz, c: 'ki' }], [[l.x + l.w / 2, l.y + l.h + sz / 2 + 5], [l.x + l.w / 2, l.y - sz / 2 - 5], [l.x + l.w + sz * 3 + 8, l.y + l.h / 2], [l.x - sz * 3 - 8, l.y + l.h / 2]].filter(([a, b]) => !starBox.some((q) => hit(q, { x: a - sz * 3, y: b - sz / 2, w: sz * 6, h: sz }))), []);
    }
    // 斗と牛の間の帯。上の端は赤緯 +30° まで
    const edge = (ra) => Array.from({ length: 41 }, (_, i) => P({ ra, dec: (-60 + i * 2.25) * RAD })), a = edge(T0.ra), b = edge(G0.ra), band = Math.abs(a[20].x - b[20].x) < 40 * G.s ? [...a, ...b.slice().reverse()] : null;
    if (band) { const spots = []; for (let i = 40; i >= 0; i--) { const p = P({ ra: (T0.ra + turn((G0.ra - T0.ra) / RAD) * RAD / 2), dec: (-60 + i * 2.25) * RAD }); if (Math.abs(a[i].x - b[i].x) > wide('斗と牛の間', sz) + 2 && p.alt > 0) spots.push([p.x, p.y]); }
      if (!set('aida', [{ t: '斗と牛の間', sz, c: 'ki' }], spots.filter(([q, y]) => ![...starBox, ...dayBox, ...dots].some((m) => hit(m, { x: q - sz * 2.6, y: y - sz / 2 - 2, w: sz * 5.2, h: sz + 4 }))), [])) {   // 横 1 行に入らない時は 2 行、それも入らない時は縦に
        const H = sz * 5 + 10, mid = (i) => P({ ra: (T0.ra + turn((G0.ra - T0.ra) / RAD) * RAD / 2), dec: (-60 + i * 2.25) * RAD }), W2 = wide('斗と牛', sz), H2 = sz * 2 + 8; let two = false;
        for (let i = 40; i >= 0 && !two; i--) { const p = mid(i), q = { x: p.x - W2 / 2, y: p.y - H2 / 2, w: W2, h: H2 }; if (Math.abs(a[i].x - b[i].x) > W2 - 2 && p.alt > 0 && inside(q) && ![...labels, ...busy, ...starBox, ...dayBox, ...dots].some((m) => hit(q, m, 1))) { labels.push({ ...q, kind: 'aida', rows: ['斗と牛', 'の間'], parts: [{ t: '斗と牛の間', sz, c: 'ki', w: W2 }], H: H2 }); two = true; } }
        for (let i = 0; i <= 40 && !two; i++) { const p = P({ ra: (T0.ra + turn((G0.ra - T0.ra) / RAD) * RAD / 2), dec: (-60 + i * 2.25) * RAD }), q = { x: p.x - sz / 2 - 1, y: p.y - H / 2, w: sz + 2, h: H }; if (p.alt > 0 && inside(q) && ![...labels, ...busy, ...starBox, ...dayBox, ...dots].some((m) => hit(q, m, 1))) { labels.push({ ...q, kind: 'aida', tate: true, parts: [{ t: '斗と牛の間', sz, c: 'ki', w: sz }], H }); break; } }
      } }
    // ほかの日の月。名札に重なる月は描かない
    const moons = days.filter((d) => { const q = box(d.p.x, d.p.y, g); return !labels.some((l) => hit(q, l)) && !busy.some((m) => hit(q, m)); }), discs = moons.map((d) => box(d.p.x, d.p.y, g));
    for (const d of [...moons].sort((m, n) => S.BETWEEN.includes(n.i) - S.BETWEEN.includes(m.i))) {
      const k = g + sz / 2 + 4, gold = S.BETWEEN.includes(d.i), text = d.i + 1 + (G.small ? '' : '日'), ww = wide(text, sz) / 2 + g + 5, block = [...discs, ...starBox, ...dots];
      set('day', [{ t: text, sz, c: gold ? 'ki' : 'usu', w4: gold ? 700 : 400 }], [[d.p.x, d.p.y + k], [d.p.x, d.p.y - k], [d.p.x + ww, d.p.y], [d.p.x - ww, d.p.y], [d.p.x, d.p.y + k + 9], [d.p.x, d.p.y - k - 9], [d.p.x + ww, d.p.y + 9], [d.p.x - ww, d.p.y - 9], [d.p.x + ww, d.p.y - 9], [d.p.x - ww, d.p.y + 9]].filter(([q, y]) => !block.some((m) => hit(m, { x: q - ww + g + 5, y: y - sz / 2 - 2, w: (ww - g - 5) * 2, h: sz + 4 }))), [], { day: d.i });
    }
    const low = !seen.tou && !seen.gyu ? '斗と牛は地平線の下' : !seen.tou ? '斗は地平線の下' : !seen.gyu ? '牛は地平線の下' : '';
    return { G, o, c, put, P, me, up, lines, figs, seen, band, moons, labels, low };
  }
  const api = { size, layout, hit };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiHaichi = api;
})(typeof window !== 'undefined' ? window : globalThis);
