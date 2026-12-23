'use strict';
/* =================================================================
   明月記の客星（1054 年の超新星）の空（ブラウザでも Node でも読める）
   ・場所は京都。時刻は京都の地方平均時。丑の時 = 1〜3 時（定時法）
   ・日付は旧暦（天喜 2 年）。西暦はユリウス暦。計算の中だけ、グレゴリオ暦（+6 日）の UNIX ミリ秒にする
   ・旧暦の月初めは国立天文台「日本の暦日データベース」（2026-12-23 に確認）
   ・ΔT は 1409 秒（JPL Horizons が 1054 年 5〜8 月に使う値）
   ・惑星は JPL "Approximate Positions of the Planets" の表 2a・2b（紀元前 3000〜西暦 3000 年）
     https://ssd.jpl.nasa.gov/planets/approx_pos.html
   ・客星の位置は、かに星雲（M1）。明るさは記録の「大如歳星」から、その日の木星と同じにする
   ・見えるか: 等級 + 大気の減光（0.25 等 × (空気の量 − 1)）が、空の明るさで決まる限界の等級より小さい時。
     限界の等級は太陽の高さ −18° で 6 等（国立天文台 暦Wiki「薄明」）、−6° で 1 等とし、間と上を直線で結ぶ目安
   ================================================================= */
