'use strict';
/* =================================================================
   藤原道長『望月の歌』の夜の月（ブラウザでも Node でも読める）
   ・歌の夜 1018-11-26（ユリウス暦。寛仁 2 年 10 月 16 日）の前後 60 日について、京都の午後 7 時（日本標準時）の月を出す
   ・光っている面の割合・欠けの向き・高さは、京都の地面から見た値（地球の中心から見た値とは最大 0.3 ポイント違う）
   ・地球の自転の遅れ（ΔT）は NASA の式の 1018 年の値 1480 秒
   ・旧暦は国立天文台「日本の暦日データベース」で引いた月初めの日付から数える（2026-12-23 に確認）
   ・比べる幅は、視力 1.0 の定義の視角 1 分（視力検査の値を当てた目安）
   ================================================================= */
function mochiAstro() { return { DEG, sun, moon, lstRad, obliquity }; }
(function (root) {
  const A = typeof module !== 'undefined' ? require('../../astro.js') : mochiAstro();
  const { DEG } = A;
  const DAY = 86400000, HOUR = 3600000, JST = 9 * HOUR, DT = 1480000;
  const JULIAN = 6 * DAY;                                              // 11 世紀のユリウス暦の日付に足すと、JavaScript の日付（グレゴリオ暦）になる
  const PLACE = { name: '京都', lat: 35.02, lon: 135.76 };
  const SPAN = 60, AT = 19, NEAR = .99;
  const UTA = Date.UTC(1018, 10, 26);                                  // 日付の字のまま（ユリウス暦）
  const MONTHS = [[8, 1018, 8, 12], [9, 1018, 9, 12], [10, 1018, 10, 11], [11, 1018, 11, 10], [12, 1019, 0, 9]].map(([m, y, mo, d]) => ({ m, ms: Date.UTC(y, mo, d) }));

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
  const sub = (a, b) => a.map((x, i) => x - b[i]), mul = (a, n) => a.map((x) => x * n);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const vec = (o, r) => [r * Math.cos(o.dec) * Math.cos(o.ra), r * Math.cos(o.dec) * Math.sin(o.ra), r * Math.sin(o.dec)];

  /** 時刻（UNIX ミリ秒）の京都の月。角度は、月を正面に見て右が 0°・下が 90°（画面の向き） */
  function look(ms) {
    const m = A.moon(ms + DT), s = A.sun(ms + DT), l = A.lstRad(ms, PLACE.lon), f = PLACE.lat * DEG;
    const zen = [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)];
    const M = vec(m, m.distER), S = vec(s, s.dist * 23454.8), T = sub(M, zen), MS = sub(S, M), t = mul(T, 1 / len(T));
    const alt = Math.asin(dot(t, zen)) / DEG, up0 = sub(zen, mul(t, dot(t, zen))), up = mul(up0, 1 / len(up0)), right = cross(t, up);
    const ang = (v) => Math.atan2(-dot(v, up), dot(v, right)) / DEG, e = A.obliquity(ms);
    return { alt, illum: (1 - dot(T, MS) / len(T) / len(MS)) / 2, sunward: ang(MS), pole: ang([0, -Math.sin(e), Math.cos(e)]),
      size: 2 * Math.asin(.2725 / len(T)) / DEG * 60 };                 // size: 見かけの直径（分角）
  }
  function lunar(day) { let i = MONTHS.length - 1; while (i > 0 && MONTHS[i].ms > day) i--; return { m: MONTHS[i].m, d: Math.round((day - MONTHS[i].ms) / DAY) + 1 }; }
  function one(k) {
    const day = UTA + k * DAY, d = new Date(day), v = look(day + JULIAN + AT * HOUR - JST), gap = 1 - v.illum;
    return { k, iso: d.toISOString().slice(0, 10), y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), lunar: lunar(day), ...v,
      gap, eye: 1 / v.size, near: v.illum >= NEAR };                    // gap・eye: 月の直径を 1 とした、欠けた幅と、視角 1 分の幅
  }
  const days = () => { const out = []; for (let k = -SPAN; k <= SPAN; k++) out.push(one(k)); return out; };

  /** from から to までで f が負から正（dir=1）、正から負（dir=-1）に変わる時刻 */
  function turn(f, from, to, dir) {
    for (let t = from; t < to; t += 600000) if (f(t) * dir < 0 && f(t + 600000) * dir >= 0) { let a = t, b = t + 600000; while (b - a > 1000) { const c = (a + b) / 2; if (f(c) * dir < 0) a = c; else b = c; } return (a + b) / 2; }
    return null;
  }
  const uta0 = UTA + JULIAN - JST;                                     // 歌の日の 0 時
  /** 満月の瞬間（月と太陽の黄経の差が 180°） */
  const full = () => turn((t) => Math.sin(A.sun(t + DT).lon - A.moon(t + DT).lon) * -1, uta0 - DAY / 2, uta0 + DAY, -1);
  /** 歌の日の朝の月の入り（中心が地平線。大気差 35′8″） */
  const set = () => turn((t) => look(t).alt + 35.13 / 60, uta0, uta0 + DAY / 2, -1);
  /** 京都の地方平均時の字 */
  const hm = (ms) => { const t = new Date(Math.round(ms / 60000 + PLACE.lon * 4) * 60000); return t.getUTCHours() + '時' + t.getUTCMinutes() + '分'; };
  const pct = (o) => (o.illum * 100).toFixed(o.illum >= .9995 ? 2 : 1) + '%';   // 四捨五入で 100.0% になる夜は 2 桁

  /** 目で見た時の丸さ。線は、欠けた幅が視角 1 分の 6 割と 1.5 倍 */
  function eyeText(o) {
    const r = o.gap / o.eye;
    return r < .05 ? 'ほぼ完全な満月' : r < .6 ? '目では満月と見分けにくい' : r < 1.5 ? '目で欠けが分かるかどうかの境目' : '目で見て欠けが分かる';
  }
  /** 日付の文字（YYYY-MM-DD、ユリウス暦）→ k。範囲の外と読めない字は null */
  function parse(s) {
    if (!/^101[89]-\d{2}-\d{2}$/.test(s || '')) return null;
    const t = Date.parse(s + 'T00:00:00Z'), k = Math.round((t - UTA) / DAY);
    return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s && Math.abs(k) <= SPAN ? k : null;
  }
  const api = { days, one, full, set, hm, pct, eyeText, parse, SPAN };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiMochizuki = api;
})(typeof window !== 'undefined' ? window : globalThis);
