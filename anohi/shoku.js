'use strict';
/* =================================================================
   日食の計算。本能寺の変の前日（honnoji/）と、日本書紀の日食（nihonshoki/）が使う（ブラウザでも Node でも読める）
   ・時刻 ms は世界時の UNIX ミリ秒（日付はグレゴリオ暦に延ばした物）、dt は ΔT（秒）、場所 p は { lat, lon }
   ・食 E は NASA の日食の表（Five Millennium Canon）のベッセル要素。t0 は要素の基準の時刻（TD。UNIX ミリ秒と同じ数え方）
   ================================================================= */
(function (root) {
  const A = typeof module !== 'undefined' ? require('../astro.js') : { DEG, sun, moon, lstRad, obliquity };
  const RAD = A.DEG;
  const poly = (c, t) => c.reduceRight((a, k) => a * t + k, 0);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, n) => a.map((v) => v * n);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const vec = (o, r) => [r * Math.cos(o.dec) * Math.cos(o.ra), r * Math.cos(o.dec) * Math.sin(o.ra), r * Math.sin(o.dec)];

  /** 地面から見た太陽と月（astro.js）。向き v は、太陽から見た月の方向（真上が 0°、左回り） */
  function look(p, ms, dt) {
    const s = A.sun(ms + dt * 1000), m = A.moon(ms + dt * 1000), l = A.lstRad(ms, p.lon), sl = Math.sin(p.lat * RAD), cl = Math.cos(p.lat * RAD);
    const zen = [cl * Math.cos(l), cl * Math.sin(l), sl], S = sub(vec(s, s.dist * 23454.8), zen), M = sub(vec(m, m.distER), zen), u = mul(S, 1 / len(S)), w = mul(M, 1 / len(M));
    const up0 = sub(zen, mul(u, dot(u, zen))), up = mul(up0, 1 / len(up0)), left = cross(up, u), east = [-Math.sin(l), Math.cos(l), 0], north = cross(zen, east);
    const e = A.obliquity(ms), pole = [0, -Math.sin(e), Math.cos(e)], ecl = Math.atan2(dot(cross(pole, u), w), dot(w, u)) / RAD;   // 黄道にそった間隔（東が正）
    return { alt: Math.asin(dot(u, zen)) / RAD, az: (Math.atan2(dot(u, east), dot(u, north)) / RAD + 360) % 360, sep: Math.acos(Math.min(1, dot(u, w))) / RAD, v: (Math.atan2(dot(w, left), dot(w, up)) / RAD + 360) % 360, east: ecl, north: Math.asin(dot(w, pole)) / RAD, rs: Math.asin(109.12 / len(S)) / RAD, rm: Math.asin(.272488 / len(M)) / RAD };
  }
  /** 太陽と月の重なり（ベッセル要素）。長さは太陽の半径を 1 にした値。z は影の軸の向きの高さで、負なら太陽は地平線の下 */
  function bessel(E, p, ms, dt) {
    const q = (ms + dt * 1000 - E.t0) / 3600000, d = poly(E.d, q) * RAD, H = (poly(E.mu, q) + p.lon - .00417807 * dt) * RAD, f = p.lat * RAD;
    const u = Math.atan(.99664719 * Math.tan(f)), rs = .99664719 * Math.sin(u), rc = Math.cos(u), z = rs * Math.sin(d) + rc * Math.cos(H) * Math.cos(d);
    const X = poly(E.x, q) - rc * Math.sin(H), Y = poly(E.y, q) - (rs * Math.cos(d) - rc * Math.cos(H) * Math.sin(d)), L1 = poly(E.l1, q) - z * E.f1, L2 = poly(E.l2, q) - z * E.f2, r = (L1 + L2) / 2;
    const c = Math.atan2(Math.sin(H), Math.tan(f) * Math.cos(d) - Math.sin(d) * Math.cos(H)), gap = Math.hypot(X, Y) / r, k = (L1 - L2) / (L1 + L2);
    return { gap, k, v: ((Math.atan2(X, Y) - c) / RAD + 360) % 360, mag: (1 + k - gap) / 2, z };
  }
  /** 隠れた面積の割合。gap = 中心の間隔、k = 月の半径（どちらも太陽の半径が 1） */
  function area(gap, k) {
    if (gap >= 1 + k) return 0; if (gap <= Math.abs(1 - k)) return Math.min(1, k * k);
    const a = Math.acos((1 + gap * gap - k * k) / (2 * gap)), b = Math.acos((k * k + gap * gap - 1) / (2 * gap * k)); return (a + k * k * b - gap * Math.sin(a)) / Math.PI;
  }
  const pct = (v) => Math.round(v * 100) + '%';
  const WAY = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'], way = (az) => WAY[Math.round(az / 22.5) % 16];
  const api = { look, bessel, area, pct, way };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiShoku = api;
})(typeof window !== 'undefined' ? window : globalThis);
