'use strict';
/* =================================================================
   土佐日記に書かれた月の出入りと地形（ブラウザでも Node でも読める）
   ・承平 5 年 1 月 8 日 = ユリウス暦 935-02-13、1 月 20 日 = 935-02-25。計算の中だけグレゴリオ暦（+5 日）の UNIX ミリ秒にする
   ・時刻は、その点の地方平均時の分（その日の 0 時から）。ΔT は 1965 秒
   ・月の高さは、地面から見た中心の見かけの高さ（視差と大気の浮き上がりを入れる）
   ・点と稜線の表は ten.js（国土地理院の標高タイルから、今の地形で数えた物）。月が出る・入るのは、月の中心が稜線にかかる分
   ================================================================= */
function tosaAstro() { return { DEG, sun, moon, lstRad, altAz }; }
(function (root) {
  const node = typeof module !== 'undefined', A = node ? require('../../astro.js') : tosaAstro(), { TOSA_TEN, TOSA_MAP } = node ? require('./ten.js') : root.TosaTen;
  const { DEG } = A, MIN = 60000, DT = 1965000, RE = 6371000, K = .13;
  const DAYS = {
    8: { lunar: '旧暦1月8日', west: '935年2月13日（今の暦で2月18日）', ms0: Date.UTC(935, 1, 18), from: 22 * 60, to: 26 * 60, rise: false, open: 'maehama' },
    20: { lunar: '旧暦1月20日', west: '935年2月25日（今の暦で3月2日）', ms0: Date.UTC(935, 2, 2), from: 21 * 60, to: 26 * 60, rise: true, open: 'murotsu' },
  };
  const refraction = (h) => (h < -1.5 ? 0 : 1 / Math.tan((h + 7.31 / (h + 4.4)) * DEG) / 60);
  function look(o, par, ms, p) {
    const [a, z] = A.altAz(Math.sin(o.dec), Math.cos(o.dec), o.ra, A.lstRad(ms, p.lo), Math.sin(p.la * DEG), Math.cos(p.la * DEG)), g = (a - par * Math.cos(a)) / DEG;
    return { air: g, alt: g + refraction(g), az: (z / DEG + 360) % 360 };
  }
  /** 日 d の t 分に、点 p から見た月と太陽。size は月の見かけの直径（度） */
  function sky(d, t, p) {
    const ms = DAYS[d].ms0 + (t - p.lo * 4) * MIN, M = A.moon(ms + DT), S = A.sun(ms + DT);
    return { t, moon: Object.assign(look(M, M.parallax, ms, p), { illum: M.illum, size: 2 * Math.asin(.2725 * Math.sin(M.parallax)) / DEG }), sun: look(S, 0, ms, p) };
  }

  /* ---- 点の表 ---- */
  const AB = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', NAME = { maehama: '前浜', tochi: '十市', ike: '池', murotsu: '室津港', tsuro: '津呂', shirahama: '白浜' };
  const unpack = (s, n) => Array.from({ length: n }, (_, i) => { const v = s ? AB.indexOf(s[i * 2]) * 62 + AB.indexOf(s[i * 2 + 1]) : 0; return v ? (v - 1) / 100 - 1 : null; });
  const km = (a, b) => { const x = (b.lo - a.lo) * Math.cos((a.la + b.la) / 2 * DEG), y = b.la - a.la; return { d: Math.hypot(x, y) * DEG * RE / 1000, x, y }; };
  function name(d, p) {                                   // 名前の無い点は、名前の在るいちばん近い場所からの向きと距離で呼ぶ
    if (NAME[p.id]) return NAME[p.id];
    const side = p.id[0], refs = PTS[d].filter((q) => NAME[q.id] && (side === 'h' ? q.id === 'maehama' || q.id === 'tochi' : side === 'e' ? q.id === 'shirahama' : q.id === 'murotsu' || q.id === 'tsuro'));
    const [q, v] = refs.map((r) => [r, km(r, p)]).sort((a, b) => a[1].d - b[1].d)[0], n = side === 'h' ? Math.round(v.d) : Math.round(v.d * 10) / 10, dir = ['東', '北東', '北', '北西', '西', '南西', '南', '南東'][Math.round(Math.atan2(v.y, v.x) / Math.PI * 4 + 8) % 8];
    return (side === 'w' ? '岬の西岸、' : side === 'e' ? '岬の東岸、' : '') + NAME[q.id] + (n < .3 ? 'のそば' : `から${dir}へ${n}km`);
  }
  const PTS = {};
  for (const d of [8, 20]) {
    PTS[d] = TOSA_TEN[d].map((p) => { const n = Math.round((p.k[1] - p.k[0]) * 4) + 1, B = p.r.map((s) => unpack(s, n)); return Object.assign({}, p, { bands: B, top: B[0].map((_, i) => { const v = B.map((b) => b[i]).filter((x) => x != null); return v.length ? Math.max(...v) : null; }), dip: -Math.sqrt(2 * p.eye * (1 - K) / RE) / DEG }); });
    for (const p of PTS[d]) p.name = name(d, p);
  }
  const find = (d, id) => PTS[d].findIndex((p) => p.id === id);
  /** 方位 az の稜線の高さ。0.25° ごとの値の間を、絵の線と同じにまっすぐ結ぶ。海なら水平線 */
  function ridge(p, az) {
    const x = (Math.max(p.k[0], Math.min(p.k[1], az)) - p.k[0]) * 4, n = Math.min(Math.floor(x), p.top.length - 2), f = x - n, at = (v) => (v == null ? p.dip : Math.max(v, p.dip));
    return Math.max(...p.bands.map((b) => at(b[n]) * (1 - f) + at(b[n + 1]) * f));
  }

  /** 月の中心が稜線にかかる時。水平線の側から 1 分ずつたどり、かかった 1 分の中を半分ずつ詰める */
  const memo = new Map();
  function cross(d, i) {
    const key = d + ':' + i; if (memo.has(key)) return memo.get(key);
    const D = DAYS[d], p = PTS[d][i], s = D.rise ? 1 : -1, over = (o) => o.moon.alt >= ridge(p, o.moon.az); let r = null;
    for (let t = D.rise ? D.from : D.to; t >= D.from && t <= D.to && !r; t += s) if (over(sky(d, t, p))) { let a = t - s, b = t; while (Math.abs(b - a) > .01) { const c = (a + b) / 2; if (over(sky(d, c, p))) b = c; else a = c; } r = Object.assign(sky(d, b, p), { sea: p.deg == null }); }
    memo.set(key, r); return r;
  }
  const DIR = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'], dir = (az) => DIR[Math.round(az / 22.5) % 16];
  const verb = (d) => (DAYS[d].rise ? 'から出る' : 'に入る');
  /** 画面の字。山から出る時刻は書かない（論文の実測と 10〜38 分ちがうため） */
  const BACK = { h10: '。手前の土地を除いても、奥の山で1.1°', h19: '。手前の土地を除いても、82km先の山で0.7°' };
  function words(d, i) {
    const p = PTS[d][i], c = cross(d, i), size = p.deg == null ? 0 : p.deg / c.moon.size, at = `${dir(p.az)}（方位${p.az}°）`;
    return { place: p.name, ans: `この場所の計算では、月は${c.sea ? '海' : '山'}${verb(d)}`, more: c.sea ? at + 'は水平線まで海' : `${at}の${p.km}km先に標高${p.m}mの${p.m < 20 ? '土地' : '山'}。見かけの高さは${p.deg.toFixed(1)}°${size < 2 ? `で、水平線との差は月${size.toFixed(1)}個分` : ''}${BACK[p.id] || ''}` };
  }
  function parse(q) { const d = q.get('d') === '8' ? 8 : 20, i = find(d, q.get('p')); return { d, i: i < 0 ? find(d, DAYS[d].open) : i }; }
  /** 緯度と経度 → 地図の座標 */
  const onMap = (d, la, lo) => { const m = TOSA_MAP[d], [a, b, c, e] = m.box; return { x: (lo - a) / (b - a) * m.w, y: (e - la) / (e - c) * m.h }; };
  /** 点から方位 az へ dist km の所（地図の中の短い距離だけ） */
  const ahead = (p, az, dist) => ({ la: p.la + dist * 1000 / RE / DEG * Math.cos(az * DEG), lo: p.lo + dist * 1000 / RE / DEG * Math.sin(az * DEG) / Math.cos(p.la * DEG) });
  const nearest = (d, x, y) => { let b = 0, v = Infinity; PTS[d].forEach((p, i) => { const q = onMap(d, p.la, p.lo), e = Math.hypot(q.x - x, q.y - y); if (e < v) { v = e; b = i; } }); return b; };

  const api = { DAYS, PTS, MAP: TOSA_MAP, NAME, sky, find, ridge, cross, dir, words, parse, onMap, ahead, nearest, km };
  if (node) module.exports = api; else root.AnohiTosa = api;
})(typeof window !== 'undefined' ? window : globalThis);
