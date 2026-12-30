'use strict';
/* 計算で出す現象（tools/computed-events.js）を、国立天文台の値と突き合わせる。実行: node --test tests/*.test.js
   国立天文台の値は「ほしぞら情報」2026・2027 年の各月の頁と話題、日月食等データベースから（2026-12-30 に確認） */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const O = require('../tools/official-events.js');
const K = require('../tools/computed-events.js');
const C = require('../tools/calendar-pages.js');
const B = require('../tools/build-ics.js');

const T = s => Date.parse(s + '+09:00');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} と ${b}`);
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('水星の最大離角: 国立天文台の「見つけやすい」「観察は難しい」と、高さの境い目が 2026・2027 年の全部で合う', () => {
  for (const [date, evening, easy] of [
    ['2026-02-20', true, true], ['2026-04-04', false, false], ['2026-06-16', true, true], ['2026-08-02', false, true],
    ['2026-10-12', true, false], ['2026-11-21', false, true], ['2027-02-03', true, true], ['2027-03-17', false, false],
    ['2027-05-28', true, true], ['2027-07-16', false, true], ['2027-09-25', true, false], ['2027-11-04', false, true],
  ]) assert.strictEqual(K.dusk('mercury', date, evening).alt >= K.LOW, easy, `${date} ${K.dusk('mercury', date, evening).alt.toFixed(1)}°`);
  near(K.dusk('mercury', '2027-11-04', false).alt, 11.8, 0.1, '国立天文台の 11/4 の高度');
});

test('カレンダーの最大離角の行: 低い回は「見つけやすい」と書かず、高さを出す', () => {
  for (const e of C.allEvents().filter(e => e.kind === 'planet' && e.rec.kind.startsWith('elong'))) {
    const low = ['2026-10-12', '2027-03-17', '2027-09-25'].includes(e.date);
    assert.strictEqual(e.sub.includes('見つけやすい'), !low, e.date);
    assert.strictEqual(e.sub.includes('低くて見つけにくい'), low, e.date);
    assert.match(e.sub, /高さ\d+\.\d°/, e.date);
  }
  assert.ok(C.allEvents().find(e => e.date === '2027-03-17' && e.kind === 'planet').sub.includes('高さ6.7°'));
});

/* 国立天文台「ほしぞら情報」2027 年の接近の話題 31 件。3/6 の水星だけは「どちらも高度 10 度に届かず観察は難しい」なので出さない */
const NAO_MEETS = [
  ['01-03', '01-04', 'venus'], ['01-14', '01-15', 'saturn'], ['01-23', '01-25', 'jupiter mars'], ['02-02', '02-03', 'venus'], ['02-08', '02-08', 'mercury'],
  ['02-11', '02-11', 'saturn'], ['02-19', '02-21', 'jupiter mars'], ['03-04', '03-05', 'venus'], ['03-19', '03-19', 'jupiter mars'], ['04-04', '04-04', 'venus'],
  ['04-15', '04-15', 'jupiter mars'], ['05-12', '05-14', 'jupiter mars'], ['06-01', '06-02', 'saturn'], ['06-06', '06-06', 'mercury'], ['06-08', '06-11', 'jupiter mars'],
  ['06-29', '06-29', 'saturn'], ['07-07', '07-07', 'jupiter'], ['07-09', '07-09', 'mars'], ['07-26', '07-27', 'saturn'], ['08-06', '08-07', 'mars'],
  ['08-22', '08-22', 'saturn'], ['09-18', '09-18', 'saturn'], ['09-28', '09-28', 'jupiter'], ['10-15', '10-16', 'saturn'], ['10-26', '10-27', 'jupiter'],
  ['11-11', '11-12', 'saturn'], ['11-23', '11-23', 'jupiter'], ['12-09', '12-09', 'saturn'], ['12-20', '12-20', 'jupiter'], ['12-31', '12-31', 'venus'],
];
const meets = K.meets('2027-01-01', '2027-12-31');

test('接近: 国立天文台が 2027 年に挙げた月と惑星の接近が、同じ日に全部出る', () => {
  for (const [a, b, ids] of NAO_MEETS) for (const id of ids.split(' ')) {
    assert.ok(meets.some(m => m.moon && m.date >= '2027-' + a && m.date <= '2027-' + b && m.planets.some(p => p.id === id)), `${a}〜${b} ${id}`);
  }
  assert.ok(!meets.some(m => m.date === '2027-03-06'), '低くて見えない 3/6 の水星は出さない');
});

test('接近: 離角が国立天文台の値と合う', () => {
  for (const [id, at, deg, tol] of [['jupiter', '2027-03-19T17:04', 1, 0.2], ['jupiter', '2027-04-15T23:50', 1.6, 0.1], ['mercury', '2027-06-06T19:30', 2.5, 0.1],
    ['jupiter', '2027-06-09T20:00', 2.4, 0.15], ['saturn', '2027-02-11T18:30', 8, 0.5], ['jupiter', '2027-11-23T03:00', 5, 0.5]]) near(K.moonPlanet(id, T(at)), deg, tol, `${at} ${id}`);
  const mj = meets.find(m => !m.moon && m.date >= '2027-03-27' && m.date <= '2027-04-03');
  assert.deepStrictEqual(mj.planets.map(p => p.id), ['mars', 'jupiter']);
  near(mj.planets[0].sep, 4.3, 0.1, '木星と火星');
});

test('接近: 出る行はどれも、空が暗く、東京で低すぎない高さに在る', () => {
  const E = require('../tools/events.js');
  for (const m of meets) {
    assert.ok(E.sunAlt(m.ms) < -5, `${m.date} 太陽の高さ`);
    for (const p of m.planets.filter((p, i) => i === 0 || !m.moon)) assert.ok(p.alt >= K.LOW, `${m.date} ${p.id} ${p.alt}`);
  }
});

test('星の食: 7/29 のすばる食が出る。東京でかくれない 11/1 のアンタレスは出ない', () => {
  const oc = K.occultations('2027-01-01', '2027-12-31');
  const s = oc.find(o => o.date === '2027-07-29');
  assert.strictEqual(s.star, 'pleiades');
  assert.ok(s.view.ms > s.end, '見やすい高さに昇る前に起きる');
  assert.ok(!oc.some(o => o.star === 'antares'));
});

test('お月見と七夕の日付が国立天文台と同じ', () => {
  assert.deepStrictEqual(K.moonFestivals('2026-01-01', '2027-12-31').map(f => `${f.date} ${f.name}`),
    ['2026-08-19 伝統的七夕', '2026-09-25 中秋の名月', '2026-10-23 十三夜', '2027-08-08 伝統的七夕', '2027-09-15 中秋の名月', '2027-10-12 十三夜']);
  for (const v of O.MOON_VIEWING) assert.ok(K.moonFestivals(v.date, v.date).some(f => f.name === v.name), v.date);
});

test('半影月食: 時刻が国立天文台の日月食等データベースと、最大は 1 分以内、始まりと終わりは 3 分以内。東京で見える 7/19 だけを載せる', () => {
  const ps = K.penumbral('2027-01-01', '2027-12-31');
  const want = [['2027-02-21T06:10:24', '2027-02-21T08:12:54', '2027-02-21T10:15:18'], ['2027-07-19T00:37:18', '2027-07-19T01:03:00', '2027-07-19T01:28:42'], ['2027-08-17T14:21:42', '2027-08-17T16:13:48', '2027-08-17T18:06:00']];
  assert.strictEqual(ps.length, 3);
  ps.forEach((p, i) => ['start', 'max', 'end'].forEach((k, j) => near(p[k] / 60000, T(want[i][j]) / 60000, k === 'max' ? 1 : 3, want[i][j])));
  assert.deepStrictEqual(ps.filter(p => p.visible).map(p => p.date), ['2027-07-19']);
  // 部分月食・皆既月食の日を半影月食にしない
  for (const e of O.ECLIPSES.filter(e => e.body === 'moon')) assert.strictEqual(K.penumbral(e.date, e.date).length, 0, e.date);
});

test('満月の日の月の出が国立天文台（各地のこよみ、東京）と 1 分以内', () => {
  for (const [d, hm] of [['01-22', '16:37'], ['02-21', '17:54'], ['03-22', '17:50'], ['04-21', '18:53'], ['05-20', '18:49'], ['06-19', '19:29'],
    ['07-19', '19:24'], ['08-17', '18:23'], ['09-16', '17:41'], ['10-15', '16:36'], ['11-14', '16:19'], ['12-14', '16:54']]) near(K.moonriseOn('2027-' + d).ms / 60000, T(`2027-${d}T${hm}`) / 60000, 1.5, d);
});

test('2028 年以後も、期間を渡すだけで出る', () => {
  assert.ok(K.meets('2028-01-01', '2028-12-31').length > 20);
  assert.strictEqual(K.moonFestivals('2028-01-01', '2028-12-31').length, 3);
});

test('カレンダー: 新しい行が日付順の一覧に在り、接近は軽い行で、時刻・方角・高さを持つ', () => {
  const html = read('calendar/index.html');
  const rows = [...html.matchAll(/<li class="ev ev-(\w+)" data-date="([\d-]+)"[\s\S]*?<\/li>/g)].map(m => ({ kind: m[1], date: m[2], html: m[0] }));
  const has = (kind, date) => rows.some(r => r.kind === kind && r.date === date);
  for (const [k, d] of [['moonview', '2027-10-12'], ['moonview', '2027-08-08'], ['occult', '2027-07-29'], ['eclipse', '2027-07-19']]) assert.ok(has(k, d), d);
  const meet = rows.filter(r => r.kind === 'meet');
  assert.strictEqual(meet.length, K.meets(O.COVERAGE.from, O.COVERAGE.to).length);
  for (const r of meet) { assert.match(r.html, /<small>\d+時(\d+分)?ごろ<\/small>/); assert.match(r.html, /[東西南北]の空（東京）/); assert.match(r.html, /高さ\d+°/); assert.ok(!r.html.includes('<b>')); }
  for (const r of rows.filter(r => r.kind === 'full')) assert.match(r.html, /月の出 \d+時\d+分（東京）/, r.date);
});

test('惑星の頁に明るさと高さ、接近の表が在る', () => {
  const html = read('calendar/planets.html');
  assert.ok(html.includes('<th>明るさ</th>') && html.includes('<th>高さ（東京）</th>'));
  assert.match(html, /マイナス4\.5等/);
  assert.ok(html.includes('id="sekkin"'));
});

test('惑星・月食・日食・お月見の表は、狭い画面で縦に積む形（stack）', () => {
  for (const f of ['calendar/planets.html', 'calendar/lunar-eclipse.html', 'calendar/solar-eclipse.html', 'calendar/full-moon.html', 'en/calendar/planets.html', 'en/calendar/lunar-eclipse.html', 'en/calendar/solar-eclipse.html']) assert.ok(read(f).includes('<table class="evtable stack">'), f);
  assert.match(read('pages.css'), /@media \(max-width:600px\)\{\s*\.scroll>table\.stack/);
});

test('ics: 中秋の名月・十三夜・伝統的七夕・星の食・半影月食は入り、接近は入らない', () => {
  const ids = B.events().map(e => e.uid);
  for (const u of ['tenmon-meigetsu-2027-09-15', 'tenmon-jusanya-2027-10-12', 'tenmon-tanabata-2027-08-08', 'tenmon-occultation-2027-07-29-pleiades', 'tenmon-penumbral-2027-07-19']) assert.ok(ids.includes(u), u);
  assert.ok(!B.events().some(e => /接近/.test(e.summary)));
});
