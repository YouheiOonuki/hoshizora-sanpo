'use strict';
/* =================================================================
   赤壁賦に書かれた月の位置（ブラウザでも Node でも読める）
   ・場所は黄州の赤壁（湖北省黄岡市）。時刻は黄州の地方平均時。旧暦の元豊 5 年 7 月 1〜29 日
   ・7 月 16 日 = ユリウス暦 1082-08-12（簡錦松 2022、8 ページ）。今の暦 = グレゴリオ暦は +6 日。計算の中だけグレゴリオ暦の UNIX ミリ秒にする
   ・ΔT は 1295 秒（JPL Horizons が 1082 年 8 月に使う値）
   ・斗と牛の星: 斗は μ λ φ σ τ ζ Sgr（距星 φ）、牛は α2 β ξ2 π ρ ο Cap（距星 β）。座標は HYG Database v4.1（J2000）
   ・斗と牛の間 = 月の赤経が、斗の距星と牛の距星の間に在る（午後 9 時）
   ================================================================= */
function sekihekiAstro() { return { DEG, sun, moon, lstRad, altAz, precessor }; }
(function (root) {
  const A = typeof module !== 'undefined' ? require('../../astro.js') : sekihekiAstro();
  const { DEG } = A, DAY = 86400000, HOUR = 3600000;
  const PLACE = { name: '黄州の赤壁', lat: 30.45, lon: 114.87 };
  const DT = 1295000, JUL = 6 * DAY, N = 29, FU = 15, H0 = 19, H1 = 29, AT = 21;   // FU = 7 月 16 日。時刻は 19 時〜翌 5 時（29）
  const DAY0 = Date.UTC(1082, 6, 28), sl = Math.sin(PLACE.lat * DEG), cl = Math.cos(PLACE.lat * DEG);
  const refraction = (h) => (h < -1 ? 0 : 1 / Math.tan((h + 7.31 / (h + 4.4)) * DEG) / 60);

  function date(i) { const t = DAY0 + i * DAY, d = new Date(t), g = new Date(t + JUL); return { i, iso: d.toISOString().slice(0, 10), m: d.getUTCMonth() + 1, d: d.getUTCDate(), gm: g.getUTCMonth() + 1, gd: g.getUTCDate(), lunar: { m: 7, d: i + 1 } }; }
  const msOf = (i, h) => DAY0 + JUL + i * DAY + (h - PLACE.lon / 15) * HOUR;
  const lstOf = (i, h) => { const f = i - Math.floor(i); return A.lstRad(msOf(Math.floor(i), h), PLACE.lon) + f * 0.9856 * DEG; };   // 日と日の間は、同じ時刻のまま 1 日ぶん（0.99°）回す
  function look(ra, dec, lst, par) {
    const [a, z] = A.altAz(Math.sin(dec), Math.cos(dec), ra, lst, sl, cl), g = (a - (par ? Math.asin(Math.sin(par) * Math.cos(a)) : 0)) / DEG;
    return { alt: g + refraction(g), air: g, az: ((z / DEG) + 360) % 360 };
  }
  const TO = A.precessor(DAY0 + JUL), star = (h, d) => { const [ra, dec] = TO(h * 15 * DEG, d * DEG); return { ra, dec }; };
  const TOU = { name: '斗', key: 2, p: [[18.229392, -21.058834, 3.84], [18.466179, -25.4217, 2.82], [18.76094, -26.990778, 3.17], [18.92109, -26.296722, 2.05], [19.11567, -27.670423, 3.32], [19.043532, -29.880105, 2.6]], ln: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]] };
  const GYU = { name: '牛', key: 1, p: [[20.300904, -12.544852, 3.58], [20.350187, -14.781367, 3.05], [20.207186, -12.617497, 5.84], [20.455336, -18.211721, 5.08], [20.481004, -17.813687, 4.77], [20.498307, -18.583178, 5.94]], ln: [[0, 1], [1, 2], [1, 3], [3, 5], [5, 4], [4, 1]] };
  for (const s of [TOU, GYU]) s.stars = s.p.map(([h, d, mag]) => Object.assign(star(h, d), { mag }));
  const T0 = TOU.stars[TOU.key], G0 = GYU.stars[GYU.key];
  const sep = (a, b) => Math.acos(Math.max(-1, Math.min(1, Math.sin(a.dec) * Math.sin(b.dec) + Math.cos(a.dec) * Math.cos(b.dec) * Math.cos(a.ra - b.ra)))) / DEG;

  /** i 日目（小数は日の間の動き）、h 時の空。月と星の離れは、黄州の地面から見た値 */
  function sky(i, h) {
    const ms = msOf(i, h), td = ms + DT, lst = lstOf(i, h), S = A.sun(td), M = A.moon(td), v = look(M.ra, M.dec, lst, M.parallax);
    const a = v.air * DEG, z = v.az * DEG, dec = Math.asin(Math.sin(a) * sl + Math.cos(a) * cl * Math.cos(z)), H = Math.atan2(-Math.cos(a) * Math.sin(z), Math.sin(a) * cl - Math.cos(a) * sl * Math.cos(z)), m = { ra: lst - H, dec };   // 地面から見た赤経と赤緯
    const w = (x) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return { i, h, lst, moon: Object.assign(v, { ra: m.ra, dec: m.dec, illum: M.illum }), sun: look(S.ra, S.dec, lst), tou: sep(m, T0), gyu: sep(m, G0), between: w(m.ra - T0.ra) < w(G0.ra - T0.ra), at: (o) => look(o.ra, o.dec, lst) };
  }
  const BETWEEN = Array.from({ length: N }, (_, i) => i).filter((i) => sky(i, AT).between);
  /** その夜に、月の方位がはじめて az を超える時刻（月が出ている間。無い時は null） */
  function reach(i, az) { for (let h = 18; h < 32; h += 1 / 60) { const m = sky(i, h).moon; if (m.alt > 0 && m.az >= az && m.az < az + 5) return h; } return null; }
  /** 月の出（中心が地平線） */
  function rise(i) { let p = sky(i, 12).moon.alt; for (let h = 12; h < 36; h += 1 / 60) { const q = sky(i, h).moon.alt; if (p < 0 && q >= 0) return h; p = q; } return null; }

  const DIR = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'], dir = (az) => DIR[Math.round(az / 22.5) % 16];
  const hm = (h) => { const m = Math.round(h * 60), H = Math.floor(m / 60) % 24; return (H < 12 ? '午前' : '午後') + H % 12 + '時' + (m % 60 ? String(m % 60).padStart(2, '0') + '分' : ''); };
  const moonText = (s) => (s.moon.alt <= 0 ? `月は地平線の下${Math.max(1, Math.round(-s.moon.alt))}°` : `月は${dir(s.moon.az)}、高さ${Math.max(1, Math.round(s.moon.alt))}°`);
  function parse(d, t) {
    const out = { i: null, h: null };
    if (/^1082-0[78]-\d{2}$/.test(d || '')) { const x = Date.parse(d + 'T00:00:00Z'), i = Math.round((x - DAY0) / DAY); if (Number.isFinite(x) && new Date(x).toISOString().slice(0, 10) === d && i >= 0 && i < N) out.i = i; }
    const q = /^(0[0-5]|19|2[0-3])([0-5]\d)$/.exec(t || ''); if (q) { const h = (+q[1] < 12 ? +q[1] + 24 : +q[1]) + q[2] / 60; if (h <= H1) out.h = h; }
    return out;
  }
  const api = { N, FU, H0, H1, AT, PLACE, BETWEEN, TOU, GYU, date, sky, star, reach, rise, hm, dir, moonText, parse };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiSekiheki = api;
})(typeof window !== 'undefined' ? window : globalThis);
