'use strict';
/* 837 年（平安京）、684 年（飛鳥）、1222 年（鎌倉）のハレー彗星の空の計算（ブラウザでも Node でも読める。astro.js・old-sky.js・kidou.js の後に読む）
   ・彗星は JPL Horizons の表（kidou.js、3 時間ごと）を補い、astro.js の歳差と恒星時で方位と高さにする
   ・太陽・月は astro.js。昔の地球の自転の遅れ（ΔT）は old-sky.js
   ・時刻はその場所の地方平均時。日付はユリウス暦。尾は向き（太陽の反対側）だけで、長さは出さない */
(function (root) {
  const node = typeof module !== 'undefined', O = node ? require('../../old-sky.js') : root.OldSky, KI = node ? require('./kidou.js') : KIDOU;
  const A = node ? require('../../astro.js') : { DEG, sun, moon, planet, lstRad, altAz, precessor, norm };
  const RAD = Math.PI / 180, MIN = 60000, AU = 149597870.7, turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;
  /** 3 つの年。d0 はユリウス暦の初めの日、n は日数、end は m 月の末日、face は彗星が地平線の下の時に向く方位 */
  const NEN = {
    837: { id: '837', place: '平安京', loc: 'kyoto', lat: 35.02, lon: 135.76, y: 837, m: 4, d0: 8, n: 10, end: 30, face: 150 },
    684: { id: '684', place: '飛鳥', loc: 'asuka', lat: 34.4736, lon: 135.8206, y: 684, m: 9, d0: 4, n: 10, end: 30, face: 300 },
    1222: { id: '1222', place: '鎌倉', loc: 'kamakura', lat: 35.32, lon: 139.55, y: 1222, m: 9, d0: 7, n: 30, end: 30, face: 260 },
  };
  /** 記事の字と、その夜 */
  const KIJI = [
    { id: 'tounan', nen: '837', i: 4, t: 1140, ji: '彗星見于東南', yaku: '彗星が東南に見えた' },
    { id: 'koubou', nen: '837', i: 4, t: 1260, ji: '其光芒東至天涯', yaku: '光の尾は東へ、空の果てまで届いた' },
    { id: 'gekkou', nen: '837', i: 9, t: 1140, ji: '為月光所奪', yaku: '月の光のために見えにくかった' },
    { id: 'seihoku', nen: '684', i: 3, t: 1140, ji: '彗星出于西北', yaku: '彗星が西北に出た' },
    { id: 'inu', nen: '1222', i: 1, t: 1160, ji: '彗星見戌方', yaku: '彗星が戌の方（西北西）に見えた' },
    { id: 'isshaku', nen: '1222', i: 14, t: 1160, ji: '彗星光纔一尺余', yaku: '彗星の光はわずか一尺あまり' },
    { id: 'hitsujisaru', nen: '1222', i: 22, t: 1160, ji: '彗星猶見坤方', yaku: '彗星はまだ坤の方（南西）に見えた。計算した方角は、それより西' },
    { id: 'miezu', nen: '1222', i: 28, t: 1160, ji: '彗星変不見', yaku: '彗星は見えなくなった' },
  ];
  const p2 = (n) => String(n).padStart(2, '0'), HOUI = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
  const houi = (az) => HOUI[Math.round((((az % 360) + 360) % 360) / 45) % 8];
  function date(N, i) {
    const over = N.d0 + i > N.end, m = N.m + over, d = N.d0 + i - (over ? N.end : 0); let old;
    if (N.y === 1222) old = `貞応元年8月${i + 1}日`; else if (N.y === 684) old = `天武13年7月${d + 16}日`; else old = d === 8 ? '承和4年2月晦日' : `承和4年3月${d - 8}日`;
    return { i, y: N.y, m, d, iso: `${String(N.y).padStart(4, '0')}-${p2(m)}-${p2(d)}`, old, west: `${N.y}年${m}月${d}日` };
  }
  /** 日と、0 時からの分（地方平均時）→ 世界時のミリ秒 */
  const ut = (N, i, t) => O.read(`${date(N, i).iso}T00:00Z`, 0) + (t - N.lon * 4) * MIN;
  const vec = (ra, dec) => [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)], sph = (v) => [Math.atan2(v[1], v[0]), Math.asin(v[2] / Math.hypot(...v))];
  /** 表の間を 3 次で補う → J2000 の赤経・赤緯（ラジアン）と距離（天文単位） */
  function comet(N, ms) {
    const K = KI[N.id], from = O.read(`${String(K.y).padStart(4, '0')}-${p2(K.m)}-${p2(K.d)}T${p2(K.h)}:00Z`, 0), u = (ms - from) / (K.step * 3600000);
    if (u < 0 || u > K.rows.length - 1) return null;
    const j = Math.max(0, Math.min(K.rows.length - 4, Math.floor(u) - 1)), v = [0, 0, 0]; let dist = 0;
    for (let a = 0; a < 4; a++) { let w = 1; for (let b = 0; b < 4; b++) if (b !== a) w *= (u - j - b) / (a - b); const r = K.rows[j + a], p = vec(r[0] * RAD, r[1] * RAD); for (let c = 0; c < 3; c++) v[c] += w * p[c] * r[2]; }
    dist = Math.hypot(...v); return { ra: sph(v)[0], dec: sph(v)[1], dist };
  }
  /** 地平線の近くの、大気の浮き上がり */
  const lift = (h) => (h < -1 ? h : h + 1 / Math.tan((h + 7.31 / (h + 4.4)) * RAD) / 60);
  const hvec = (o) => vec(o.az * RAD, o.alt * RAD), angle = (a, b) => { const p = hvec(a), q = hvec(b); return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) / RAD; };
  const cache = new Map();
  /** 年 N、i 日目、t 分の空。alt は大気なし、air は浮き上がり入り */
  function sky(N, i, t) {
    const ms = ut(N, i, t), tt = ms + O.deltaT(ms), lst = A.lstRad(ms, N.lon), sl = Math.sin(N.lat * RAD), cl = Math.cos(N.lat * RAD);
    let prec = cache.get(N.id); if (!prec) cache.set(N.id, prec = A.precessor(ms));
    const at = (ra, dec, par = 0) => { let [a, z] = A.altAz(Math.sin(dec), Math.cos(dec), ra, lst, sl, cl); a = (a - par * Math.cos(a)) / RAD; return { alt: a, air: lift(a), az: ((z / RAD) % 360 + 360) % 360 }; };
    const s = A.sun(tt), m = A.moon(tt), c = comet(N, ms), sun = at(s.ra, s.dec), moon = at(m.ra, m.dec, m.parallax || 0), [cr, cd] = prec(c.ra, c.dec), co = { ...at(cr, cd), km: c.dist * AU };
    const apart = Math.acos(Math.max(-1, Math.min(1, vec(s.ra, s.dec).reduce((a, v, k) => a + v * vec(m.ra, m.dec)[k], 0))));
    moon.illum = (1 - Math.cos(apart)) / 2;
    // 尾の向き: 彗星から、太陽と反対へ空の大円をまっすぐ。k 度の所の高さと方位
    const p = hvec(co), q = hvec(sun), pq = p[0] * q[0] + p[1] * q[1] + p[2] * q[2], n = p.map((v, k) => pq * v - q[k]), L = Math.hypot(...n), e = n.map((v) => v / L);
    const tail = (k) => { const v = p.map((a, j) => a * Math.cos(k * RAD) + e[j] * Math.sin(k * RAD)), [z, a] = sph(v); return { alt: a / RAD, air: lift(a / RAD), az: (z / RAD + 360) % 360 }; };
    return { N, i, t, ms, tt, prec, at, sun, moon, comet: co, tail, gap: angle(co, moon), dark: sun.alt < -6 };
  }
  /** 尾の向きの線が地平線に届く所の方位。届かなければ null */
  function hem(o) { for (let k = 1; k < 120; k++) { const v = o.tail(k); if (v.alt <= 0) return v.az; } return null; }
  const hm = (t) => `${Math.floor(t / 60) % 24}:${p2(Math.round(t) % 60)}`;
  const clock = (t) => `午${t < 720 ? '前' : '後'}${Math.floor(t / 60) % 12}時${t % 60 ? `${t % 60}分` : ''}`;
  /** ?d=0837-04-12&t=1900 → 年・日・分 */
  function parse(d, t) {
    const m = /^0?(837|684|1222)-(\d\d)-(\d\d)$/.exec(d || ''), h = /^([01]\d|2[0-3])([0-5]\d)$/.exec(t || ''); if (!m) return null;
    const N = NEN[m[1]], i = +m[3] - N.d0 + (+m[2] === N.m + 1 ? N.end : 0); if (i < 0 || i >= N.n || +date(N, i).iso.slice(5, 7) !== +m[2] || date(N, i).d !== +m[3]) return null;
    return { nen: N.id, i, t: h ? +h[1] * 60 + +h[2] : 1140 };
  }
  const api = { NEN, KIJI, date, ut, comet, sky, hem, houi, hm, clock, parse, turn, lift, angle, RAD };
  if (node) module.exports = api; else root.AnohiHalley = api;
})(typeof window !== 'undefined' ? window : globalThis);
