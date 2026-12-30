'use strict';
/* 三大流星群のページ（calendar/perseids・geminids・quadrantids）の「年ごとの条件」を計算する。tools/calendar-pages.js から呼ばれ、
 * tests/meteor-year.test.js が値を確かめる。極大の日時と見ごろの時刻は国立天文台の発表（tools/official-events.js）をそのまま使い、
 * 月齢・月の出入り・月の高さは tsuki/moonrise.js（国立天文台「各地のこよみ」と 1 分以内: tests/moonrise.test.js）、
 * 太陽と放射点の高さは astro.js / tools/events.js で求める。場所は既定が東京（yearCondition の loc で替えられる）、時刻は日本時間。
 * 各地の帯（nightBands。yorozu-plans Q-2697）は、PLACES の 6 か所の 18 時〜翌 6 時を同じ計算で出す
 * - 暗い時間: 太陽の高さが DARK_SUN° より低い時間（天文薄明が終わってから始まるまで）
 * - 月明かりのない暗い時間: 暗い時間のうち、月（大気差を入れた中心）が地平線の下にある時間 */
const A = require('../astro.js');
const R = require('../tsuki/moonrise.js');
const E = require('./events.js');
const { LOCS } = require('../data.js');

const DEG = A.DEG, MIN = 60000, HOUR = 3600000, DAY = 86400000, JST = 9 * HOUR;
const TOKYO = E.TOKYO;
/* 帯の図の 6 か所。プラネタリウムで選べる場所（data.js の LOCS）から */
const PLACES = ['sapporo', 'sendai', 'tokyo', 'osaka', 'fukuoka', 'naha'].map(id => LOCS.find(l => l.id === id));
const DARK_SUN = -18, STEP = 5 * MIN;

