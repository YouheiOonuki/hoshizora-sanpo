'use strict';
/* =================================================================
   本能寺の変の前の日の日食（ブラウザでも Node でも読める）
   ・時刻は、その場所の地方平均時の「0 時からの分」。日付は 0〜10（旧暦の天正 10 年 5 月 25 日〜6 月 6 日。5 = 6 月 1 日）
   ・6 月 1 日 = 1582-06-20（ユリウス暦）= 06-30（今の暦）は国立天文台「日本の暦日データベース」。5 月は 29 日まで
   ・6 月 1 日の太陽と月の重なりは、NASA の日食の表（Five Millennium Canon）のベッセル要素から出す。ΔT も同じ表の 127.5 秒。
     astro.js だけで出すと、最大の時刻が約 2 分早く、食分が 0.017 大きい（tests/anohi-honnoji.test.js で測る）
   ・ほかの日の太陽と月の間隔、太陽の高さと方位は astro.js。どちらも地面から見た値。計算は ../shoku.js
   ================================================================= */
(function (root) {
  const K = typeof module !== 'undefined' ? require('../shoku.js') : root.AnohiShoku, DAY = 86400000, MIN = 60000;
  const PLACES = { kyoto: { id: 'kyoto', name: '京都', lat: 35.0167, lon: 135.75 }, azuchi: { id: 'azuchi', name: '安土', lat: 35.156, lon: 136.139 } };
  const N = 11, DAY1 = 5, T0 = 14 * 60, T1 = 17 * 60, JUL = 10, DT = 127.5;
  const FIRST = Date.UTC(1582, 5, 20) - DAY1 * DAY;                      // 0 日目のユリウス暦の日付（数字だけを借りる）
  /* https://eclipse.gsfc.nasa.gov/SEcat5/catalog.html の CSV の 1582-06-20 の行。t0 は 6 時（TD） */
  const B = { t0: Date.UTC(1582, 5, 30, 6), x: [.299135, .5426896, -.000055, -.00000769], y: [.158155, -.0864109, -.000163, .00000136], d: [23.263029, -.002134, -.000005], mu: [269.37479, 14.99932], l1: [.545055, .0001075, -.0000113], l2: [-.001077, .000107, -.0000113], f1: .0045979, f2: .004575 };

  function date(i) { const d = new Date(FIRST + i * DAY), g = new Date(FIRST + (i + JUL) * DAY); return { i, iso: d.toISOString().slice(0, 10), m: d.getUTCMonth() + 1, d: d.getUTCDate(), gm: g.getUTCMonth() + 1, gd: g.getUTCDate(), lunar: i < DAY1 ? { m: 5, d: 25 + i } : { m: 6, d: i - DAY1 + 1 } }; }
  /** 地方平均時（分）→ 世界時の UNIX ミリ秒 */
  const msOf = (p, i, t) => FIRST + (i + JUL) * DAY + (t - p.lon * 4) * MIN;
  const jst = (p, t) => t + 540 - p.lon * 4;                             // 日本標準時の分

  const look = (p, i, t) => K.look(p, msOf(p, i, t), DT), bessel = (p, t) => K.bessel(B, p, msOf(p, DAY1, t), DT), area = K.area;   // bessel は 6 月 1 日だけ
  function sky(p, i, t) {
    const o = look(p, i, t), e = i === DAY1 ? bessel(p, t) : { gap: o.sep / o.rs, k: o.rm / o.rs, v: o.v, mag: 0 };
    return { i, t, alt: o.alt, az: o.az, sep: i === DAY1 ? e.gap * o.rs : o.sep, gap: e.gap, k: e.k, v: e.v, mag: Math.max(0, e.mag), area: area(e.gap, e.k) };
  }
  /** 食の始め・最大・終わり（分。小数） */
  function times(p) {
    let top = T0; for (let t = T0; t <= T1; t += 1 / 60) if (bessel(p, t).mag > bessel(p, top).mag) top = t;
    const cut = (a, b) => { while (Math.abs(b - a) > 1e-3) { const c = (a + b) / 2; if (bessel(p, c).mag > 0) b = c; else a = c; } return b; };
    return { start: cut(T0, top), top, end: cut(T1, top) };
  }
  const clock = (t) => { const n = Math.round(t); return `午後${Math.floor(n / 60) - 12}時${n % 60 ? String(n % 60) + '分' : ''}`; };
  function parse(d, t, p) {
    const out = { i: null, t: null, p: Object.prototype.hasOwnProperty.call(PLACES, p) ? p : null };
    if (/^1582-06-\d{2}$/.test(d || '')) { const i = +d.slice(8) - 20 + DAY1; if (i >= 0 && i < N) out.i = i; }
    if (/^1[4-7][0-5]\d$/.test(t || '')) { const n = +t.slice(0, 2) * 60 + +t.slice(2); if (n >= T0 && n <= T1) out.t = n; }
    return out;
  }
  const api = { PLACES, N, DAY1, T0, T1, DT, date, jst, look, bessel, area, sky, times, clock, pct: K.pct, way: K.way, parse };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiHonnoji = api;
})(typeof window !== 'undefined' ? window : globalThis);
