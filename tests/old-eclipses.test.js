'use strict';
/* 昔の太陽と月: NASA の日食の表（Five Millennium Catalog of Solar Eclipses、Fred Espenak・NASA GSFC
   https://eclipse.gsfc.nasa.gov/SEcat5/ 。2026-12-23 取得）の食の最大の時刻（TD）と比べる。
   astro.js に同じ TD を渡し、影の軸が地球の中心に最も近い時刻を求める。1582-10-15 より前の日付はユリウス暦。
   実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert');
const A = require('../astro.js');

const MIN = 60000;
// [年, 月, 日, TD, ガンマの大きさ, 許す分]。許す分は、その世紀の中心食の全部で測った最大を切り上げた値
const ROWS = [
  [599, 10, 25, '01:32:36', 0.7033, 20],
  [1000, 4, 7, '09:21:38', 0.1892, 14],
  [1183, 11, 17, '03:32:02', 0.7503, 11],
  [1600, 7, 10, '12:35:58', 0.2804, 7],
  [1800, 4, 24, '00:24:00', 0.6125, 5],
  [1900, 5, 28, '14:53:56', 0.3943, 5],
  [1999, 8, 11, '11:04:09', 0.5062, 4],
  [2009, 7, 22, '02:36:25', 0.0698, 4],
  [2017, 8, 21, '18:26:40', 0.4367, 4],
  [2035, 9, 2, '01:56:46', 0.3727, 4],
];
function toMs(y, m, d, hms) {
  const greg = y * 10000 + m * 100 + d >= 15821015;
  if (m <= 2) { y--; m += 12; }
  const a = Math.floor(y / 100), b = greg ? 2 - a + Math.floor(a / 4) : 0;
  const jd0 = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
  const [H, M, S] = hms.split(':').map(Number);
  return (jd0 - 2440587.5) * 86400000 + ((H * 60 + M) * 60 + S) * 1000;
}
const vec = (o, r) => [r * Math.cos(o.dec) * Math.cos(o.ra), r * Math.cos(o.dec) * Math.sin(o.ra), r * Math.sin(o.dec)];
/** 影の軸と地球の中心の距離（地球の半径 = 1） */
function gamma(ms) {
  const s = A.sun(ms), m = A.moon(ms), S = vec(s, s.dist * 23454.8), M = vec(m, m.distER);
  const ax = M.map((x, i) => x - S[i]), len = Math.hypot(...ax), n = ax.map((x) => x / len);
  const t = M.reduce((q, x, i) => q + x * n[i], 0);
  return Math.hypot(...M.map((x, i) => x - t * n[i]));
}
for (const [y, m, d, td, g, tol] of ROWS) {
  test(`${y}-${m}-${d} の日食: 最大の時刻が NASA の表と ${tol} 分以内`, () => {
    const t0 = toMs(y, m, d, td);
    let best = t0;
    for (let k = -180; k <= 180; k++) if (gamma(t0 + k * MIN) < gamma(best)) best = t0 + k * MIN;
    assert.ok(Math.abs(best - t0) <= tol * MIN, `差 ${((best - t0) / MIN).toFixed(0)} 分`);
    assert.ok(Math.abs(gamma(best) - g) < 0.04, `ガンマ ${gamma(best).toFixed(4)}`);
  });
}