const jst = ms => { const t = new Date(ms + JST); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), min: t.getUTCMinutes() }; };
const moonAlt = (ms, loc = TOKYO) => (R.moonTopo(ms, loc.lat, loc.lon).alt + R.REFRACTION) / DEG;
function radiantAltAz(radiant, ms, loc = TOKYO) {
  const [ra, dec] = A.precessor(ms)(radiant[0] * DEG, radiant[1] * DEG);
  const [alt, az] = A.altAz(Math.sin(dec), Math.cos(dec), ra, A.lstRad(ms, loc.lon), Math.sin(loc.lat * DEG), Math.cos(loc.lat * DEG));
  return { alt: alt / DEG, az: ((az / DEG) % 360 + 360) % 360 };
}
/** 条件が続く区間の一覧 [{from, to}]（STEP 刻み） */
function spans(from, to, ok) {
  const out = []; let cur = null;
  for (let t = from; t <= to; t += STEP) {
    if (ok(t)) { if (!cur) cur = { from: t, to: t }; else cur.to = t; } else if (cur) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out;
}

/** 見ごろを含む夜の始まる日の 0 時（日本時間）: 見ごろが 12 時より前ならその前日 */
const eveDayOf = viewMs => { const v = jst(viewMs); return Date.UTC(v.y, v.m - 1, v.d) - JST - (v.h < 12 ? DAY : 0); };

/** f が 0 をまたぐ時刻を 1 秒まで詰めた、f > 0 の区間 [{from, to}]（端は from・to で切る） */
function above(from, to, f) {
  const cross = (a, b) => { const up = f(b) > 0; while (b - a > 1000) { const m = (a + b) / 2; if (f(m) > 0 === up) b = m; else a = m; } return b; };
  const out = []; let open = f(from) > 0 ? from : null;
  for (let t = from; t < to; t += STEP) {
    const a = f(t) > 0, b = f(t + STEP) > 0;
    if (a !== b) { const x = cross(t, t + STEP); if (b) open = x; else { out.push({ from: open, to: x }); open = null; } }
  }
  if (open !== null) out.push({ from: open, to });
  return out;
}
/** 見ごろの夜の 18 時〜翌 6 時に、空が暗い間・放射点が出ている間・月が出ている間（その場所で） */
function nightBands(rec, radiant, loc) {
  const eveDay = eveDayOf(Date.parse(rec.view)), from = eveDay + 18 * HOUR, to = eveDay + 30 * HOUR;
  return { from, to,
    dark: above(from, to, t => DARK_SUN - E.sunAlt(t, loc)),
    radiant: above(from, to, t => radiantAltAz(radiant, t, loc).alt),
    moon: above(from, to, t => moonAlt(t, loc)) };
}

/**
 * 日本で見る夜: 見ごろ（best）の字に日にちがある流星群の、始まりの夜と終わりの明け方。日にちの無い流星群（「11月上旬」など）は label が null。
 * from: 夜の始まる日（日にちが無ければ極大の日）／end: 見ごろの過ぎる時刻 = 終わりの明け方に、PLACES の全部で空が明るくなる時刻
 * 星空の入口（data/tenmon.json の watch）と、天文カレンダーの「次の流星群」が同じ値を使う
 */
function watchNight(rec) {
  const days = [...rec.best.split('（')[0].matchAll(/(?<!\d)(\d+)日(深夜)?/g)], v = jst(Date.parse(rec.view));
  const iso = ms => { const t = jst(ms); return `${t.y}-${String(t.m).padStart(2, '0')}-${String(t.d).padStart(2, '0')}`; };
  const at = d => Date.UTC(v.y, v.m - 1, d) - JST;                       // その月の d 日の 0 時（日本時間）
  let from = null, last = eveDayOf(Date.parse(rec.view)) + DAY;
  if (days.length) { from = at(+days[0][1]) - (days[0][2] ? 0 : DAY); last = at(+days.at(-1)[1]); }
  let end = last + 9 * HOUR;
  while (PLACES.every(p => E.sunAlt(end - MIN, p) > DARK_SUN)) end -= MIN;
  const a = from === null ? null : jst(from), b = jst(last);
  return { from: a ? iso(from) : rec.peak.slice(0, 10), end, label: a ? `${a.m}月${a.d}日の夜〜${b.m === a.m ? '' : b.m + '月'}${b.d}日の明け方` : null };
}

/**
 * @param {{peak: string, view: string}} rec official-events.js の METEOR_PEAKS の 1 件
 * @param {[number, number]} radiant 放射点（J2000 の赤経・赤緯、度）
 * @param {{lat: number, lon: number}} [loc] 場所（既定は東京）
 */
function yearCondition(rec, radiant, loc = TOKYO) {
  const peakMs = Date.parse(rec.peak.length > 10 ? rec.peak : rec.peak + 'T00:00:00+09:00');
  const viewMs = Date.parse(rec.view);
  const eveDay = eveDayOf(viewMs);
  const from = eveDay + 12 * HOUR, to = eveDay + 36 * HOUR;
  const dark = spans(from, to, t => E.sunAlt(t, loc) < DARK_SUN);
  const moonless = spans(from, to, t => E.sunAlt(t, loc) < DARK_SUN && moonAlt(t, loc) < 0);
  const len = ss => ss.reduce((s, x) => s + (x.to - x.from + STEP), 0) / HOUR;
  // 夜のあいだの月の出・入り（その日と翌日の表から、夜の範囲に入るもの）
  const e0 = jst(eveDay + 12 * HOUR), e1 = jst(eveDay + 36 * HOUR);
  const days = [R.moonDay(e0.y, e0.m, e0.d, loc.lat, loc.lon), R.moonDay(e1.y, e1.m, e1.d, loc.lat, loc.lon)];
  const evs = [];
  for (const d of days) {
    if (d.rise && d.rise.ms >= from && d.rise.ms <= to) evs.push({ type: 'rise', ms: d.rise.ms, az: d.rise.az });
    if (d.set && d.set.ms >= from && d.set.ms <= to) evs.push({ type: 'set', ms: d.set.ms, az: d.set.az });
  }
  evs.sort((a, b) => a.ms - b.ms);
  const mv = R.moonTopo(viewMs, loc.lat, loc.lon);
  const rad = radiantAltAz(radiant, viewMs, loc);
  // 放射点の高さが 30° を超えている暗い時間
  const radHigh = spans(from, to, t => E.sunAlt(t, loc) < DARK_SUN && radiantAltAz(radiant, t, loc).alt >= 30);
  return {
    peakMs, viewMs,
    age: R.moonAge(peakMs), illum: A.moon(peakMs).illum, phase: R.phaseName(R.moonAge(peakMs)),
    viewMoonAlt: moonAlt(viewMs, loc), viewMoonAz: mv.az / DEG, viewMoonIllum: A.moon(viewMs).illum,
    moonEvents: evs, dark, moonless, darkHours: len(dark), moonlessHours: len(moonless),
    radiant: rad, radiantAt21: radiantAltAz(radiant, eveDay + 21 * HOUR, loc).alt, radHigh,
  };
}

module.exports = { yearCondition, watchNight, nightBands, PLACES, radiantAltAz, jst, TOKYO };
