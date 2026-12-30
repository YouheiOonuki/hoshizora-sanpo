'use strict';
/* 天文カレンダーのうち、計算で出す現象と、見える高さ（東京）。日付の表は持たない。期間を渡せば何年でも出る
 * - meets: 月と惑星、惑星どうしの接近／occultations: 月が明るい星・すばるをかくす現象（星の食）
 * - moonFestivals: 中秋の名月・十三夜・伝統的七夕の日付／penumbral: 半影月食
 * - dusk: 惑星の高さと明るさ（日の入り 30 分後・日の出 30 分前）
 * 高さは大気差なし。国立天文台の値とは tests/computed-events.test.js で突き合わせる */
const A = require('../astro.js');
const E = require('./events.js');
const R = require('../tsuki/moonrise.js');

const { DEG } = A, MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, JST = 9 * HOUR, HALF = 30 * MIN;
const PLANETS = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];
const jstDate = ms => new Date(ms + JST).toISOString().slice(0, 10);
const noonOf = date => Date.parse(date + 'T12:00:00+09:00');

/** この高さ（度）より低い天体は「低くて見つけにくい」。国立天文台が 2026・2027 年の水星の最大離角 12 回に付けた
 * 「見つけやすい」（計算で 9.7° 以上）と「観察は難しい」（6.7° 以下）の間 */
const LOW = 8;
/** 接近の行に出す離角の上限（度）。月と惑星／惑星どうし */
const MOON_MAX = 10.5, PLANET_MAX = 5;

/* ---------------- 位置（東京、地表から見た高さと方位。度） ---------------- */
const P = E.TOKYO;
function horizontal(ra, dec, ms) {
  const [alt, az] = A.altAz(Math.sin(dec), Math.cos(dec), ra, A.lstRad(ms, P.lon), Math.sin(P.lat * DEG), Math.cos(P.lat * DEG));
  return { alt: alt / DEG, az: ((az / DEG) % 360 + 360) % 360 };
}
const starAt = ([ra, dec], ms) => horizontal(...A.precessor(ms)(ra * DEG, dec * DEG), ms);
const planetAt = (id, ms) => { const q = A.planet(id, ms, A.precessor(ms)); return { ...horizontal(q.ra, q.dec, ms), mag: q.mag }; };
function moonAt(ms) {
  const m = R.moonTopo(ms, P.lat, P.lon);
  return { alt: m.alt / DEG, az: m.az / DEG, radius: Math.asin(1737.4 / 6378.14 * Math.sin(m.M.parallax) * (1 + Math.sin(m.alt) * Math.sin(m.M.parallax))) / DEG };
}
function separation(a, b) {
  const c = Math.sin(a.alt * DEG) * Math.sin(b.alt * DEG) + Math.cos(a.alt * DEG) * Math.cos(b.alt * DEG) * Math.cos((a.az - b.az) * DEG);
  return Math.acos(Math.max(-1, Math.min(1, c))) / DEG;
}
/** その日の日の入り（evening）か日の出。中心の高さ −0.8333° */
function sunEdge(date, evening) {
  let a = noonOf(date), b = a + (evening ? 12 : -12) * HOUR;
  while (Math.abs(b - a) > 1000) { const m = (a + b) / 2; if (E.sunAlt(m) > -0.8333) a = m; else b = m; }
  return (a + b) / 2;
}
/** 惑星の高さと明るさ: 日の入り 30 分後（evening）か日の出 30 分前 */
function dusk(planet, date, evening) {
  const ms = sunEdge(date, evening) + (evening ? HALF : -HALF);
  return { ms, ...planetAt(planet, ms) };
}

/* ---------------- 夜ごとに、2 つの天体がいちばん近く見える時刻 ---------------- */
/** その日の夜（日の入り 30 分後〜翌日の日の出 30 分前）を 10 分きざみで */
function nightTimes(date) {
  const s = sunEdge(date, true) + HALF, e = sunEdge(jstDate(noonOf(date) + DAY), false) - HALF, out = [];
  for (let t = Math.ceil(s / (10 * MIN)) * 10 * MIN; t <= e; t += 10 * MIN) out.push(t);
  return out;
}
/** 見る時刻: 23 時までに高さ 20° 以上で見えるならその中で、無ければ 23 時より後の 20° 以上、それも無ければ LOW 以上で、いちばん近い時刻 */
function bestInNight(date, f) {
  const late = noonOf(date) + 11 * HOUR, all = nightTimes(date).map(t => ({ ms: t, ...f(t) })).filter(x => x.low >= LOW);
  for (const ok of [x => x.ms <= late && x.low >= 20, x => x.low >= 20, x => x.ms <= late, () => true]) {
    const xs = all.filter(ok);
    if (xs.length) return xs.reduce((a, b) => b.sep < a.sep ? b : a);
  }
  return null;
}
/** 夜ごとの値の極小（近づいて離れるまでに 1 回） */
function closestNights(from, to, f, max) {
  const nights = [], out = [];
  for (let t = noonOf(from) - 3 * DAY; t <= noonOf(to) + 2 * DAY; t += DAY) nights.push(bestInNight(jstDate(t), f));
  nights.forEach((x, i) => {
    const a = nights[i - 1], b = nights[i + 1];
    if (!x || x.sep > max || (a && a.sep <= x.sep) || (b && b.sep < x.sep)) return;
    const date = jstDate(x.ms);
    if (date >= from && date <= to) out.push({ date, ...x });
  });
  return out;
}

