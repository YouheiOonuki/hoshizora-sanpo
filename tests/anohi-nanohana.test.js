'use strict';
/* 「菜の花や月は東に日は西に」の空（anohi/nanohana/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/nanohana/sora.js');
const R = require('../tsuki/moonrise.js');
const days = S.days(), on = (iso) => days.find((o) => o.iso === iso);

test('詠んだ日（1774-05-03）の日の入りに、月は地平線の下 68°', () => {
  assert.equal(Math.round(on('1774-05-03').moon.alt), -68);
  assert.equal(S.moonText(on('1774-05-03')), '月は地平線の下');
});
test('合う日は 121 日のうち 12 日で、旧暦の 13〜16 日だけ', () => {
  assert.deepEqual(days.filter((o) => o.match).map((o) => o.iso), ['1774-03-25', '1774-03-26', '1774-03-27', '1774-04-23', '1774-04-24', '1774-04-25', '1774-04-26',
    '1774-05-23', '1774-05-24', '1774-05-25', '1774-06-22', '1774-06-23']);
  for (const o of days) if (o.match) assert.ok(o.lunar.d >= 13 && o.lunar.d <= 16, o.iso);
});
test('合う日の入り切りは月の出と食い違わない（4/26 は日の入りの前に出て、4/27 は後に出る）', () => {
  assert.ok(R.moonDay(1774, 4, 26, S.PLACE.lat, S.PLACE.lon).rise.ms < on('1774-04-26').ms);
  assert.ok(R.moonDay(1774, 4, 27, S.PLACE.lat, S.PLACE.lon).rise.ms > on('1774-04-27').ms);
});
test('月の出: 詠んだ日は日の入りの後の翌日 1 時 23 分（地方時）。日の入りに月が東に見える日は、日の入りより前に出ている', () => {
  assert.equal(S.riseText(on('1774-05-03')), '翌日1時23分');
  for (const o of days) { const r = S.rise(o); assert.ok(r, o.iso); if (o.match) assert.ok(r.ms <= o.ms && o.ms - r.ms < 6 * 3600000 && !r.next, o.iso); if (o.moon.alt < -1) assert.ok(r.ms > o.ms && r.ms - o.ms < 26 * 3600000, o.iso); }
});
test('旧暦の日付が国立天文台の暦日データベースと同じ', () => {
  for (const [iso, m, d] of [['1774-03-04', 1, 22], ['1774-03-12', 2, 1], ['1774-04-11', 3, 1], ['1774-04-20', 3, 10], ['1774-04-25', 3, 15], ['1774-05-03', 3, 23], ['1774-05-11', 4, 1], ['1774-06-09', 5, 1]]) assert.deepEqual(on(iso).lunar, { m, d }, iso);
});
test('6/21 は月が真東から 45° より南に在るので、合う日に入らない', () => {
  const o = on('1774-06-21'); assert.ok(o.moon.alt > 0 && o.moon.alt <= S.MAX_ALT && o.moon.az > 135); assert.equal(o.match, false);
});
test('URL の日付: 範囲の外と無い日は読まない', () => {
  assert.equal(S.parse('1774-04-25'), -8);
  for (const s of ['1774-02-31', '1774-07-03', '1775-04-25', '', null, '<b>']) assert.equal(S.parse(s), null, String(s));
});
test('画面は「作者は見ていない」「写生ではない」と言わず、外へ送らない。保存は見つけた日の 1 つのキーだけ', () => {
  const dir = path.join(__dirname, '..', 'anohi', 'nanohana'), all = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  assert.doesNotMatch(all, /見ていない|写生/); assert.doesNotMatch(all, /sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/);
  assert.deepEqual([...new Set(all.match(/hoshizora-sanpo_[\w-]+/g))], ['hoshizora-sanpo_anohi-nanohana']);
  assert.equal((all.match(/localStorage\.setItem\(/g) || []).length, 1); assert.match(all, /localStorage\.setItem\(KEY,/);
});
test('詠んだ日は「とされる」と書き、中を読んでいない記事は題と号だけを出す', () => {
  const dir = path.join(__dirname, '..', 'anohi', 'nanohana'), h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), a = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');
  assert.match(h, /<li>詠んだとされる日: /); assert.match(a, /\['詠んだとされる日', '3月23日'/); assert.match(a, /'詠んだとされる日の日の入りに、月は地平線の下。'/);
  assert.match(h, /『天文教育』2022年7月号、14ページから。このページの計算には使っていない。/);
});
