'use strict';
/* 日食・月食の「日本での見え方」（tools/official-events.js の japan）を、食の段ごとに 5 か所の月・太陽の高さで確かめる。
   データベースの「見える」は欠けた月が見えるという意味で、皆既が見えるとは限らない（2029-12-21。round58 の A-1）。
   NAO は国立天文台「月食各地予報」「日食各地予報」を 2026-12-30 に開いて写した値。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const O = require('../tools/official-events.js');
const E = require('../tools/events.js');
const A = require('../astro.js');
const R = require('../tsuki/moonrise.js');
const S = require('../anohi/shoku.js');

const DEG = A.DEG, HOUR = 3600000, MIN = 60000, DT = 72;
const PLACES = { 東京: [35.6581, 139.7414], 札幌: [43.0667, 141.35], 福岡: [33.5833, 130.4], 那覇: [26.2167, 127.6667], 石垣島: [24.3407, 124.1556] };
const at = (date, hm) => { const [h, m] = hm.split(':').map(Number); return Date.parse(date + 'T00:00:00+09:00') + h * HOUR + m * MIN; };
/** 月の上の端が地平線より上か（国立天文台の月の入りと同じく、上辺で見る） */
const moonAlt = (p, ms) => (R.moonTopo(ms, ...p).alt + R.REFRACTION) / DEG;
const up = (p, ms) => moonAlt(p, ms) > -0.25;
const stagesOf = e => e.tokyo ? Object.fromEntries(Object.entries(e.tokyo).filter(([k]) => k !== 'mag')) : O.LUNAR_STAGES[e.date];
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('月食: japan が、段ごとの月の高さ（東京・札幌・福岡・那覇・石垣島）と合う', () => {
  const full = E.moonPhases(Date.parse('2026-01-01'), Date.parse('2031-01-01')).filter(p => p.type === 'full-moon').map(p => p.ms);
  for (const e of O.ECLIPSES.filter(e => e.body === 'moon')) {
    const ps = Object.entries(PLACES), st = stagesOf(e);
    if (e.japan === 'none') {                                   // 満月の前後 2 時間（部分食の長さの半分より長い）、どこでも地平線の下
      const f = full.find(t => Math.abs(t - at(e.date, '12:00')) < 24 * HOUR);
      for (const [n, p] of ps) for (let t = f - 2 * HOUR; t <= f + 2 * HOUR; t += 10 * MIN) assert.ok(!up(p, t), `${e.date} ${n}`);
      continue;
    }
    assert.ok(st, `${e.date}: 食の段の時刻が無い`);
    const total = e.type === '皆既月食';
    assert.strictEqual(!!st.totalStart, total, e.date);
    for (const [n, p] of ps) assert.ok(up(p, at(e.date, st.start)), `${e.date} ${n} 欠け始め`);
    if (e.japan === 'visible') for (const k of total ? ['totalStart', 'max', 'totalEnd'] : ['max']) for (const [n, p] of ps) assert.ok(up(p, at(e.date, st[k])), `${e.date} ${n} ${k}`);
    else {
      assert.strictEqual(e.japan, 'partial'); assert.ok(total && e.note && e.en);
      assert.deepStrictEqual(ps.filter(([, p]) => up(p, at(e.date, st.totalStart))).map(([n]) => n), ['福岡', '石垣島']);
      for (const [n, p] of ps) assert.ok(!up(p, at(e.date, st.totalStart) + 15 * MIN), `${e.date} ${n}: 皆既が 15 分より長く見える`);
    }
  }
});

