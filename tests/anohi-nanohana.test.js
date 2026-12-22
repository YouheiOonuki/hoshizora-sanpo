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
test('合う日は 121 日のうち 13 日で、旧暦の 13〜16 日だけ', () => {
  assert.deepEqual(days.filter((o) => o.match).map((o) => o.iso), ['1774-03-25', '1774-03-26', '1774-03-27', '1774-04-23', '1774-04-24', '1774-04-25', '1774-04-26',
    '1774-05-23', '1774-05-24', '1774-05-25', '1774-06-21', '1774-06-22', '1774-06-23']);
  for (const o of days) if (o.match) assert.ok(o.lunar.d >= 13 && o.lunar.d <= 16, o.iso);
});
test('合う日の入り切りは月の出と食い違わない（4/26 は日の入りの前に出て、4/27 は後に出る）', () => {
  assert.ok(R.moonDay(1774, 4, 26, S.PLACE.lat, S.PLACE.lon).rise.ms < on('1774-04-26').ms);
  assert.ok(R.moonDay(1774, 4, 27, S.PLACE.lat, S.PLACE.lon).rise.ms > on('1774-04-27').ms);
});
test('旧暦の日付が国立天文台の暦日データベースと同じ', () => {
  for (const [iso, m, d] of [['1774-03-04', 1, 22], ['1774-03-12', 2, 1], ['1774-04-11', 3, 1], ['1774-04-20', 3, 10], ['1774-04-25', 3, 15], ['1774-05-03', 3, 23], ['1774-05-11', 4, 1], ['1774-06-09', 5, 1]]) assert.deepEqual(on(iso).lunar, { m, d }, iso);
});
test('URL の日付: 範囲の外と無い日は読まない', () => {
  assert.equal(S.parse('1774-04-25'), -8);
  for (const s of ['1774-02-31', '1774-07-03', '1775-04-25', '', null, '<b>']) assert.equal(S.parse(s), null, String(s));
});
test('画面は「作者は見ていない」「写生ではない」と言わず、保存も外への送信もしない', () => {
  const dir = path.join(__dirname, '..', 'anohi', 'nanohana'), all = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  assert.doesNotMatch(all, /見ていない|写生/); assert.doesNotMatch(all, /localStorage|sessionStorage|fetch\(|innerHTML/);
});
