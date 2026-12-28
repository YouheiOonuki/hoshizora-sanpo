'use strict';
/* =================================================================
   日本書紀に日食と書かれた 11 の日の、飛鳥の空（ブラウザでも Node でも読める）
   ・巻・年月日と記事の数は、谷川清隆・相馬充「七世紀の日本天文学」（国立天文台報 11 巻、2008）の表 2。
     西暦（ユリウス暦）は、国立天文台「日本の暦日データベース」。持統 8 年 9 月 1 日は、論文の表が 694-09-24、データベースが 694-09-25 で、データベースの日を使う
   ・太陽と月の重なりは、NASA の日食の表のベッセル要素と ΔT（../shoku.js）。太陽の高さと方位、食のない日の月は astro.js
   ・時刻は飛鳥の地方平均時の「0 時からの分」。太陽の高さは、大気の屈折を入れない値。日の出入りは、太陽の上の縁が平らな地平線に来る時
   ・西の稜線（yama.js）を使うのは、欠けたまま日が入る 693-10-05 だけ。ほかの欠けた 4 件は、食の間の太陽の高さが 16°以上ある
   ================================================================= */
(function (root) {
  const K = typeof module !== 'undefined' ? require('../shoku.js') : root.AnohiShoku, Y = typeof module !== 'undefined' ? require('./yama.js') : YAMA, RAD = Math.PI / 180;
  const MIN = 60000, JUL = 3;                                            // 7 世紀は、ユリウス暦の日付に 3 日を足すとグレゴリオ暦
  const ASUKA = { name: '飛鳥', lat: 34.4736, lon: 135.8206 }, RIM = -.85;   // 飛鳥宮跡の付近。RIM は、上の縁が地平線に来る時の中心の高さ（屈折 0.58°と半径 0.27°）
  /* E = https://eclipse.gsfc.nasa.gov/SEcat5/catalog.html の CSV の行。t0 は TD。食がない日は null */
  const L = [
    { maki: 22, era: '推古', lunar: [36, 3, 2], y: 628, m: 4, d: 10, E: { t0: -42340572000000, dt: 4449.4, x: [-.229277, .5072272, 5.08e-05, -8.04e-06], y: [.547989, .2649735, -7.49e-05, -4.41e-06], d: [8.85118, .014459, -2e-06], mu: [210.06895, 15.00446], l1: [.536888, -8.99e-05, -1.24e-05], l2: [-.009204, -8.95e-05, -1.23e-05], f1: .0046325, f2: .0046094 } },
    { maki: 23, era: '舒明', lunar: [8, 1, 1], y: 636, m: 2, d: 12, E: null },
    { maki: 23, era: '舒明', lunar: [9, 3, 2], y: 637, m: 4, d: 1, E: { t0: -42057356400000, dt: 4365.7, x: [-.401481, .5384898, 4.44e-05, -8.28e-06], y: [.657371, .1685452, -6.09e-05, -2.53e-06], d: [5.42147, .015436, -1e-06], mu: [194.30452, 15.00491], l1: [.540929, -9.81e-05, -1.2e-05], l2: [-.005182, -9.76e-05, -1.2e-05], f1: .004644, f2: .0046208 } },
    { maki: 29, era: '天武', lunar: [9, 11, 1], y: 680, m: 11, d: 27, E: { t0: -40679611200000, dt: 3964.6, x: [.019931, .4882448, 4.08e-05, -5.44e-06], y: [.897918, -.1286657, .0001033, 1.57e-06], d: [-21.90995, -.006351, 6e-06], mu: [242.15875, 14.99713], l1: [.574525, -3.26e-05, -1e-05], l2: [.028246, -3.24e-05, -9.9e-06], f1: .0047572, f2: .0047335 } },
    { maki: 29, era: '天武', lunar: [10, 10, 1], y: 681, m: 11, d: 16, E: { t0: -40649029200000, dt: 3955.9, x: [-.154968, .480428, 3.7e-05, -5.44e-06], y: [.258544, -.1664071, .0001122, 2.04e-06], d: [-19.67185, -.009364, 5e-06], mu: [228.10265, 14.9985], l1: [.572572, 7.33e-05, -1.01e-05], l2: [.026303, 7.3e-05, -1e-05], f1: .0047522, f2: .0047285 } },
    { maki: 30, era: '持統', lunar: [5, 10, 1], y: 691, m: 10, d: 27, E: { t0: -40335220800000, dt: 3866.1, x: [-.355629, .5312676, 2.05e-05, -7.5e-06], y: [-.865394, -.1303259, .000136, 1.74e-06], d: [-13.78376, -.013636, 3e-06], mu: [243.7338, 15.00149], l1: [.553277, .0001294, -1.15e-05], l2: [.007104, .0001288, -1.15e-05], f1: .0047353, f2: .0047117 } },
    { maki: 30, era: '持統', lunar: [7, 3, 1], y: 693, m: 4, d: 11, E: { t0: -40289227200000, dt: 3853.0, x: [.350633, .4861464, 5.7e-06, -5.46e-06], y: [-.489755, .139346, -3.01e-05, -1.5e-06], d: [9.46026, .014587, -2e-06], mu: [.17096, 15.00429], l1: [.567377, -3.5e-05, -9.7e-06], l2: [.021134, -3.49e-05, -9.7e-06], f1: .0046332, f2: .0046101 } },
    { maki: 30, era: '持統', lunar: [7, 9, 1], y: 693, m: 10, d: 5, E: { t0: -40273945200000, dt: 3848.7, x: [.116053, .5555832, 9.2e-06, -9.39e-06], y: [.47813, -.1723589, 8.5e-06, 2.82e-06], d: [-5.9956, -.015781, 1e-06], mu: [318.0134, 15.00382], l1: [.536746, -3.05e-05, -1.3e-05], l2: [-.009345, -3.04e-05, -1.29e-05], f1: .0047101, f2: .0046866 } },
    { maki: 30, era: '持統', lunar: [8, 3, 1], y: 694, m: 3, d: 31, E: { t0: -40258641600000, dt: 3844.3, x: [.352195, .4897576, -1.55e-05, -5.73e-06], y: [-1.240828, .1535856, 1.79e-05, -1.75e-06], d: [5.29641, .015496, -1e-06], mu: [359.25903, 15.00478], l1: [.564356, 7.32e-05, -1e-05], l2: [.018127, 7.29e-05, -1e-05], f1: .0046466, f2: .0046235 } },
    { maki: 30, era: '持統', lunar: [8, 9, 1], y: 694, m: 9, d: 25, E: { t0: -40243305600000, dt: 3840.0, x: [.563526, .5315711, -9.7e-06, -8e-06], y: [1.1010669, -.1735167, -5.29e-05, 2.51e-06], d: [-1.81371, -.016125, .0], mu: [182.3024, 15.00436], l1: [.545695, -.0001164, -1.2e-05], l2: [-.000441, -.0001158, -1.19e-05], f1: .0046964, f2: .004673 } },
    { maki: 30, era: '持統', lunar: [10, 7, 1], y: 696, m: 8, d: 4, E: { t0: -40184661600000, dt: 3823.3, x: [-.129293, .4965921, -1.89e-05, -5.58e-06], y: [-.051483, -.097233, -9.41e-05, 1.03e-06], d: [16.78389, -.011429, -4e-06], mu: [89.09894, 15.00208], l1: [.567067, 3.45e-05, -9.7e-06], l2: [.020825, 3.43e-05, -9.7e-06], f1: .0046296, f2: .0046065 } },
  ];
  const DT0 = 4375;                                                      // 食がない 636 年 2 月 12 日に使う ΔT（NASA の表の 636 年 4 月の食の値）
  const p2 = (n) => String(n).padStart(2, '0');
  L.forEach((r, i) => { r.i = i; r.iso = `${r.y}-${p2(r.m)}-${p2(r.d)}`; r.day = Date.UTC(r.y, r.m - 1, r.d + JUL); r.dt = r.E ? r.E.dt : DT0; });
  const msOf = (r, t) => r.day + (t - ASUKA.lon * 4) * MIN;               // 地方平均時（分）→ 世界時の UNIX ミリ秒
  const look = (r, t, dt = r.dt) => K.look(ASUKA, msOf(r, t), dt);

  /** 稜線の高さ（度）。表の外の方位は null */
  function ridge(az) { const q = (az - Y.a0) / Y.step, n = Math.floor(q), f = q - n; return q < 0 || n + 1 >= Y.deg.length ? null : Y.deg[n] * (1 - f) + Y.deg[n + 1] * f; }
  /** 大気の屈折を入れた見かけの高さ */
  const lift = (h) => h + 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * RAD) / 60;
  /** 太陽の円が、全部稜線の下に在るか */
  function hidden(o) {
    if (o.alt > 6 || ridge(o.az - .5) == null || ridge(o.az + .5) == null) return false;
    for (let k = -80; k <= 80; k += 4) if (lift(o.alt + o.rs * Math.cos(k * RAD)) > ridge(o.az + o.rs * Math.sin(k * RAD) / Math.cos(o.alt * RAD))) return false; return true;
  }

  /** その時刻の太陽と月。raw は地平線と山を見ない食分。mag と area は、太陽が地平線の下か山のかげ（hid）に在る時は 0 */
  function sky(r, t, dt = r.dt) {
    const o = look(r, t, dt), e = r.E ? K.bessel(r.E, ASUKA, msOf(r, t), dt) : { gap: o.sep / o.rs, k: o.rm / o.rs, v: o.v, mag: 0 }, up = o.alt > RIM, hid = up && hidden(o), on = up && !hid;
    return { t, up, hid, alt: o.alt, az: o.az, rs: o.rs, gap: e.gap, k: e.k, v: e.v, sep: e.gap * o.rs, raw: e.mag, mag: on ? Math.max(0, e.mag) : 0, area: on ? K.area(e.gap, e.k) : 0 };
  }
  const cut = (f, a, b) => { while (Math.abs(b - a) > 1e-3) { const c = (a + b) / 2; if (f(c)) b = c; else a = c; } return b; };   // f が偽の a と真の b の境
  /** 日の出と日の入り */
  function sun(r, dt = r.dt) { const f = (t) => look(r, t, dt).alt > RIM; return { rise: cut(f, 180, 720), set: cut(f, 1260, 720) }; }
  /** 地球の全体で見て食が最大になる時刻を、飛鳥の時刻で（影の軸が地球の中心に最も近い時） */
  function world(r, dt = r.dt) {
    const g = (q) => Math.hypot(...[r.E.x, r.E.y].map((c) => c.reduceRight((a, k) => a * q + k, 0))); let b = -1; for (let q = -1; q <= 1; q += 1 / 3600) if (g(q) < g(b)) b = q;
    return (r.E.t0 + b * 3600000 - dt * 1000 - r.day) / MIN + ASUKA.lon * 4;
  }
  /** kind: mieru = 飛鳥で太陽が欠けた、yama = 太陽が西の山に全部隠れてから（kakure）欠け始めた、yoru = 食の間、飛鳥は夜、hiru = 食の間、飛鳥は昼だが欠けない、nashi = 食がない。
      at・mag・area は、平らな地平線での値（国立天文台の値と比べるため） */
  function judge(r, dt = r.dt) {
    const s = sun(r, dt); if (!r.E) return { kind: 'nashi', ...s, at: 720 };
    const w = world(r, dt), raw = (t) => sky(r, t, dt).raw, on = (t) => raw(t) > 0; let top = w - 180;
    for (let t = w - 180; t <= w + 180; t++) if (raw(t) > raw(top)) top = t; for (let t = top - 1, z = top + 1; t <= z; t += 1 / 60) if (raw(t) > raw(top)) top = t;
    if (!on(top)) return { kind: look(r, w, dt).alt > RIM ? 'hiru' : 'yoru', ...s, at: w };
    const start = cut(on, top - 150, top), end = cut(on, top + 150, top), a = Math.max(start, s.rise), z = Math.min(end, s.set);
    if (a >= z) return { kind: 'yoru', ...s, at: w };
    const at = Math.min(z, Math.max(a, top)), o = sky(r, at, dt);         // 太陽が地平線の上に在る間で、いちばん欠けた時
    const kakure = end > s.set ? cut((t) => hidden(look(r, t, dt)), s.set - 60, s.set) : null;
    return { kind: kakure != null && start >= kakure ? 'yama' : 'mieru', kakure, ...s, start, end, top, at, setting: end > s.set, rising: start < s.rise, mag: o.raw, area: K.area(o.gap, o.k) };
  }
  const clock = (t) => { const n = Math.round(t), h = Math.floor(n / 60) % 24, m = n % 60; return `${h < 12 ? '午前' : '午後'}${h % 12}時${m ? m + '分' : ''}`; };
  const api = { L, ASUKA, RIM, ridge, lift, msOf, look, sky, sun, world, judge, clock, pct: K.pct, way: K.way, area: K.area };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiNihonshoki = api;
})(typeof window !== 'undefined' ? window : globalThis);
