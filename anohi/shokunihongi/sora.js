'use strict';
/* =================================================================
   続日本紀の日食の記事 72 件と、記事の無い 14 件の、都の空（ブラウザでも Node でも読める）
   ・記事とベッセル要素は kiji.js（生成物）、太陽と月の重なりは ../shoku.js、太陽の高さは astro.js
   ・時刻は都の地方平均時の「0 時からの分」。1440 以上は次の日。太陽の高さは大気の屈折を入れない値、日の出入りは太陽の上の縁が平らな地平線に来る時。山は入れていない
   ================================================================= */
(function (root) {
  const node = typeof module !== 'undefined', K = node ? require('../shoku.js') : root.AnohiShoku, R = node ? require('./kiji.js') : KIJI, MIN = 60000, RIM = -.85;
  /* 都の座標は、日本語版ウィキペディアの各項目。from からその都。難波・紫香楽に移った 744〜745 年に当たる件は無い */
  const MIYAKO = [
    { id: 'fujiwara', name: '藤原京', ima: '奈良県橿原市', from: '694-12-30', to: '710-04-13', lat: 34.50194, lon: 135.80722 },
    { id: 'heijo', name: '平城京', ima: '奈良市', from: '710-04-13', to: '741-01-01', lat: 34.6911, lon: 135.7956 },
    { id: 'kuni', name: '恭仁京', ima: '京都府木津川市', from: '741-01-01', to: '744-03-01', lat: 34.76556, lon: 135.86278 },
    { id: 'heijo', name: '平城京', ima: '奈良市', from: '745-06-01', to: '784-12-01', lat: 34.6911, lon: 135.7956 },
    { id: 'nagaoka', name: '長岡京', ima: '京都府向日市・長岡京市', from: '784-12-01', to: '794-11-18', lat: 34.9435, lon: 135.70317 },
  ];
  const jdn = (iso) => { const [y, m, d] = iso.split('-').map(Number), a = Math.floor((14 - m) / 12), b = y + 4800 - a; return d + Math.floor((153 * (m + 12 * a - 3) + 2) / 5) + 365 * b + Math.floor(b / 4) - 32083; };
  /** 年の帯の上の位置（年。小数） */
  const year = (iso) => { const y = +iso.slice(0, 3), a = jdn(y + '-01-01'); return y + (jdn(iso) - a) / (jdn(y + 1 + '-01-01') - a); };
  const L = R.map(([iso, maki, wareki, kan, e], i) => {
    const E = Array.isArray(e) ? { t0: e[0] * 3600000, dt: e[1], x: e.slice(2, 6), y: e.slice(6, 10), d: e.slice(10, 13), mu: e.slice(13, 15), l1: e.slice(15, 18), l2: e.slice(18, 21), f1: e[21], f2: e[22] } : null;
    const [y, m, d] = iso.split('-').map(Number); return { i, iso, y, m, d, maki, kan, wareki: wareki.replace(/(\D)1年/, '$1元年'), E, near: E ? null : e, m0: MIYAKO.find((q) => iso >= q.from && iso < q.to), day: (jdn(iso) - 2440588) * 86400000, x: year(iso) };
  });
  const msOf = (r, t) => r.day + (t - r.m0.lon * 4) * MIN, look = (r, t) => K.look(r.m0, msOf(r, t), r.E ? r.E.dt : 3500);
  const cut = (f, a, b) => { while (Math.abs(b - a) > 1e-3) { const c = (a + b) / 2; if (f(c)) b = c; else a = c; } return b; };   // f が偽の a と真の b の境
  function sky(r, t) {
    const o = look(r, t), e = r.E ? K.bessel(r.E, r.m0, msOf(r, t), r.E.dt) : { gap: 9, k: 1, v: 0, mag: 0 }, raw = Math.max(0, e.mag);
    return { t, alt: o.alt, az: o.az, up: o.alt > RIM, gap: e.gap, k: e.k, v: e.v, mag: raw, area: raw ? K.area(e.gap, e.k) : 0 };
  }
  /** 地球の全体で見て食が最大になる時刻（都の時刻） */
  function world(r) { const g = (q) => Math.hypot(...[r.E.x, r.E.y].map((c) => c.reduceRight((a, k) => a * q + k, 0))); let b = -1.5; for (let q = -1.5; q <= 1.5; q += 1 / 60) if (g(q) < g(b)) b = q; for (let q = b - 1 / 60, z = b + 1 / 60; q <= z; q += 1 / 3600) if (g(q) < g(b)) b = q; return (r.E.t0 + b * 3600000 - r.E.dt * 1000 - r.day) / MIN + r.m0.lon * 4; }
  /** kind: kaketa = 都で欠けた、yoru = 食が最大のころ、都では太陽が地平線の下、hiru = 都は昼だが欠けない、nashi = その日に食が無い。at は、欠けた日は都で最も欠けた時、ほかは食が最大の時（食の無い日は正午） */
  function judge(r) {
    if (!r.E) return { kind: 'nashi', at: 720 };
    const w = world(r), raw = (t) => K.bessel(r.E, r.m0, msOf(r, t), r.E.dt).mag, on = (t) => raw(t) > 0; let top = w - 180;
    for (let t = w - 180; t <= w + 180; t++) if (raw(t) > raw(top)) top = t; for (let t = top - 1, z = top + 1; t <= z; t += 1 / 60) if (raw(t) > raw(top)) top = t;
    if (!on(top)) return { kind: look(r, w).alt > RIM ? 'hiru' : 'yoru', at: w };
    const start = cut(on, top - 150, top), end = cut(on, top + 150, top), f = (t) => look(r, t).alt > RIM, rise = cut(f, 180, 720), set = cut(f, 1260, 720), a = Math.max(start, rise), z = Math.min(end, set);
    if (a >= z) return { kind: 'yoru', at: w };
    const at = Math.min(z, Math.max(a, top)), o = sky(r, at); return { kind: 'kaketa', at, start, end, rise, set, rising: start < rise, setting: end > set, mag: o.mag, area: o.area };
  }
  L.forEach((r) => { r.j = judge(r); });
  const N = (f) => L.filter(f).length, kiji = (r) => r.maki > 0, KAZU = { kiji: N(kiji), kaketa: N((r) => kiji(r) && r.j.kind === 'kaketa'), yoru: N((r) => r.j.kind === 'yoru'), hiru: N((r) => r.j.kind === 'hiru'), nashi: N((r) => r.j.kind === 'nashi'), nai: N((r) => !kiji(r)) };
  const clock = (t) => { const n = Math.round(t), h = Math.floor(n / 60) % 24, m = n % 60; return `${n >= 1440 ? '次の日の' : ''}${h < 12 ? '午前' : '午後'}${h % 12}時${m ? m + '分' : ''}`; };
  const west = (s) => { const [y, m, d] = s.split('-').map(Number); return `${y}年${m}月${d}日`; };
  /** 画面の字。ans は答え（b は大きく出す所）、sub は時刻と太陽の位置 */
  function words(r) {
    const j = r.j, o = sky(r, j.at), pos = `太陽は${K.way(o.az)}、高さ${Math.max(0, Math.round(o.alt))}°`;
    if (j.kind === 'kaketa') return { ans: ['太陽の直径の', j.mag < .1 ? (j.mag * 100).toFixed(1) + '%' : K.pct(j.mag), 'が欠けた'], sub: `${clock(j.at)}（地方時）に最大。${j.rising ? '欠けたまま昇る' : j.setting ? '欠けたまま沈む' : pos}` };
    if (j.kind === 'yoru') { const d = -o.alt, p = o.t % 1440 > 720; return { ans: [d > 6 ? '都は夜' : p ? '都は日の入りの後' : '都は日の出の前'], sub: `食が最大の${clock(j.at)}（地方時）、太陽は地平線の下${Math.max(1, Math.round(d))}°` }; }
    if (j.kind === 'hiru') return { ans: ['昼だが、都では欠けない'], sub: `食が最大の${clock(j.at)}（地方時）、${pos}` };
    return { ans: ['この日に食はない'], sub: `${r.near < r.iso ? '1か月前' : '1か月後'}の${west(r.near)}に食がある（日本では見えない）` };
  }
  const parse = (d) => { const i = L.findIndex((r) => r.iso === d); return i < 0 ? L.findIndex((r) => r.iso === '734-12-30') : i; };
  const api = { L, MIYAKO, KAZU, RIM, sky, judge, look, clock, west, words, year, parse, pct: K.pct, way: K.way };
  if (node) module.exports = api; else root.AnohiShokuNihongi = api;
})(typeof window !== 'undefined' ? window : globalThis);