/** 接近（東京で見える夜だけ）。同じ夜に月が 2 つの惑星に近づくときは 1 件にまとめる
 * @returns {{date, ms, moon: boolean, planets: {id, sep, alt, az, mag}[]}[]} sep は月との間（moon が false なら 2 つの惑星の間） */
function meets(from, to) {
  const out = [];
  const add = (x, moon, ids) => out.push({ date: x.date, ms: x.ms, moon, sep: x.sep, ids });
  for (const id of PLANETS) {
    for (const x of closestNights(from, to, t => { const m = moonAt(t), q = planetAt(id, t); return { sep: separation(m, q), low: Math.min(m.alt, q.alt) }; }, MOON_MAX)) add(x, true, [id]);
  }
  for (let i = 0; i < PLANETS.length; i++) for (let j = i + 1; j < PLANETS.length; j++) {
    for (const x of closestNights(from, to, t => { const a = planetAt(PLANETS[i], t), b = planetAt(PLANETS[j], t); return { sep: separation(a, b), low: Math.min(a.alt, b.alt) }; }, PLANET_MAX)) add(x, false, [PLANETS[i], PLANETS[j]]);
  }
  out.sort((a, b) => a.sep - b.sep);
  const merged = [];
  const night = x => jstDate(x.ms - 12 * HOUR);
  for (const x of out) {
    const same = x.moon && merged.find(y => y.moon && night(y) === night(x));
    if (same) same.ids.push(...x.ids); else merged.push(x);
  }
  return merged.map(({ date, ms, moon, sep, ids }) => {
    const m = moon && moonAt(ms);
    return { date, ms, moon, planets: ids.map(id => { const q = planetAt(id, ms); return { id, ...q, sep: moon ? separation(m, q) : sep }; }) };
  }).sort((a, b) => a.ms - b.ms);
}

/* ---------------- 星の食 ---------------- */
/** 月の通り道に在る 1 等星と、すばるの明るい星（J2000 の赤経・赤緯、度） */
const STARS = {
  aldebaran: [[68.9802, 16.5093]], regulus: [[152.0930, 11.9672]], spica: [[201.2982, -11.1613]], antares: [[247.3519, -26.4320]],
  pleiades: [[56.8712, 24.1051], [57.2906, 24.0534], [56.2189, 24.1133], [56.4567, 24.3678], [56.5816, 23.9484], [56.3021, 24.4673], [57.2967, 24.1367]],
};
/** 月のへりをかすめるだけの星は数えない（度。月の位置の計算の誤差より大きく取る） */
const GRAZE = 0.05;
/** 東京で、空が暗いあいだに月が星をかくす夜。start〜end は最初の星がかくれてから最後の星が出るまで（月が地平線の上に在る間）。date は end の日
 * @returns {{date, star, start, end, endAlt, view: {ms, alt, az}}[]} view は、始まりの月が LOW 以上なら始まりの時刻、低ければ昇ってからいちばん近く見える時刻 */
function occultations(from, to) {
  const out = [];
  for (let t = noonOf(from) - DAY; t <= noonOf(to); t += DAY) {
    const night = jstDate(t), a = sunEdge(night, true) + HALF, b = sunEdge(jstDate(t + DAY), false) - HALF;
    for (const [star, list] of Object.entries(STARS)) {
      if (separation(moonAt(t + 12 * HOUR), starAt(list[0], t + 12 * HOUR)) > 12) continue;
      let start = null, end = null;
      for (let u = a; u <= b; u += MIN) {
        const m = moonAt(u); if (m.alt < 0) continue;
        if (list.some(s => separation(m, starAt(s, u)) < m.radius - GRAZE)) { start ??= u; end = u; }
      }
      if (start == null) continue;
      const first = moonAt(start), date = jstDate(end);
      const view = first.alt >= LOW ? { ms: start, ...first }
        : bestInNight(night, u => { const m = moonAt(u); return { sep: separation(m, starAt(list[0], u)), low: m.alt, alt: m.alt, az: m.az }; });
      if (view && date >= from && date <= to) out.push({ date, star, start, end, endAlt: moonAt(end).alt, view });
    }
  }
  return out;
}