test('月食の段の月の高さ: 国立天文台の各地予報と 0.3° 以内', () => {
  // [日付, 段, 東京, 札幌, 福岡, 那覇, 石垣島]。null は月が沈んだ後
  const NAO = [
    ['2028-07-07', 'start', 21.0, 14.2, 26.8, 34.5, 37.6], ['2028-07-07', 'max', 11.6, 5.9, 18.6, 25.6, 29.2], ['2028-07-07', 'end', 0.7, null, 8.0, 14.1, 17.8],
    ['2029-01-01', 'totalStart', 66.1, 61.2, 73.9, 79.3, 82.9], ['2029-01-01', 'totalEnd', 52.3, 49.5, 60.3, 63.6, 66.8],
    ['2029-12-21', 'start', 8.7, 10.2, 15.2, 15.2, 17.6], ['2029-12-21', 'totalStart', null, null, 0.7, null, 1.5],
    ['2030-06-16', 'max', 9.1, 3.7, 16.3, 23.1, 26.7], ['2030-06-16', 'end', null, null, 4.9, 10.8, 14.5],
  ];
  const lift = h => 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * DEG) / 60;   // 大気で浮き上がる分（Sæmundsson）
  for (const [d, k, ...want] of NAO) Object.entries(PLACES).forEach(([n, p], i) => {
    const h = R.moonTopo(at(d, O.LUNAR_STAGES[d][k]), ...p).alt / DEG;
    if (want[i] === null) assert.ok(!up(p, at(d, O.LUNAR_STAGES[d][k])), `${d} ${k} ${n}`);
    else assert.ok(Math.min(Math.abs(h - want[i]), Math.abs(h + lift(Math.max(h, 0)) - want[i])) < 0.3, `${d} ${k} ${n} ${h.toFixed(2)} / ${want[i]}`);
  });
});

test('町ごとの月の入りと高さ: この計算と合い、書いていない町は食の終わりまで沈まない', () => {
  for (const [d, s] of Object.entries(O.LUNAR_STAGES)) {
    assert.deepStrictEqual(Object.keys(s.towns).sort(), Object.keys(PLACES).sort());
    for (const [n, p] of Object.entries(s.towns)) {
      const [y, m, dd] = d.split('-').map(Number), set = R.moonDay(y, m, dd, ...PLACES[n]).set, end = s.end ? at(d, s.end) : Infinity;
      if (p.set) assert.ok(Math.abs(moonAlt(PLACES[n], at(d, p.set)) + 0.26) < 0.1, `${d} ${n} ${moonAlt(PLACES[n], at(d, p.set))}`);   // 各地予報の月の入りは月の上の端
      else assert.ok(!set || set.ms > end + 15 * MIN || set.ms < at(d, s.start), `${d} ${n}: 月の入りが書いていない`);
      if (s.max && p.alt !== null) assert.ok(Math.abs(R.moonTopo(at(d, s.max), ...PLACES[n]).alt / DEG - p.alt) < 0.4, `${d} ${n} 高さ`);
    }
  }
});

/** 食の最大の食分（太陽が地平線の上にある間） */
function sunMax(p, date) {
  let best = { mag: 0 };
  for (let t = at(date, '0:00') - 12 * HOUR; t < at(date, '36:00'); t += MIN) {
    const q = S.look({ lat: p[0], lon: p[1] }, t, DT);
    if (q.alt < -0.9 || q.sep > 1) continue;
    const s = A.sun(t), rs = 0.26656 / s.dist, rm = Math.asin(0.2725076 / (A.moon(t).distER - Math.sin(q.alt * DEG))) / DEG, mag = (rs + rm - q.sep) / 2 / rs;
    if (mag > best.mag) best = { mag, ms: t };
  }
  return best;
}
test('日食: 「見られない」はどこでも欠けず、2030-06-01 の金環は札幌など（国立天文台の各地予報と同じ）', () => {
  for (const e of O.ECLIPSES.filter(e => e.body === 'sun')) for (const [n, p] of Object.entries(PLACES)) {
    if (e.japan === 'none') assert.strictEqual(sunMax(p, e.date).mag, 0, `${e.date} ${n}`);
  }
  assert.deepStrictEqual(O.ECLIPSES.filter(e => e.body === 'sun' && e.japan !== 'none').map(e => e.date), ['2030-06-01']);
  // 各地予報の、食の最大の時刻、金環になるか、食分
  const ring = { 札幌: [43.0667, 141.35, '16:56.6', true, 0.959], 旭川: [43.7667, 142.3667, '16:55.7', true, 0.957], 釧路: [42.9833, 144.3833, '16:57.2', true, 0.955],
    函館: [41.7667, 140.7333, '16:58.6', false, 0.929], 稚内: [45.4167, 141.6833, '16:52.8', false, 0.932], 青森: [40.8167, 140.7333, '17:00.1', false, 0.910], 東京: [35.6581, 139.7414, '17:07.9', false, 0.795], 那覇: [26.2167, 127.6667, '17:17.6', false, 0.459] };
  const note = O.ECLIPSES.find(e => e.date === '2030-06-01').note;
  for (const [n, [lat, lon, hm, isRing, mag]] of Object.entries(ring)) {
    const m = sunMax([lat, lon], '2030-06-01');
    assert.ok(Math.abs(m.ms - at('2030-06-01', hm)) <= 2 * MIN, `${n} ${new Date(m.ms + 9 * HOUR).toISOString()}`);
    assert.ok(Math.abs(m.mag - mag) < 0.03, `${n} 食分 ${m.mag.toFixed(3)}`);
    if (n !== '青森' && n !== '東京' && n !== '那覇') assert.ok(note.split('。')[isRing ? 0 : 1].includes(n), n);   // 金環になる所は各地予報の値（帯の端は、この計算では決められない）
  }
});

