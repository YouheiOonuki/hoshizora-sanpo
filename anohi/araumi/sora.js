'use strict';
/* =================================================================
   芭蕉「荒海や佐渡によこたふ天河」の夜の天の川（ブラウザでも Node でも読める）
   ・場所は 3 つ。時刻はその場所の地方平均時の「0 時からの分」（翌日の午前 1 時 = 1500）。日は 1689 年 1 月 1 日からの日数（今の暦 = グレゴリオ暦）
   ・元禄 2 年 7 月 1 日 = 1689-08-15 は国立天文台「日本の暦日データベース」
   ・天の川は、銀河座標の銀緯 0 度の線（中心の線）。J2000 からその日までの歳差を入れる。幅は計算しない
   ・方位は北 0・東 90（度）。高さは大気による浮き上がりを入れない。月と太陽の出入りの時刻だけ、浮き上がりと半径（0.833 度）を入れる
   ・佐渡の方位は、沢崎鼻・弾埼・姫埼の 3 つの灯台の、いちばん西といちばん東
   ================================================================= */
function araumiAstro() { return { DEG, norm, sun, moon, lstRad, altAz, precessor }; }
(function (root) {
  const A = typeof module !== 'undefined' ? require('../../astro.js') : araumiAstro(), { DEG } = A, DAY = 86400000, MIN = 60000, DT = 10000;
  const DAY0 = Date.UTC(1689, 0, 1), N = 365, L1 = Math.round((Date.UTC(1689, 7, 15) - DAY0) / DAY);       // L1 = 旧暦 7 月 1 日
  const PLACES = {
    izumozaki: { id: 'izumozaki', name: '出雲崎', lat: 37.5416, lon: 138.6861, lunar: 4 },
    naoetsu: { id: 'naoetsu', name: '直江津', lat: 37.1711, lon: 138.2431, lunar: 7 },
    takada: { id: 'takada', name: '高田', lat: 37.11, lon: 138.2558, lunar: 8 },
  };
  const TODAI = [[37.8218128, 138.2052783], [38.3308148, 138.5134701], [38.0869444, 138.5627778]];         // 沢崎鼻・弾埼・姫埼
  const mod = (a) => ((a % 360) + 360) % 360, turn = (a) => mod(a + 180) - 180;
  const vec = (alt, az) => [Math.cos(alt * DEG) * Math.cos(az * DEG), Math.cos(alt * DEG) * Math.sin(az * DEG), Math.sin(alt * DEG)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function bearing(p, la, lo) { const d = (lo - p.lon) * DEG, a = p.lat * DEG, b = la * DEG; return turn(Math.atan2(Math.sin(d) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d)) / DEG); }
  for (const p of Object.values(PLACES)) { const b = TODAI.map(([la, lo]) => bearing(p, la, lo)); p.sado = [Math.min(...b), Math.max(...b)]; p.day = L1 + p.lunar - 1; }      // 北をまたぐので −180〜180 で持つ

  const msOf = (p, d, t) => DAY0 + d * DAY + (t - p.lon * 4) * MIN;
  function look(p, ms, ra, dec) { const [a, z] = A.altAz(Math.sin(dec), Math.cos(dec), ra, A.lstRad(ms, p.lon), Math.sin(p.lat * DEG), Math.cos(p.lat * DEG)); return { alt: a / DEG, az: mod(z / DEG) }; }
  /** 銀河座標（J2000、度）→ 赤経・赤緯（J2000、ラジアン） */
  function gal(l, b) {
    const dg = 27.12825 * DEG, ag = 192.85948 * DEG, k = (122.93192 - l) * DEG, s = Math.sin(b * DEG) * Math.sin(dg) + Math.cos(b * DEG) * Math.cos(dg) * Math.cos(k);
    return [A.norm(ag + Math.atan2(Math.cos(b * DEG) * Math.sin(k), Math.sin(b * DEG) * Math.cos(dg) - Math.cos(b * DEG) * Math.sin(dg) * Math.cos(k))), Math.asin(s)];
  }
  const AXES = [gal(0, 0), gal(90, 0), gal(0, 90)];
  /** 銀河座標の 3 つの軸が、その時の地面から見てどちらを向くか（北・東・上）。星も天の川もこれで回す */
  function frame(p, d, t) { const ms = msOf(p, d, t), P = A.precessor(ms); return AXES.map((q) => { const o = look(p, ms, ...P(...q)); return vec(o.alt, o.az); }); }
  /** J2000 の赤経（時）・赤緯（度）→ 銀河座標の向き */
  const EQ = AXES.map(([a, d]) => [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]);
  const star = (h, d) => { const a = h * 15 * DEG, e = d * DEG, v = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)]; return EQ.map((x) => dot(x, v)); };
  /** 天の川の中心の線の点（銀経 l）の高さと方位 */
  function band(F, l) { const c = Math.cos(l * DEG), s = Math.sin(l * DEG), v = [0, 1, 2].map((i) => F[0][i] * c + F[1][i] * s); return { alt: Math.asin(Math.max(-1, Math.min(1, v[2]))) / DEG, az: mod(Math.atan2(v[1], v[0]) / DEG) }; }

  const moonAt = (p, ms) => { const m = A.moon(ms + DT), o = look(p, ms, m.ra, m.dec); o.alt -= Math.cos(o.alt * DEG) * m.parallax / DEG; o.illum = m.illum; return o; };
  const sunAt = (p, ms) => { const s = A.sun(ms + DT); return look(p, ms, s.ra, s.dec); };
  /** 佐渡の方位 z（度の並び）での中心の線の高さ。n = 銀河の北極の向き（北・東・上）。地平線の上に在る分だけ */
  const sadoAz = (p) => { const [a, b] = p.sado; return Array.from({ length: 41 }, (_, i) => a + (b - a) * i / 40); };
  function over(n, az) { const H = az.map((z) => Math.atan(-(n[0] * Math.cos(z * DEG) + n[1] * Math.sin(z * DEG)) / n[2]) / DEG), up = H.filter((h) => h > 0); return up.length ? { lo: Math.min(...up), hi: Math.max(...up), all: up.length === H.length } : null; }
  /** その場所・日・時刻の空。north / south = 帯が地平線と交わる方位、top = いちばん高い所、gap = 佐渡（高さ 1 度）から中心の線までの最小の角、over = 佐渡の方位での中心の線の高さ（地平線の上に在る分だけ） */
  function sky(p, d, t) {
    const ms = msOf(p, d, t), F = frame(p, d, t), n = F[2], node = Math.atan2(n[1], n[0]) / DEG, north = Math.abs(turn(node + 90)) < 90 ? mod(node + 90) : mod(node - 90);
    const az = sadoAz(p);
    return { F, moon: moonAt(p, ms), sun: sunAt(p, ms), north, south: mod(north + 180), top: { alt: 90 - Math.abs(Math.asin(n[2]) / DEG), az: mod(n[2] > 0 ? node + 180 : node) },
      gap: Math.min(...az.map((z) => Math.abs(Math.asin(dot(n, vec(1, z))) / DEG))), over: over(n, az) };
  }
  const find = (f, sign, from, to) => { let q = f(from); for (let t = from + 10; t <= to; t += 10) { const v = f(t); if (q * sign < 0 && v * sign >= 0) { let a = t - 10, b = t; while (b - a > .01) { const c = (a + b) / 2; if (f(c) * sign >= 0) b = c; else a = c; } return b; } q = v; } return null; };
  /** 日の入りと、翌朝の日の出（分）。3 つの場所の 1 年では、16 時〜20 時と 4 時〜8 時に収まる */
  const suns = new Map();
  function night(p, d) { const k = p.id + d; if (!suns.has(k)) { const s = (t) => sunAt(p, msOf(p, d, t)).alt + .833; suns.set(k, { set: find(s, -1, 960, 1200), rise: find(s, 1, 1680, 1920) }); } return suns.get(k); }
  /** 正午から翌日の正午までの出入り（分）。無い時は null */
  const memo = new Map();
  function events(p, d) {
    const k = p.id + d; if (memo.has(k)) return memo.get(k);
    const m = (t) => moonAt(p, msOf(p, d, t)).alt + .833;
    const o = { ...night(p, d), moonrise: find(m, 1, 720, 2160), moonset: find(m, -1, 720, 2160) }; memo.set(k, o); return o;
  }
  const range = (p, d) => { const e = night(p, d); return [Math.ceil(e.set), Math.floor(e.rise)]; };
  /** 中心の線が、佐渡の方向の幅の全部で「低い所」を通るか。高さは画面の字と同じ 1 度の丸め。
      5〜23 度は、Q-2705 の下調べが「低い所」とした 3 つの日（出雲崎・午後 9 時の 4/16・5/1・5/16）の高さの、いちばん下といちばん上 */
  const LOW = [5, 23], low = (o) => !!o && o.all && Math.round(o.lo) >= LOW[0] && Math.round(o.hi) <= LOW[1];
  /** その場所・その時刻で「低い所」を通る日の並び [[始まりの日, 終わりの日], …]。その時刻がまだ夜でない日は、日を動かした時の画面と同じに、日の入りか日の出へ寄せる */
  function lowDays(p, t) {
    const az = sadoAz(p), out = [];
    for (let d = 0; d < N; d++) {
      const [a, b] = range(p, d), ms = msOf(p, d, Math.max(a, Math.min(b, t))), o = look(p, ms, ...A.precessor(ms)(...AXES[2])); if (!low(over(vec(o.alt, o.az), az))) continue;
      const q = out[out.length - 1]; if (q && q[1] === d - 1) q[1] = d; else out.push([d, d]);
    }
    return out;
  }

  /* ---- 字 ---- */
  const DIR = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'], dir = (az) => DIR[Math.round(mod(az) / 22.5) % 16];
  function clock(t) { const n = Math.round(t) % 1440, h = Math.floor(n / 60), m = n % 60; return (h < 12 ? '午前' : '午後') + h % 12 + '時' + (m ? m + '分' : ''); }
  function date(d) { const g = new Date(DAY0 + d * DAY), l = d - L1 + 1; return { m: g.getUTCMonth() + 1, d: g.getUTCDate(), iso: g.toISOString().slice(0, 10), lunar: l >= 1 && l <= 12 ? l : null }; }      // 旧暦は、暦日データベースで見た 12 日分だけ
  const r = Math.round, span = (a, b) => (r(a) === r(b) ? `${r(a)}°` : `${r(a)}〜${r(b)}°`);
  function words(p, d, t) {
    const s = sky(p, d, t), o = date(d), e = events(p, d), T = s.top.alt, w = `${mod(r(p.sado[0]))}〜${mod(r(p.sado[1]))}°`;
    const way = T >= 60 ? '頭の上の近く' : `${dir(s.top.az)}の${T < 30 ? '低い空' : '空'}`, m = s.moon, rise = e.moonrise != null && t < e.moonrise && e.moonrise < e.rise, set = e.moonset != null && t >= e.moonset && e.moonset > e.set;      // その夜の間の出入りだけを書く
    return {
      day: `1689年${o.m}月${o.d}日`, lunar: o.lunar ? `旧暦7月${o.lunar}日` : '', time: clock(t),
      ans: `この場所・この時刻の計算では、天の川は${dir(s.north)}の地平線から${way}を通り、${dir(s.south)}へ。`,
      sado: s.over ? (s.over.all ? `佐渡の方向（${w}）では、高さ${span(s.over.lo, s.over.hi)}の所を通る。` : `佐渡の方向（${w}）の一部で、高さ${Math.max(1, r(s.over.hi))}°までの所を通る。`) : `佐渡の方向（${w}）からは、いちばん近い所でも${r(s.gap)}°離れている。`,
      foot: `${r(s.north) % 360}°と${r(s.south) % 360}°`, top: `${r(T)}°（${dir(s.top.az)}）`,
      moon: m.alt > -.833 ? `${dir(m.az)}、高さ${Math.max(0, r(m.alt))}°` : '地平線の下' + (rise ? `（${clock(e.moonrise)}に出る）` : set ? `（${clock(e.moonset)}に沈んだ）` : ''),
    };
  }
  /** URL の ?p=場所&d=1689-08-18&t=2100（翌日の午前は 0000〜） */
  function parse(q) {
    const id = q.get('p'), p = Object.prototype.hasOwnProperty.call(PLACES, id) ? PLACES[id] : PLACES.izumozaki; let d = p.day, t = 21 * 60; const D = q.get('d') || '', T = q.get('t') || '';
    if (/^1689-\d{2}-\d{2}$/.test(D)) { const x = Date.parse(D + 'T00:00:00Z'); if (Number.isFinite(x) && new Date(x).toISOString().slice(0, 10) === D) d = (x - DAY0) / DAY; }
    if (/^([01]\d|2[0-3])[0-5]\d$/.test(T)) { t = +T.slice(0, 2) * 60 + +T.slice(2); if (t < 720) t += 1440; }
    const [a, b] = range(p, d); return { p, d, t: Math.max(a, Math.min(b, t)) };
  }
  const query = (p, d, t) => `?p=${p.id}&d=${date(d).iso}&t=${String(Math.floor(t / 60) % 24).padStart(2, '0')}${String(t % 60).padStart(2, '0')}`;
  const api = { PLACES, N, L1, sky, frame, band, star, events, range, LOW, low, lowDays, words, date, clock, dir, vec, turn, mod, parse, query };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiAraumi = api;
})(typeof window !== 'undefined' ? window : globalThis);