/* ---------------- 旧暦の日付 ---------------- */
/** 太陽の黄経が deg 度になる日（その年、日本時間） */
function sunLongitudeDay(year, deg) {
  let a = Date.parse(`${year}-07-01T00:00:00+09:00`), b = Date.parse(`${year}-12-01T00:00:00+09:00`);
  while (b - a > MIN) { const m = (a + b) / 2; if (A.sun(m).lon / DEG < deg) a = m; else b = m; }
  return jstDate(a);
}
/** その日か、それより前で最も近い新月の日を 1 日目として、n 日目 */
function lunarDay(base, n) {
  const t = noonOf(base), news = E.moonPhases(t - 35 * DAY, t + DAY).filter(p => p.type === 'new-moon').map(p => jstDate(p.ms)).filter(d => d <= base);
  return jstDate(noonOf(news.at(-1)) + (n - 1) * DAY);
}
/** 中秋の名月（秋分を含む旧暦の月の 15 日目）、十三夜（霜降を含む月の 13 日目）、伝統的七夕（処暑から前で最も近い新月の日から 7 日目） */
function moonFestivals(from, to) {
  const out = [];
  for (let y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) {
    out.push({ id: 'tanabata', name: '伝統的七夕', date: lunarDay(sunLongitudeDay(y, 150), 7) },
      { id: 'meigetsu', name: '中秋の名月', date: lunarDay(sunLongitudeDay(y, 180), 15) },
      { id: 'jusanya', name: '十三夜', date: lunarDay(sunLongitudeDay(y, 210), 13) });
  }
  return out.filter(x => x.date >= from && x.date <= to);
}

/* ---------------- 半影月食（Meeus『Astronomical Algorithms』第54章。影の大きさは国立天文台と同じく、地球の影の半径を大気のぶん 1/50 大きく取る） ---------------- */
function lunarShadow(k) {
  const T = k / 1236.85, s = x => Math.sin(x * DEG), c = x => Math.cos(x * DEG);
  const Ec = 1 - 0.002516 * T - 0.0000074 * T * T, M = 2.5534 + 29.10535670 * k, Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T;
  const Om = 124.7746 - 1.56375588 * k, F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T, F1 = F - 0.02665 * s(Om);
  const jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T
    - 0.4065 * s(Mp) + 0.1727 * Ec * s(M) + 0.0161 * s(2 * Mp) - 0.0097 * s(2 * F1) + 0.0073 * Ec * s(Mp - M) - 0.0050 * Ec * s(Mp + M)
    - 0.0023 * s(Mp - 2 * F1) + 0.0021 * Ec * s(2 * M) + 0.0012 * s(Mp + 2 * F1) + 0.0006 * Ec * s(2 * Mp + M) - 0.0004 * s(3 * Mp)
    - 0.0003 * Ec * s(M + 2 * F1) + 0.0003 * s(299.77 + 0.107408 * k) - 0.0002 * Ec * s(M - 2 * F1) - 0.0002 * Ec * s(2 * Mp - M) - 0.0002 * s(Om);
  const p = 0.2070 * Ec * s(M) + 0.0024 * Ec * s(2 * M) - 0.0392 * s(Mp) + 0.0116 * s(2 * Mp) - 0.0073 * Ec * s(Mp + M) + 0.0067 * Ec * s(Mp - M) + 0.0118 * s(2 * F1);
  const q = 5.2207 - 0.0048 * Ec * c(M) + 0.0020 * Ec * c(2 * M) - 0.3299 * c(Mp) - 0.0060 * Ec * c(Mp + M) + 0.0041 * Ec * c(Mp - M);
  const g = Math.abs((p * c(F1) + q * s(F1)) * (1 - 0.0048 * Math.abs(c(F1))));
  const u = 0.0059 + 0.0046 * Ec * c(M) - 0.0182 * c(Mp) + 0.0004 * c(2 * Mp) - 0.0005 * c(M + Mp), h = 1.5729 + 1.02 * u;
  return { max: ((jde - 2440587.5) * 86400 - 69.5) * 1000, umbra: (1.0174 - 1.02 * u - g) / 0.5450, penumbra: (h - g) / 0.5450,
    half: g < h ? 60 / (0.5458 + 0.0400 * c(Mp)) * Math.sqrt(h * h - g * g) * MIN : 0 };
}
/** 月が半影だけに入る月食。alt は最大の時刻の、東京での月の高さ */
function penumbral(from, to) {
  const out = [], n = ms => (ms / DAY + 2440587.5 - 2451550.09766) / 29.530588861;
  for (let k = Math.floor(n(noonOf(from))) - 0.5; k < n(noonOf(to)) + 1; k++) {
    const x = lunarShadow(k), date = jstDate(x.max);
    if (x.penumbra <= 0 || x.umbra > 0 || date < from || date > to) continue;
    const m = moonAt(x.max);
    out.push({ date, start: x.max - x.half, max: x.max, end: x.max + x.half, magnitude: x.penumbra, alt: m.alt, az: m.az,
      visible: m.alt >= LOW && E.sunAlt(x.max) < -6 });
  }
  return out;
}

/** 満月の日の月の出（東京）。その日に月の出が無ければ null */
function moonriseOn(date) { const [y, m, d] = date.split('-').map(Number); return R.moonDay(y, m, d, P.lat, P.lon).rise; }

/** 月と惑星の離角（東京） */
const moonPlanet = (id, ms) => separation(moonAt(ms), planetAt(id, ms));

module.exports = { starAt, moonPlanet, meets, occultations, moonFestivals, penumbral, dusk, planetAt, moonriseOn, LOW, jstDate };