function kyakuAstro() { return { DEG, sun, moon, lstRad, altAz, precessor, norm }; }
(function (root) {
  const A = typeof module !== 'undefined' ? require('../../astro.js') : kyakuAstro();
  const { DEG } = A, DAY = 86400000, HOUR = 3600000;
  const PLACE = { name: '京都', lat: 35.02, lon: 135.76 };
  const DT = 1409000, JUL = 6 * DAY, N = 78, H0 = 1, H1 = 5, OX = 3;
  const DAY0 = Date.UTC(1054, 4, 20);                                  // 旧暦 4 月 11 日（ユリウス暦 5 月 20 日の字）
  const MONTHS = [[4, 4, 10], [5, 5, 9], [6, 6, 8], [7, 7, 6]].map(([m, mo, d]) => ({ m, ms: Date.UTC(1054, mo, d) }));
  const sl = Math.sin(PLACE.lat * DEG), cl = Math.cos(PLACE.lat * DEG);

  function date(i) {
    const t = DAY0 + i * DAY, d = new Date(t); let k = MONTHS.length - 1; while (MONTHS[k].ms > t) k--;
    return { i, iso: d.toISOString().slice(0, 10), m: d.getUTCMonth() + 1, d: d.getUTCDate(), lunar: { m: MONTHS[k].m, d: Math.round((t - MONTHS[k].ms) / DAY) + 1 } };
  }
  const msOf = (i, h) => DAY0 + JUL + i * DAY + (h - PLACE.lon / 15) * HOUR;
  const refraction = (h) => (h < -1 ? 0 : 1 / Math.tan((h + 7.31 / (h + 4.4)) * DEG) / 60);
  function look(ra, dec, lst, par) {
    const [a, z] = A.altAz(Math.sin(dec), Math.cos(dec), ra, lst, sl, cl);
    const g = (a - (par ? Math.asin(Math.sin(par) * Math.cos(a)) : 0)) / DEG;
    return { alt: g + refraction(g), az: ((z / DEG) + 360) % 360 };
  }

  /* 惑星: 表 2a [a, e, I, L, ϖ, Ω] と世紀あたりの変化、表 2b [b, c, s, f] */
  const EL = {
    mercury: [[0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819], [0, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182]],
    venus: [[0.72332102, 0.00676399, 3.39777545, 181.97970850, 131.76755713, 76.67261496], [-0.00000026, -0.00005107, 0.00043494, 58517.81560260, 0.05679648, -0.27274174]],
    earth: [[1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389], [-0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.31795260, -0.24123856]],
    mars: [[1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984], [0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431]],
    jupiter: [[5.20248019, 0.04853590, 1.29861416, 34.33479152, 14.27495244, 100.29282654], [-0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619], [-0.00012452, 0.06064060, -0.35635438, 38.35125]],
    saturn: [[9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702], [-0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002], [0.00025899, -0.13434469, 0.87320147, 38.35125]],
  };
  function helio(name, T) {
    const [b, r, x] = EL[name], v = b.map((q, i) => q + r[i] * T), [a, e, I, L, wb, Om] = v;
    let M = L - wb; if (x) M += x[0] * T * T + x[1] * Math.cos(x[3] * T * DEG) + x[2] * Math.sin(x[3] * T * DEG);
    M = A.norm(M * DEG); let E = M; for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const X = a * (Math.cos(E) - e), Y = a * Math.sqrt(1 - e * e) * Math.sin(E), w = (wb - Om) * DEG, O = Om * DEG, i = I * DEG, c = Math.cos, s = Math.sin;
    return [(c(w) * c(O) - s(w) * s(O) * c(i)) * X + (-s(w) * c(O) - c(w) * s(O) * c(i)) * Y, (c(w) * s(O) + s(w) * c(O) * c(i)) * X + (-s(w) * s(O) + c(w) * c(O) * c(i)) * Y, s(w) * s(i) * X + c(w) * s(i) * Y];
  }
  const TO = A.precessor(DAY0 + JUL);                                  // J2000 → 1054 年
  function planet(name, td) {
    const T = (td / DAY + 2440587.5 - 2451545) / 36525, p = helio(name, T), e = helio('earth', T), x = p[0] - e[0], y = p[1] - e[1], z = p[2] - e[2];
    const o = 23.43928 * DEG, Y = y * Math.cos(o) - z * Math.sin(o), Z = y * Math.sin(o) + z * Math.cos(o), del = Math.hypot(x, Y, Z), r = Math.hypot(...p), R = Math.hypot(...e);
    const [ra, dec] = TO(A.norm(Math.atan2(Y, x)), Math.asin(Z / del));
    const i = Math.acos(Math.max(-1, Math.min(1, (r * r + del * del - R * R) / (2 * r * del)))) / DEG, l = 5 * Math.log10(r * del);
    // 明るさ: Mallama & Hilton (2018) の簡略式（astro.js と同じ）。土星は環の傾きを入れない −8.9
    const mag = l + ({ mercury: -0.613 + 0.06328 * i - 0.0016336 * i * i + 3.3644e-5 * i ** 3 - 3.4265e-7 * i ** 4 + 1.6893e-9 * i ** 5 - 3.0334e-12 * i ** 6, venus: -4.384 - 1.044e-3 * i + 3.687e-4 * i * i - 2.814e-6 * i ** 3 + 8.938e-9 * i ** 4, mars: -1.601 + 0.02267 * i - 0.0001302 * i * i, jupiter: -9.395 - 3.7e-4 * i + 6.16e-4 * i * i, saturn: -8.914 + 0.026 * i })[name];
    return { ra, dec, mag };
  }

  const star = (h, d) => TO(h * 15 * DEG, d * DEG);
  const GUEST = star(5 + 34 / 60 + 31.94 / 3600, 22 + 52.2 / 3600);
  const limit = (sunAlt) => (sunAlt > -0.85 ? -99 : Math.min(6, 1 - (sunAlt + 6) * 5 / 12));   // 日の出の後は見えない
  const airmass = (alt) => 1 / (Math.sin(alt * DEG) + 0.50572 * (alt + 6.07995) ** -1.6364);   // Kasten & Young (1989)
  const faint = (mag, alt) => mag + 0.25 * (airmass(Math.max(0, alt)) - 1);
  const seen = (mag, alt, sunAlt) => alt > 0 && faint(mag, alt) < limit(sunAlt);

  /** i 日目（小数は日の間の動き）、h 時の空 */
  function sky(i, h) {
    const f = i - Math.floor(i), ms = msOf(i, h), td = ms + DT, lst = A.lstRad(msOf(Math.floor(i), h), PLACE.lon) + f * 0.9856 * DEG;
    const S = A.sun(td), M = A.moon(td), sun = look(S.ra, S.dec, lst), moon = Object.assign(look(M.ra, M.dec, lst, M.parallax), { illum: M.illum });
    const planets = {}; for (const n of ['mercury', 'venus', 'mars', 'jupiter', 'saturn']) { const p = planet(n, td); planets[n] = Object.assign(look(p.ra, p.dec, lst), { mag: p.mag }); }
    const guest = Object.assign(look(GUEST[0], GUEST[1], lst), { mag: planets.jupiter.mag }); guest.seen = seen(guest.mag, guest.alt, sun.alt);
    const gap = Math.acos(Math.sin(S.dec) * Math.sin(GUEST[1]) + Math.cos(S.dec) * Math.cos(GUEST[1]) * Math.cos(S.ra - GUEST[0])) / DEG;   // 太陽と客星の離れた角度
    return { i, h, lst, sun, moon, planets, guest, gap, limit: limit(sun.alt), ox: h <= OX, at: (ra, dec) => look(ra, dec, lst) };
  }
  /** その日の、丑の時の終わり（3 時）に見えるか */
  const atOx = (i) => sky(i, OX).guest.seen;
  const FIRST = (() => { for (let i = 0; i < N; i++) if (atOx(i)) return i; })();
  /** 日の出（太陽の上の縁が地平線に出る。look は大気差を入れているので、中心の高さが −16′）の時刻と、その時の客星の高さ */
  function dawn(i) {
    let a = 3, b = 7; while (b - a > 1e-4) { const c = (a + b) / 2; if (sky(i, c).sun.alt < -16 / 60) a = c; else b = c; }
    return { h: b, alt: sky(i, b).guest.alt };
  }
  /** 3 時に地平線から出る最初の日（山が無い場合）。前後の数日の差は 1° に満たないので、画面では「ごろ」と書く */
  const RISE = (() => { for (let i = 0; i < N; i++) if (sky(i, OX).guest.alt > 0) return i; })();
  const MID = 4;                                                       // 明月記の「四月中旬」の印を押した時に開く日 = 旧暦 4 月 15 日
  const SONG = 45;                                                     // 『宋史』の至和元年五月己丑 = ユリウス暦 7 月 4 日 = 旧暦 5 月 26 日
  /** 客星が見え始める時刻と、明るくなって見えなくなる時刻（地方平均時の時。無い日は null） */
  function span(i) { let a = null, b = null; for (let m = 0; m <= 360; m++) { const v = sky(i, m / 60).guest.seen; if (v && a == null) a = m / 60; if (v) b = m / 60; } return a == null ? null : [a, b]; }
  const hm = (h) => { const m = Math.round(h * 60); return Math.floor(m / 60) + '時' + String(m % 60).padStart(2, '0') + '分'; };
  function guestText(s) {
    const g = s.guest; if (g.alt <= 0) return '超新星は地平線の下' + Math.max(1, Math.round(-g.alt)) + '°';
    if (!g.seen) return s.sun.alt > -12 ? '超新星は明るい空で見えない' : '超新星は地平線ぎわで見えない';
    return '超新星は' + (g.az < 67.5 ? '北東' : g.az < 112.5 ? '東' : '南東') + '、高さ' + Math.max(1, Math.round(g.alt)) + '°';
  }
  function parse(d, t) {
    const m = /^1054-(\d{2})-(\d{2})$/.exec(d || ''), out = { i: null, h: null };
    if (m) { const x = Date.UTC(1054, +m[1] - 1, +m[2]), i = Math.round((x - DAY0) / DAY); if (new Date(x).toISOString().slice(0, 10) === d && i >= 0 && i < N) out.i = i; }
    const q = /^0([1-5])([0-5]\d)$/.exec(t || ''); if (q) { const h = +q[1] + q[2] / 60; if (h <= H1) out.h = h; }
    return out;
  }
  const api = { N, H0, H1, OX, FIRST, RISE, MID, SONG, dawn, PLACE, date, sky, atOx, span, hm, guestText, parse, star, planet, seen, faint, msOf, RECORD: [0, 9] };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiKyaku = api;
})(typeof window !== 'undefined' ? window : globalThis);
