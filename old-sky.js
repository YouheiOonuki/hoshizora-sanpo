'use strict';
/* =================================================================
   ほしぞらさんぽ — 古い年（1887 年まで）の日付・時刻と、地球の自転の遅れ（ブラウザでも Node でも読める）
   ・時刻は、その場所の地方平均時（経度 1 度 = 4 分）。古典の空の頁（anohi/）と同じ。日本標準時は 1888-01-01 から
     Intl の Asia/Tokyo は 1887 年までを東京の地方時（+9:18:59）で返すので、京都でも東京の時刻になり、+9:00 とも 19 分ずれる
   ・1582-10-14 までの日付はユリウス暦（国立天文台・JPL Horizons と同じ）。無い日（1582-10-05〜14、2 月 30 日など）は読まない
   ・1888-01-01 からは old() が false、deltaT() が 0 で、今の年の動きには入らない
   ================================================================= */
(function (root) {
  const MIN = 60000, DAY = 86400000, END = Date.UTC(1887, 11, 31, 15);   // 日本標準時の 1888-01-01 0:00
  const GREG = Date.UTC(1582, 9, 15), WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const p2 = (n) => String(n).padStart(2, '0'), old = (ms) => ms < END;

  /** ユリウス暦の日付 → 1970-01-01 からの日数 */
  function julianDay(y, m, d) { const a = m < 3 ? 1 : 0, Y = y + 4800 - a, M = m + 12 * a - 3; return d + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4) - 32083 - 2440588; }
  function julianDate(n) {
    const c = n + 2440588 + 32082, d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    return { y: d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 };
  }
  /** 暦の日付 → その日の 0 時（世界時の UNIX ミリ秒）。無い日は NaN */
  function dayMs(y, m, d) {
    const g = new Date(0); g.setUTCFullYear(y, m - 1, d); const late = `${String(y).padStart(4, '0')}-${p2(m)}-${p2(d)}` >= '1582-10-15', ms = late ? g.getTime() : julianDay(y, m, d) * DAY, q = date(ms);
    return q.y === y && q.m === m && q.d === d ? ms : NaN;
  }
  function date(ms) { if (ms < GREG) return julianDate(Math.floor(ms / DAY)); const g = new Date(ms); return { y: g.getUTCFullYear(), m: g.getUTCMonth() + 1, d: g.getUTCDate() }; }
  /** その場所の地方平均時の部品（main.js の localParts と同じ形）。julian はユリウス暦の日付か */
  function parts(ms, lon) {
    const t = Math.round((ms + lon * 4 * MIN) / 1000) * 1000, q = date(t), s = new Date(t);
    return { year: String(q.y), month: p2(q.m), day: p2(q.d), hour: p2(s.getUTCHours()), minute: p2(s.getUTCMinutes()), weekday: WEEK[((Math.floor(t / DAY) + 4) % 7 + 7) % 7], julian: t < GREG };
  }
  /** 「YYYY-MM-DDTHH:MM」→ UNIX ミリ秒。後ろに Z か ±HH:MM があればその時刻、無ければ地方平均時。1888 年からの字は null（main.js が読む） */
  function read(str, lon) {
    const q = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d)(?::(\d\d)(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)?)?$/.exec(str || '');
    if (!q || +q[1] >= 1888) return null;
    if (q[4] == null || +q[4] > 23 || +q[5] > 59 || +(q[6] || 0) > 59) return NaN;
    const z = q[7], off = !z ? lon * 4 : z === 'Z' ? 0 : (z[0] === '-' ? -1 : 1) * (+z.slice(1, 3) * 60 + +z.slice(4));
    return dayMs(+q[1], +q[2], +q[3]) + ((+q[4] * 60 + +q[5] - off) * 60 + +(q[6] || 0)) * 1000;
  }
  /** 地方平均時の「YYYY-MM-DDTHH:MM」（分は四捨五入しない。画面と同じ字） */
  function write(ms, lon) { const p = parts(ms, lon); return `${p.year.padStart(4, '0')}-${p.month}-${p.day}T${p.hour}:${p.minute}`; }

  const poly = (c, t) => c.reduceRight((a, k) => a * t + k, 0);
  /** 地球の自転の遅れ ΔT（ミリ秒）。Espenak & Meeus の式 https://eclipse.gsfc.nasa.gov/SEhelp/deltatpoly2004.html 。1888 年からは 0（入れない） */
  function deltaT(ms) {
    if (!old(ms)) return 0;
    const y = 1970 + ms / DAY / 365.2425;
    const s = y < -500 ? -20 + 32 * ((y - 1820) / 100) ** 2
      : y < 500 ? poly([10583.6, -1014.41, 33.78311, -5.952053, -.1798452, .022174192, .0090316521], y / 100)
      : y < 1600 ? poly([1574.2, -556.01, 71.23472, .319781, -.8503463, -.005050998, .0083572073], (y - 1000) / 100)
      : y < 1700 ? poly([120, -.9808, -.01532, 1 / 7129], y - 1600)
      : y < 1800 ? poly([8.83, .1603, -.0059285, .00013336, -1 / 1174000], y - 1700)
      : y < 1860 ? poly([13.72, -.332447, .0068612, .0041116, -.00037436, .0000121272, -.0000001699, .000000000875], y - 1800)
      : poly([7.62, .5737, -.251754, .01680668, -.0004473624, 1 / 233174], y - 1860);
    return s * 1000;
  }
  const api = { END, old, parts, read, write, deltaT };
  if (typeof module !== 'undefined') module.exports = api; else root.OldSky = api;
})(typeof window !== 'undefined' ? window : globalThis);
