'use strict';
/* =================================================================
   本能寺の変の前の日の日食（ブラウザでも Node でも読める）
   ・時刻は、その場所の地方平均時の「0 時からの分」。日付は 0〜10（旧暦の天正 10 年 5 月 25 日〜6 月 6 日。5 = 6 月 1 日）
   ・6 月 1 日 = 1582-06-20（ユリウス暦）= 06-30（今の暦）は国立天文台「日本の暦日データベース」。5 月は 29 日まで
   ・6 月 1 日の太陽と月の重なりは、NASA の日食の表（Five Millennium Canon）のベッセル要素から出す。ΔT も同じ表の 127.5 秒。
     astro.js だけで出すと、最大の時刻が約 2 分早く、食分が 0.017 大きい（tests/anohi-honnoji.test.js で測る）
   ・ほかの日の太陽と月の間隔、太陽の高さと方位は astro.js。どちらも地面から見た値
   ================================================================= */
function honnojiAstro() { return { DEG, sun, moon, lstRad, obliquity }; }
(function (root) {
  const A = typeof module !== 'undefined' ? require('../../astro.js') : honnojiAstro();
  const { DEG } = A, DAY = 86400000, MIN = 60000;
  const PLACES = { kyoto: { id: 'kyoto', name: '京都', lat: 35.0167, lon: 135.75 }, azuchi: { id: 'azuchi', name: '安土', lat: 35.156, lon: 136.139 } };
  const N = 11, DAY1 = 5, T0 = 14 * 60, T1 = 17 * 60, JUL = 10, DT = 127.5;
  const FIRST = Date.UTC(1582, 5, 20) - DAY1 * DAY;                      // 0 日目のユリウス暦の日付（数字だけを借りる）
  /* https://eclipse.gsfc.nasa.gov/SEcat5/catalog.html の CSV の 1582-06-20 の行。時刻は 6 時（TD）から数える */
  const B = { t0: 6, x: [.299135, .5426896, -.000055, -.00000769], y: [.158155, -.0864109, -.000163, .00000136], d: [23.263029, -.002134, -.000005], mu: [269.37479, 14.99932], l1: [.545055, .0001075, -.0000113], l2: [-.001077, .000107, -.0000113], f1: .0045979, f2: .004575 };

  const poly = (c, t) => c.reduceRight((a, k) => a * t + k, 0);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, n) => a.map((v) => v * n);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const vec = (o, r) => [r * Math.cos(o.dec) * Math.cos(o.ra), r * Math.cos(o.dec) * Math.sin(o.ra), r * Math.sin(o.dec)];

  function date(i) { const d = new Date(FIRST + i * DAY), g = new Date(FIRST + (i + JUL) * DAY); return { i, iso: d.toISOString().slice(0, 10), m: d.getUTCMonth() + 1, d: d.getUTCDate(), gm: g.getUTCMonth() + 1, gd: g.getUTCDate(), lunar: i < DAY1 ? { m: 5, d: 25 + i } : { m: 6, d: i - DAY1 + 1 } }; }
  /** 地方平均時（分）→ 世界時の UNIX ミリ秒 */
  const msOf = (p, i, t) => FIRST + (i + JUL) * DAY + (t - p.lon * 4) * MIN;
  const jst = (p, t) => t + 540 - p.lon * 4;                             // 日本標準時の分

  /** 地面から見た太陽と月。向き v は、太陽から見た月の方向（真上が 0°、左回り） */
  function look(p, i, t) {
    const ms = msOf(p, i, t), s = A.sun(ms + DT * 1000), m = A.moon(ms + DT * 1000), l = A.lstRad(ms, p.lon), sl = Math.sin(p.lat * DEG), cl = Math.cos(p.lat * DEG);
    const zen = [cl * Math.cos(l), cl * Math.sin(l), sl], S = sub(vec(s, s.dist * 23454.8), zen), M = sub(vec(m, m.distER), zen), u = mul(S, 1 / len(S)), w = mul(M, 1 / len(M));
    const up0 = sub(zen, mul(u, dot(u, zen))), up = mul(up0, 1 / len(up0)), left = cross(up, u), east = [-Math.sin(l), Math.cos(l), 0], north = cross(zen, east);
    const e = A.obliquity(ms), pole = [0, -Math.sin(e), Math.cos(e)], ecl = Math.atan2(dot(cross(pole, u), w), dot(w, u)) / DEG;   // 黄道にそった間隔（東が正）
    return { alt: Math.asin(dot(u, zen)) / DEG, az: (Math.atan2(dot(u, east), dot(u, north)) / DEG + 360) % 360, sep: Math.acos(Math.min(1, dot(u, w))) / DEG, v: (Math.atan2(dot(w, left), dot(w, up)) / DEG + 360) % 360, east: ecl, north: Math.asin(dot(w, pole)) / DEG, rs: Math.asin(109.12 / len(S)) / DEG, rm: Math.asin(.272488 / len(M)) / DEG };
  }
  /** 6 月 1 日の重なり。長さは太陽の半径を 1 にした値 */
  function bessel(p, t) {
    const q = (msOf(p, DAY1, t) - Date.UTC(1582, 5, 30)) / 3600000 + DT / 3600 - B.t0, d = poly(B.d, q) * DEG, H = (poly(B.mu, q) + p.lon - .00417807 * DT) * DEG, f = p.lat * DEG;
    const u = Math.atan(.99664719 * Math.tan(f)), rs = .99664719 * Math.sin(u), rc = Math.cos(u), z = rs * Math.sin(d) + rc * Math.cos(H) * Math.cos(d);
    const X = poly(B.x, q) - rc * Math.sin(H), Y = poly(B.y, q) - (rs * Math.cos(d) - rc * Math.cos(H) * Math.sin(d)), L1 = poly(B.l1, q) - z * B.f1, L2 = poly(B.l2, q) - z * B.f2, r = (L1 + L2) / 2;
    const c = Math.atan2(Math.sin(H), Math.tan(f) * Math.cos(d) - Math.sin(d) * Math.cos(H)), gap = Math.hypot(X, Y) / r, k = (L1 - L2) / (L1 + L2);
    return { gap, k, v: ((Math.atan2(X, Y) - c) / DEG + 360) % 360, mag: (1 + k - gap) / 2 };
  }
  /** 隠れた面積の割合。gap = 中心の間隔、k = 月の半径（どちらも太陽の半径が 1） */
  function area(gap, k) {
    if (gap >= 1 + k) return 0; if (gap <= Math.abs(1 - k)) return Math.min(1, k * k);
    const a = Math.acos((1 + gap * gap - k * k) / (2 * gap)), b = Math.acos((k * k + gap * gap - 1) / (2 * gap * k)); return (a + k * k * b - gap * Math.sin(a)) / Math.PI;
  }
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
  const pct = (v) => Math.round(v * 100) + '%';
  const WAY = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'], way = (az) => WAY[Math.round(az / 22.5) % 16];
  function parse(d, t, p) {
    const out = { i: null, t: null, p: Object.prototype.hasOwnProperty.call(PLACES, p) ? p : null };
    if (/^1582-06-\d{2}$/.test(d || '')) { const i = +d.slice(8) - 20 + DAY1; if (i >= 0 && i < N) out.i = i; }
    if (/^1[4-7][0-5]\d$/.test(t || '')) { const n = +t.slice(0, 2) * 60 + +t.slice(2); if (n >= T0 && n <= T1) out.t = n; }
    return out;
  }
  const api = { PLACES, N, DAY1, T0, T1, DT, date, jst, look, bessel, area, sky, times, clock, pct, way, parse };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiHonnoji = api;
})(typeof window !== 'undefined' ? window : globalThis);
