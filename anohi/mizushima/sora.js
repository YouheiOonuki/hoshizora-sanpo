'use strict';
/* =================================================================
   水島の戦いの日の日食と、空の明るさ（ブラウザでも Node でも読める）
   ・時刻は水島の地方平均時の「0 時からの分」。寿永 2 年閏 10 月 1 日 = 1183-11-17（ユリウス暦。国立天文台「日本の暦日データベース」）
   ・太陽と月の重なりは、NASA の日食の表（Five Millennium Canon）のベッセル要素。ΔT も同じ表の 777.5 秒。計算は ../shoku.js
   ・晴れた空の照度は、太陽の高さから出す。式は米海軍天文台の Circular No. 171（Janiczek・DeYoung、1987）のプログラムの REFR と ATMOS。
     雲で割る数（薄い雲 2、ふつうの雲 3、黒い層雲 10）と、夜空の 0.0005 ルクスも同じ資料。式が合わせてあるのは、太陽が地平線の下 12° まで
   ・日食の間の照度 = その高さの太陽の照度 × 隠れていない面積の割合。太陽の縁が中央より暗い事は入れていない
   ================================================================= */
(function (root) {
  const K = typeof module !== 'undefined' ? require('../shoku.js') : root.AnohiShoku, MIN = 60000, RAD = Math.PI / 180;
  const P = { lat: 34.52, lon: 133.67 }, KYOTO = { lat: 35.01, lon: 135.76 }, T0 = 600, T1 = 810, DT = 777.5, RIM = -.8333, NIGHT = .0005;
  const DAY = Date.UTC(1183, 10, 24);                                    // グレゴリオ暦に延ばした日付
  /* https://eclipse.gsfc.nasa.gov/SEcat5/catalog.html の CSV の 1183-11-17 の行。t0 は 4 時（TD） */
  const B = { t0: DAY + 4 * 3600000, x: [.459264, .501642, .000039, -.00000628], y: [.641914, -.157987, .0001001, .00000212], d: [-20.54113, -.008249, .000005], mu: [243.03612, 14.99812], l1: [.563674, -.0001192, -.0000107], l2: [.017449, -.0001186, -.0000107], f1: .0047484, f2: .0047248 };

  const msOf = (t, p) => DAY + (t - (p || P).lon * 4) * MIN, jst = (t, p) => t + 540 - (p || P).lon * 4;
  const alt = (t) => K.look(P, msOf(t), DT).alt;
  /** 晴れた空の照度（ルクス）。h は太陽の高さ（度。大気の屈折を入れない値） */
  function lux(h) {
    const a = h < -5 / 6 ? h : h + 1 / Math.tan((h + 8.6 / (h + 4.42)) * RAD) / 60, u = Math.sin(a * RAD), X = 753.66156, s = Math.asin(X * Math.cos(a * RAD) / (X + 1)), m = X * (Math.cos(s) - u) + Math.cos(s);
    return 133775 * (Math.exp(-.21 * m) * u + .0289 * Math.exp(-.042 * m) * (1 + (a + 90) * u / 57.29578)) + NIGHT;
  }
  const half = (f, a, b) => { while (Math.abs(b - a) > 1e-3) { const c = (a + b) / 2; if (f(c)) a = c; else b = c; } return (a + b) / 2; };
  /** 日の入り（太陽の上の縁が平らな地平線に来る時） */
  const SET = half((t) => alt(t) > RIM, 900, 1100);
  /** 同じ日の午後、晴れた空の照度が e になる時刻と、日の入りからの分（前が負） */
  function same(e) { const t = half((v) => lux(alt(v)) > e, 730, SET + 60); return { t, d: t - SET, alt: alt(t) }; }

  /** その時刻の日食。rest は残る光（隠れていない面積の割合） */
  function sky(t, dt) {
    const q = dt == null ? DT : dt, o = K.look(P, msOf(t), q), e = K.bessel(B, P, msOf(t), q), rest = 1 - K.area(e.gap, e.k), full = lux(o.alt), now = full * rest;
    return { t, alt: o.alt, az: o.az, gap: e.gap, k: e.k, v: e.v, mag: Math.max(0, e.mag), rest, full, lux: now };
  }
  /** 食の始め・最大・終わり（分） */
  function times(dt, p) {
    const q = dt == null ? DT : dt, w = p || P, f = (t) => K.bessel(B, w, msOf(t, w), q).mag; let top = T0; for (let t = 540; t <= 840; t += 1 / 60) if (f(t) > f(top)) top = t;
    return { start: half((t) => f(t) <= 0, top - 150, top), top, end: half((t) => f(t) > 0, top, top + 150) };
  }
  /** 絵の明るさ（0〜1）。照度の対数に比例。0 は月のない夜、1 は太陽が真上の晴れた昼 */
  const LO = Math.log10(NIGHT), HI = Math.log10(lux(90)), tone = (e) => Math.max(0, Math.min(1, (Math.log10(e) - LO) / (HI - LO)));

  const clock = (t) => { const n = Math.round(t), h = Math.floor(n / 60), m = n % 60; return n === 720 ? '正午' : `${h < 12 ? '午前' : '午後'}${h <= 12 ? h : h - 12}時${m ? m + '分' : ''}`; };
  const sig = (e) => { if (e < 1) return String(+e.toPrecision(1)); const n = 10 ** Math.max(0, Math.floor(Math.log10(e)) - 1), v = e < 10 ? +e.toFixed(1) : Math.round(e / n) * n; return v.toLocaleString('en-US'); };
  const from = (d) => { const n = Math.round(Math.abs(d)), h = Math.floor(n / 60), m = n % 60; return !n ? '日の入りのころ' : `日の入りの約${h ? h + '時間' : ''}${m ? m + '分' : ''}${d < 0 ? '前' : '後'}`; };
  function parse(s) { if (!/^1[0-3][0-5]\d$/.test(s || '')) return null; const n = +s.slice(0, 2) * 60 + +s.slice(2); return n >= T0 && n <= T1 ? n : null; }
  const api = { P, KYOTO, T0, T1, DT, SET, NIGHT, jst, alt, lux, same, sky, times, tone, clock, sig, from, parse, pct: K.pct, way: K.way };
  if (typeof module !== 'undefined') module.exports = api; else root.AnohiMizushima = api;
})(typeof window !== 'undefined' ? window : globalThis);
