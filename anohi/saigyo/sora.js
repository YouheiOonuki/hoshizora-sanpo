'use strict';
/* =================================================================
   西行が亡くなった日の月（ブラウザでも Node でも読める）
   ・場所は弘川寺（大阪府河南町）。時刻は弘川寺の地方平均時。旧暦の文治 6 年 2 月 1〜30 日の午後 9 時を並べる
   ・日付は旧暦。西暦はユリウス暦（今の暦 = グレゴリオ暦は +7 日）。計算の中だけグレゴリオ暦の UNIX ミリ秒にする
   ・2 月 1 日 = 1190-03-08（ユリウス暦）は国立天文台「日本の暦日データベース」。2 月は 30 日まで（『澹庵歌話』「今年二月大也」）
   ・ΔT は 947 秒（JPL Horizons が 1190 年 3 月に使う値）。NASA の式だと 766 秒で、満月の時刻が 3 分遅くなる
   ・光っている面の割合・欠けの向き・高さは、弘川寺の地面から見た値
   ================================================================= */
function saigyoAstro() { return { DEG, sun, moon, lstRad, altAz, precessor, obliquity }; }
(function (root) {
  const A = typeof module !== 'undefined' ? require('../../astro.js') : saigyoAstro();
  const { DEG } = A, DAY = 86400000, HOUR = 3600000;
  const PLACE = { name: '弘川寺', lat: 34.46, lon: 135.66 };
  const DT = 947000, JUL = 7 * DAY, N = 30, AT = 21, DEATH = 15, BUDDHA = 14;   // DEATH = 2 月 16 日、BUDDHA = 2 月 15 日
  const DAY0 = Date.UTC(1190, 2, 8), sl = Math.sin(PLACE.lat * DEG), cl = Math.cos(PLACE.lat * DEG);

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
  const sub = (a, b) => a.map((x, i) => x - b[i]), mul = (a, n) => a.map((x) => x * n);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const vec = (o, r) => [r * Math.cos(o.dec) * Math.cos(o.ra), r * Math.cos(o.dec) * Math.sin(o.ra), r * Math.sin(o.dec)];
  const refraction = (h) => (h < -1 ? 0 : 1 / Math.tan((h + 7.31 / (h + 4.4)) * DEG) / 60);

  function date(i) { const t = DAY0 + i * DAY, d = new Date(t), g = new Date(t + JUL); return { i, iso: d.toISOString().slice(0, 10), m: d.getUTCMonth() + 1, d: d.getUTCDate(), gm: g.getUTCMonth() + 1, gd: g.getUTCDate(), lunar: { m: 2, d: i + 1 } }; }
  const msOf = (i, h) => DAY0 + JUL + i * DAY + (h - PLACE.lon / 15) * HOUR;
  const lstOf = (i, h) => { const f = i - Math.floor(i); return A.lstRad(msOf(Math.floor(i), h), PLACE.lon) + f * 0.9856 * DEG; };   // 日と日の間は、同じ時刻のまま 1 日ぶん（0.99°）回す

  /** i 日目（小数は日の間の動き）の h 時の月。向きの角度は、月を正面に見て右が 0°・下が 90°（画面の向き） */
  function look(i, h) {
    const ms = msOf(i, h), m = A.moon(ms + DT), s = A.sun(ms + DT), l = lstOf(i, h);
    const zen = [cl * Math.cos(l), cl * Math.sin(l), sl], M = vec(m, m.distER), T = sub(M, zen), MS = sub(vec(s, s.dist * 23454.8), M), t = mul(T, 1 / len(T));
    const g = Math.asin(dot(t, zen)) / DEG, up0 = sub(zen, mul(t, dot(t, zen))), up = mul(up0, 1 / len(up0)), right = cross(t, up);
    const ang = (v) => Math.atan2(-dot(v, up), dot(v, right)) / DEG, e = A.obliquity(ms), east = [-Math.sin(l), Math.cos(l), 0], north = cross(zen, east);
    const illum = (1 - dot(T, MS) / len(T) / len(MS)) / 2;
    return { i, h, alt: g + refraction(g), air: g, az: (Math.atan2(dot(t, east), dot(t, north)) / DEG + 360) % 360, illum, sunward: ang(MS), pole: ang([0, -Math.sin(e), Math.cos(e)]) };
  }
  const TO = A.precessor(DAY0 + JUL);
  const star = (h, d) => TO(h * 15 * DEG, d * DEG);
  function place(ra, dec, i, h) { const [a, z] = A.altAz(Math.sin(dec), Math.cos(dec), ra, lstOf(i, h), sl, cl); return { alt: a / DEG + refraction(a / DEG), az: (z / DEG + 360) % 360 }; }

  /** f が負から正（dir=1）、正から負（dir=-1）に変わる時刻（h は 2 月 1 日の 0 時から数えた時間） */
  function turn(f, a0, b0, dir) { for (let t = a0; t < b0; t += .25) if (f(t) * dir < 0 && f(t + .25) * dir >= 0) { let a = t, b = t + .25; while (b - a > 1e-4) { const c = (a + b) / 2; if (f(c) * dir < 0) a = c; else b = c; } return b; } return null; }
  /** 満月の瞬間（地球の中心から見た月と太陽の黄経の差が 180°） */
  const FULL = turn((t) => { const ms = msOf(0, t) + DT; return Math.sin(A.moon(ms).lon - A.sun(ms).lon); }, 10 * 24, 20 * 24, -1);
  /** その日の正午から翌日の正午までの、月の出と月の入り（中心が地平線） */
  const rise = (i) => turn((t) => look(0, t).alt, i * 24 + 12, i * 24 + 36, 1), set = (i) => turn((t) => look(0, t).alt, i * 24 + 12, i * 24 + 36, -1);

  const pct = (o) => (o.illum * 100).toFixed(1) + '%';
  /** 満月の瞬間までの長さ。半日より近い時は時間、遠い時は日 */
  function untilFull(i, h) {
    const d = FULL - (i * 24 + h), a = Math.abs(d), side = d > 0 ? '前' : '後';
    return '満月の約' + (a < 1 ? Math.round(a * 6) * 10 + '分' : a < 12 ? Math.round(a) + '時間' : Math.round(a / 24) + '日') + side;
  }
  function parse(s) {
    if (!/^1190-0[34]-\d{2}$/.test(s || '')) return null; const t = Date.parse(s + 'T00:00:00Z'), i = Math.round((t - DAY0) / DAY);
    return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s && i >= 0 && i < N ? i : null;
  }
  const api = { N, AT, DEATH, BUDDHA, PLACE, FULL, date, look, star, place, rise, set, pct, untilFull, parse };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiSaigyo = api;
})(typeof window !== 'undefined' ? window : globalThis);
