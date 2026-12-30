'use strict';
/* =================================================================
   「菜の花や月は東に日は西に」の空（ブラウザでも Node でも読める）
   ・詠んだ日とされる 1774-05-03 の前後 60 日について、日の入りの時刻の太陽と月の向きと高さを出す
   ・月の位置は tsuki/moonrise.js の moonTopo()（地表から見た高さ）に大気差（Bennett の式）を足す
   ・日の入りは太陽の上の縁が地平線に来る時刻（中心の高さ −(35′8″＋16′)）。山の高さと周りの山は考えない
   ・合う日 = 日の入りに、月が四方の東（真東から左右 45°、方位 45〜135°）の高さ 0〜40° に在る日
   ・旧暦は国立天文台「日本の暦日データベース」で引いた月初めの日付から数える（2026-12-23 に確認）
   ================================================================= */
function soraAstro() { return { DEG, sun, lstRad, altAz }; }
(function (root) {
  const A = typeof module !== 'undefined' ? require('../../astro.js') : soraAstro();
  const R = typeof module !== 'undefined' ? require('../../tsuki/moonrise.js') : root.MoonRise;
  const { DEG } = A;
  const DAY = 86400000, JST = 9 * 3600000;
  const PLACE = { name: '摩耶山', lat: 34.73, lon: 135.20 };
  const SPAN = 60, MAX_ALT = 40, EAST = [45, 135];
  const MADE = Date.UTC(1774, 4, 3);                                   // 安永 3 年 3 月 23 日
  const SEEN = [Date.UTC(1774, 3, 20), Date.UTC(1774, 3, 25)];         // 旧暦 3 月 10〜15 日
  /** 安永 3 年の旧暦の月初め（グレゴリオ暦） */
  const MONTHS = [[1, 1774, 1, 11], [2, 1774, 2, 12], [3, 1774, 3, 11], [4, 1774, 4, 11], [5, 1774, 5, 9]]
    .map(([m, y, mo, d]) => ({ m, ms: Date.UTC(y, mo, d) }));

  function sunAt(ms) {
    const s = A.sun(ms);
    const [alt, az] = A.altAz(Math.sin(s.dec), Math.cos(s.dec), s.ra, A.lstRad(ms, PLACE.lon), Math.sin(PLACE.lat * DEG), Math.cos(PLACE.lat * DEG));
    return { alt: alt / DEG, az: ((az / DEG) + 360) % 360 };
  }
  const SET_ALT = -(R.REFRACTION / DEG + 16 / 60);
  /** その日（日本標準時）の日の入りの時刻（UNIX ミリ秒） */
  function sunset(day) {
    let a = day - JST + 15 * 3600000, b = day - JST + 22 * 3600000;
    while (b - a > 500) { const m = (a + b) / 2; if (sunAt(m).alt > SET_ALT) a = m; else b = m; }
    return (a + b) / 2;
  }
  const refraction = (h) => (h < -1 ? 0 : 1 / Math.tan((h + 7.31 / (h + 4.4)) * DEG) / 60);

  function lunar(day) {
    let i = MONTHS.length - 1;
    while (i > 0 && MONTHS[i].ms > day) i--;
    return { m: MONTHS[i].m, d: Math.round((day - MONTHS[i].ms) / DAY) + 1 };
  }
  function one(k) {
    const day = MADE + k * DAY, ms = sunset(day), t = R.moonTopo(ms, PLACE.lat, PLACE.lon), h = t.alt / DEG;
    const alt = h + refraction(h), az = t.az / DEG, d = new Date(day);
    return { k, iso: d.toISOString().slice(0, 10), m: d.getUTCMonth() + 1, d: d.getUTCDate(), lunar: lunar(day), ms,
      sun: sunAt(ms), moon: { alt, az, illum: t.M.illum }, match: alt > 0 && alt <= MAX_ALT && az >= EAST[0] && az <= EAST[1],
      seen: day >= SEEN[0] && day <= SEEN[1] };
  }
  const days = () => { const out = []; for (let k = -SPAN; k <= SPAN; k++) out.push(one(k)); return out; };
  /** 摩耶山の地方平均時の字 */
  const LMT = PLACE.lon * 4 * 60000, hm = (ms) => { const t = new Date(Math.round((ms + LMT) / 60000) * 60000); return t.getUTCHours() + '時' + String(t.getUTCMinutes()).padStart(2, '0') + '分'; };
  /** 日の入りの時に月が出ていれば、その月の出。まだなら次の月の出（next: 翌日か） */
  function rise(o) {
    const R3 = [-1, 0, 1, 2].map((j) => { const d = new Date(MADE + (o.k + j) * DAY), r = R.moonDay(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), PLACE.lat, PLACE.lon).rise; return r && r.ms; }).filter(Boolean);
    const ms = o.moon.alt > 0 ? R3.filter((t) => t <= o.ms).pop() : R3.find((t) => t > o.ms), day = MADE + o.k * DAY - LMT;
    return ms == null ? null : { ms, next: ms >= day + DAY };
  }
  const riseText = (o) => { const r = rise(o); return r ? (r.next ? '翌日' : '') + hm(r.ms) : ''; };
  /** 月の向きと高さを 1 文に */
  function moonText(o) {
    const a = Math.round(o.moon.alt), z = o.moon.az;
    if (o.moon.alt <= 0) return '月は地平線の下';
    const dir = z < 67.5 ? '北東' : z < 112.5 ? '東' : z < 157.5 ? '南東' : z < 202.5 ? '南' : z < 247.5 ? '南西' : '西';
    return '月は' + dir + '、高さ' + Math.max(1, a) + '°';
  }
  /** 日付の文字（YYYY-MM-DD）→ k。範囲の外と読めない字は null */
  function parse(s) {
    const m = /^1774-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null;
    const t = Date.UTC(1774, +m[1] - 1, +m[2]), k = Math.round((t - MADE) / DAY);
    return new Date(t).toISOString().slice(0, 10) === s && Math.abs(k) <= SPAN ? k : null;
  }
  const api = { days, one, hm, rise, riseText, moonText, parse, SPAN, MAX_ALT, PLACE };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiSora = api;
})(typeof window !== 'undefined' ? window : globalThis);