test('町ごとの日食: 最大の時刻 2 分・食分 0.03 以内', () => {
  for (const [d, towns] of Object.entries(O.SOLAR_STAGES)) for (const [n, p] of Object.entries(towns)) {
    const m = sunMax(PLACES[n], d);
    assert.ok(Math.abs(m.ms - at(d, p.max)) <= 2 * MIN && Math.abs(m.mag - p.mag) < 0.03, `${d} ${n} ${m.mag}`);
  }
});

test('頭の表: 日本で見られる食が全部入り、町の時刻が日本語と英語のどちらにも出る', () => {
  for (const [body, stages] of [['moon', O.LUNAR_STAGES], ['sun', O.SOLAR_STAGES]])
    assert.deepStrictEqual(Object.keys(stages), O.ECLIPSES.filter(e => e.body === body && e.japan !== 'none' && !e.tokyo).map(e => e.date));
  const head = f => read(f).match(/<div class="one towns">[\s\S]*?<table class="evtable stack">/)[0].replace(/<[^>]+>/g, ' ').replace(/ +/g, ' ');
  const ja = head('calendar/lunar-eclipse.html'), en = head('en/calendar/lunar-eclipse.html');
  for (const h of [ja, en]) for (const t of ['2:08.5', '3:19.8', '4:31.0', '4:06.7']) assert.ok(h.includes(t), t);
  assert.match(ja, /札幌 欠けたまま 4:06\.7 に沈む 6° 東京 終わりまで見える（4:37\.3 に月の入り） 12° 福岡 始めから終わりまで見える/);
  assert.match(ja, /福岡 皆既になって 7:20\.8 に沈む 沈んだ後 那覇 欠けたまま 7:14\.3 に沈む/);
  for (const f of ['calendar/solar-eclipse.html', 'en/calendar/solar-eclipse.html']) assert.match(head(f), /(東京|Tokyo) 15:53\.5 17:07\.9 18:13\.2 0\.80/);
  assert.match(read('calendar/lunar-eclipse.html'), /次の皆既月食<\/span> <span class="one"><span data-date="2029-01-01">2029年1月1日/);
});

test('頁と予定の字: 2029-12-21 は日本語・英語・購読用のどれも「見られる」と言わない', () => {
  const row = (f, d) => read(f).match(new RegExp(`<tr data-date="${d}".*?</tr>`))[0].replace(/<[^>]+>/g, ' ');
  assert.match(row('calendar/lunar-eclipse.html', '2029-12-21'), /欠けたまま沈む\s+5:55\.1〜（皆既 7:14\.7〜）\s+皆既が見えるのは/);
  assert.match(row('calendar/lunar-eclipse.html', '2029-01-01'), /見られる\s+0:07\.4〜3:36\.9（皆既 1:16\.0〜2:28\.2）/);
  assert.match(row('en/calendar/lunar-eclipse.html', '2029-12-21'), /Moon sets partly eclipsed\s+Totality shows only/);
  const j = JSON.parse(read('data/tenmon.json')).events.find(e => e.id === 'tenmon-eclipse-2029-12-21-moon');
  assert.strictEqual(j.summary, '皆既月食（日本では欠けたまま沈む）');
});
