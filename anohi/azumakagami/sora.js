'use strict';
/* =================================================================
   吾妻鏡の日食 22 件・月食 37 件と、建長 4 年 2 月 1 日の 1 件、記事の見つからない日食 11 件の、鎌倉の空（ブラウザでも Node でも読める）
   ・記事とベッセル要素は kiji.js（生成物）。太陽と月の重なりは ../shoku.js、月と地球の影の重なりは ../../eclipse.js
   ・時刻は鎌倉の地方平均時で、食の日（r.base）の 0 時からの分。1440 からは次の日。高さは大気の屈折を入れない値、出入りは上の縁が平らな地平線に来る時。山は入れていない
   ================================================================= */
(function (root) {
  const node = typeof module !== 'undefined', K = node ? require('../shoku.js') : root.AnohiShoku, E = node ? require('../../eclipse.js') : root.Eclipse, A = node ? require('../../astro.js') : { DEG, sun, altAz, lstRad }, R = node ? require('./kiji.js') : { KIJI, NAI };
  const MIN = 60000, RIM = -.85, P = { id: 'kamakura', name: '鎌倉', lat: 35.32, lon: 139.55 };                    // data.js の鎌倉と同じ
  const jdn = (iso) => { const [y, m, d] = iso.split('-').map(Number), a = Math.floor((14 - m) / 12), b = y + 4800 - a; return d + Math.floor((153 * (m + 12 * a - 3) + 2) / 5) + 365 * b + Math.floor(b / 4) - 32083; };
  const civ = (j) => { const c = j + 32082, d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153); return { y: d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 }; };
  const year = (iso) => { const y = +iso.slice(0, 4), a = jdn(y + '-01-01'); return y + (jdn(iso) - a) / (jdn(y + 1 + '-01-01') - a); };
  const El = (v) => v && { t0: v[0] * 3600000, dt: v[1], x: v.slice(2, 6), y: v.slice(6, 10), d: v.slice(10, 13), mu: v.slice(13, 15), l1: v.slice(15, 18), l2: v.slice(18, 21), f1: v[21], f2: v[22] };
  const L = R.KIJI.map(([id, wareki, kan, iso, ten, ku, honbun, kokushi, koma, dai, awa, e, base]) => ({ id, sun: id[0] === 'S', kiji: true, tsui: id === 'S追', wareki, kan, iso, ten, ku, honbun, kokushi, koma, dai, awa, E: El(e), base: base || iso }))
    .concat(R.NAI.map(([iso, e]) => ({ id: 'N' + iso, sun: true, kiji: false, tsui: false, wareki: '', kan: '', iso, ten: '', ku: '記事なし', honbun: '', kokushi: '', koma: '', dai: '記事なし', awa: '', E: El(e), base: iso })))
    .sort((a, b) => a.iso < b.iso ? -1 : 1);
  L.forEach((r, i) => { r.i = i; r.y = +r.iso.slice(0, 4); r.x = year(r.iso); r.jd = jdn(r.base); r.day = (r.jd - 2440588) * 86400000; });
  const msOf = (r, t) => r.day + (t - P.lon * 4) * MIN, cut = (f, a, b) => { while (Math.abs(b - a) > 1e-3) { const c = (a + b) / 2; if (f(c)) b = c; else a = c; } return b; };   // f が偽の a と真の b の境
  const deg = (v) => v / A.DEG, turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;
  /** 時刻 t の空。日食は太陽の半径、月食は月の半径が長さの 1。gap は月（地球の影）の中心までの間隔、k はその半径、v は向き（真上が 0°、左回り）。hi は太陽の高さ */
  function sky(r, t) {
    const ms = msOf(r, t);
    if (r.sun) { const o = K.look(P, ms, r.E ? r.E.dt : 560), e = r.E ? K.bessel(r.E, P, ms, r.E.dt) : { gap: 9, k: 1, v: 0, mag: 0 }, mag = Math.max(0, e.mag); return { t, alt: o.alt, az: o.az, hi: o.alt, gap: e.gap, k: e.k, v: e.v, mag, area: mag ? K.area(e.gap, e.k) : 0 }; }
    const e = E.lunar(P, ms), [ma, mz] = e.moon, [sa, sz] = e.axis, dz = sz - mz, up = Math.cos(ma) * Math.sin(sa) - Math.sin(ma) * Math.cos(sa) * Math.cos(dz), right = Math.cos(sa) * Math.sin(dz), s = A.sun(ms + E.deltaT(ms));
    return { t, alt: deg(ma), az: (deg(mz) + 360) % 360, hi: deg(A.altAz(Math.sin(s.dec), Math.cos(s.dec), s.ra, A.lstRad(ms, P.lon), Math.sin(P.lat * A.DEG), Math.cos(P.lat * A.DEG))[0]), gap: e.gap, k: e.k, half: e.half, v: (deg(Math.atan2(-right, up)) + 360) % 360, mag: Math.max(0, e.mag), han: Math.max(0, (1 + e.half - e.gap) / 2), area: e.mag > 0 ? K.area(e.gap, e.k) : 0 };
  }
  /** 地球の全体で見て日食が最大になる時刻 */
  function world(r) { const g = (q) => Math.hypot(...[r.E.x, r.E.y].map((c) => c.reduceRight((a, k) => a * q + k, 0))); let b = -1.5; for (let q = -1.5; q <= 1.5; q += 1 / 60) if (g(q) < g(b)) b = q; for (let q = b - 1 / 60, z = b + 1 / 60; q <= z; q += 1 / 3600) if (g(q) < g(b)) b = q; return (r.E.t0 + b * 3600000 - r.E.dt * 1000 - r.day) / MIN + P.lon * 4; }
  /** kind: kaketa = 鎌倉で欠けた、shita = 食の間、太陽か月が地平線の下、nashi = 鎌倉では欠けない（ほかの土地だけの日食、地球の影の外を通る月、食の無い日）。
      at は、欠けた件は鎌倉で最も欠けた時、ほかは食が最大の時。start・end は食の始めと終わり、a・z はそのうち地平線の上の始めと終わり */
  function judge(r) {
    const f = (t) => sky(r, t), up = (t) => f(t).alt > RIM; let top, w = 0;
    if (r.sun) {
      if (!r.E) return { kind: 'nashi', nai: true, at: 720 }; w = world(r); top = w; for (let t = w - 180; t <= w + 180; t++) if (f(t).mag > f(top).mag) top = t; for (let t = top - 1, z = top + 1; t <= z; t += 1 / 60) if (f(t).mag > f(top).mag) top = t;
      if (!f(top).mag) return { kind: up(w) ? 'nashi' : 'shita', at: w };
    } else {
      top = 1440; for (let t = 300; t <= 2160; t += 15) if (f(t).gap < f(top).gap) top = t; for (let t = top - 15, z = top + 15; t <= z; t += 1 / 12) if (f(t).gap < f(top).gap) top = t;
      if (!f(top).mag) { const han = f(top).han > 0; return { kind: 'nashi', han, nai: !han, at: han ? top : 1440 }; }
    }
    const on = (t) => f(t).mag > 0, start = cut(on, top - 150, top), end = cut(on, top + 150, top), full = f(top).mag >= 1 && !r.sun, zen = (t) => f(t).mag >= 1, A0 = full ? cut(zen, start, top) : 0, Z0 = full ? cut(zen, end, top) : 0, W = [];
    for (let t = start; t <= end; t += 1) if (up(t)) W.push(t);
    if (!W.length) return { kind: 'shita', at: r.sun && !up(w) ? w : top, start, end, full };
    const a = up(start) ? start : cut(up, W[0] - 1, W[0]), z = up(end) ? end : cut(up, W[W.length - 1] + 1, W[W.length - 1]), at = Math.min(z, Math.max(a, top)), o = f(at);
    return { kind: 'kaketa', at, start, end, a, z, rising: a > start, setting: z < end, mag: o.mag, area: o.area, full: full && a < Z0 && z > A0, A0, Z0 };
  }
  L.forEach((r) => { r.j = judge(r); r.kumo = /陰|雨|雲/.test(r.ten) && !/のち晴/.test(r.ten); r.hare = /晴|霽/.test(r.ten) && !r.kumo; });
  const X = L.filter((r) => r.kiji && !r.tsui), N = (f) => X.filter(f).length, mienu = (r) => r.ku === '見えず', ka = (r) => r.j.kind === 'kaketa';
  const KAZU = { kiji: X.length, nisshoku: N((r) => r.sun), gesshoku: N((r) => !r.sun), mieta: N((r) => r.ku === '見えた'), sonohi: N((r) => r.ku === '見えた' && ka(r) && r.base === r.iso), betsu: N((r) => r.ku === '見えた' && ka(r) && r.base !== r.iso), mienu: N(mienu), kakenai: N((r) => mienu(r) && !ka(r)), kumo: N((r) => mienu(r) && ka(r) && r.kumo), hare: N((r) => mienu(r) && ka(r) && r.hare), tenNashi: N((r) => mienu(r) && ka(r) && !r.ten), hoka: N((r) => r.ku === '字のみ' || r.ku === '前後の日'), ten: N((r) => !!r.ten), awanai: N((r) => r.awa === '合わない'), nai: L.filter((r) => !r.kiji).length };
  /** 時刻の字。食の日と違う日は、日付を付ける */
  function clock(r, t) { const n = Math.round(t), q = Math.floor(n / 1440), m = ((n % 1440) + 1440) % 1440, h = Math.floor(m / 60), d = civ(r.jd + q); return `${q || r.base !== r.iso ? `${d.m}月${d.d}日` : ''}${h < 12 ? '午前' : '午後'}${h % 12}時${m % 60 ? m % 60 + '分' : ''}`; }
  /** 始めと終わり。同じ日なら、日付は 1 回 */
  const han = (r, a, b) => { const x = clock(r, a), y = clock(r, b), d = /^\d+月\d+日/, m = d.exec(x); return `${x}〜${m && y.startsWith(m[0]) ? y.replace(d, '') : y}`; };
  const west = (s) => { const [y, m, d] = s.split('-').map(Number); return `${y}年${m}月${d}日`; }, md = (s) => { const [, m, d] = s.split('-').map(Number); return `${m}月${d}日`; };
  /** 画面の字。kiroku は記事の区分と天気、ans は計算の答え（[1] は大きく出す所）、sub は時刻と位置、chu は食の日が記事の日と違う時の断り */
  function words(r) {
    const j = r.j, o = sky(r, j.at), mono = r.sun ? '太陽' : '月', shoku = r.sun ? '日食' : '月食', pos = `${mono}は${K.way(o.az)}、高さ${Math.max(0, Math.round(o.alt))}°`;
    const kiroku = [{ 見えた: '見えた', 見えず: '見えず', 字のみ: 'とだけ書く', 前後の日: '前後の日の記事', 記事なし: '記事なし' }[r.ku], r.ten]; if (r.ku === '字のみ') kiroku[0] = '「月蝕」とだけ';
    const chu = r.base === r.iso ? '' : { S11: '次の月の1日の日食', S14: '前の日の日食', S15: '1日の日食', S17: '次の年の1月1日の日食', M25: '次の夜の月食', M39: '次の夜の月食', M27: '記事の夜に月食はない。11月15日の月食', M48: '記事の夜に月食はない。10月16日の月食' }[r.id] + `（${md(r.base)}）の空`;
    let ans, sub;
    if (j.kind === 'kaketa') { ans = j.full ? ['', '皆既月食', ''] : [`${mono}の直径の`, j.mag < .1 ? (j.mag * 100).toFixed(1) + '%' : K.pct(j.mag), 'が欠けた']; const c = clock(r, j.at), saki = j.rising && j.at - j.a > 1, ato = j.setting && j.z - j.at > 1; sub = saki ? `${clock(r, j.a)}（地方時）に欠けたまま昇り、${c}に最大` : ato ? `${c}（地方時）に最大。${clock(r, j.z)}に欠けたまま沈む` : `${c}（地方時）に最大。${j.rising ? '欠けたまま昇る' : j.setting ? '欠けたまま沈む' : pos}`; }
    else if (j.kind === 'shita') { ans = [`${mono}は地平線の下`]; sub = `${shoku}の最大は${clock(r, j.at)}（地方時）。${mono}は地平線の下${Math.max(1, Math.round(-o.alt))}°`; }
    else if (j.nai) { ans = [`この${r.sun ? '日' : '夜'}に${shoku}はない`]; sub = ''; }
    else if (r.sun) { ans = ['鎌倉では欠けない']; sub = `ほかの土地の日食。最大は${clock(r, j.at)}（地方時）`; }
    else { ans = ['月は欠けない']; sub = `${clock(r, j.at)}（地方時）に、地球の影（本影）の外を通る`; }
    return { kiroku, ans, sub, chu };
  }
  /* 記録と計算が合わない 13 件と、建長 4 年の 1 件の、違う所。[記事, 計算]。計算の {} は、その場で出した値 */
  const f2 = (v) => v.toFixed(2), CHIGAI = {
    M51: ['朝から戌刻（19〜21時）まで雲がなく、食の時に雲と細雨。終わった後に月が出た', (r, j) => `${clock(r, j.start)}に始まり、欠けたまま昇り、${clock(r, j.end)}に終わる`],
    S2: ['食分5分（15が満。0.33）。巳・午（9〜13時）', (r, j) => `食分${f2(j.mag)}。${han(r, j.start, j.end)}`],
    S4: ['食分3分（0.20）', (r, j) => `食分${f2(j.mag)}`],
    S8: ['食分4分（0.27）', (r, j) => `食分${f2(j.mag)}`],
    S20: ['17日に日食', () => '日食は起きない日（新月の日ではない）'],
    M25: ['15日の夜に月食', (r, j) => `次の夜。${han(r, j.start, j.end)}`],
    M27: ['12月15日の夜に月食', (r, j) => `この夜に月食はない。11月15日の夜なら食分${f2(j.mag)}`],
    M29: ['食分9分（0.60）', (r, j) => `食分${f2(j.mag)}`],
    M33: ['「不正現」。天気の字はない', (r, j) => `食分${f2(j.mag)}まで欠けながら沈む`],
    M39: ['14日の夜に皆既', (r, j) => `皆既は次の夜。${han(r, j.start, j.end)}`],
    M41: ['天気は晴。「不正現」', (r, j) => `食分${f2(j.mag)}。${han(r, j.a, j.z)}、欠けたまま沈む`],
    M48: ['9月16日。未刻（13〜15時）に始まり、戌刻に終わる', (r, j) => `この夜に月食はない。10月16日の夜なら皆既で、${han(r, j.start, j.end)}`],
    M60: ['午刻から晴れ。子刻（23〜1時）の月食は「不正見」', (r, j) => `皆既。${han(r, j.start, j.end)}`],
    S追: ['食分3分（0.20）。巳一点（9時ごろ）', (r, j) => `食分${f2(j.mag)}。${han(r, j.start, j.end)}`],
  };
  const chigai = (r) => CHIGAI[r.id] && [CHIGAI[r.id][0], CHIGAI[r.id][1](r, r.j)];
  const HAJIME = '1215-09-09', parse = (d) => { const i = L.findIndex((r) => r.iso === d); return i < 0 ? L.findIndex((r) => r.iso === HAJIME) : i; };
  const api = { P, L, X, KAZU, CHIGAI, RIM, HAJIME, sky, judge, clock, west, words, chigai, han, year, parse, turn, way: K.way };
  if (node) module.exports = api; else root.AnohiAzumakagami = api;
})(typeof window !== 'undefined' ? window : globalThis);
