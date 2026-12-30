'use strict';
/* 藤原道長『望月の歌』の夜の月（anohi/mochizuki/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/mochizuki/sora.js');
const days = S.days(), on = (iso) => days.find((o) => o.iso === iso);
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} と ${b}`);

test('国立天文台の値（暦Wiki「宣明暦」。19 時の京都）と 0.1 ポイント以内で、丸めると同じ', () => {
  for (const [iso, v] of [['1018-11-25', .996], ['1018-11-26', .995]]) { near(on(iso).illum, v, .001, iso); assert.equal(on(iso).illum.toFixed(3), v.toFixed(3)); }
});
test('NASA/JPL Horizons の値（京都 35.02°N 135.76°E、10:00 UT）と照合。光っている面 0.02 ポイント・高さ 0.1°・直径 0.1 分角', () => {
  for (const [d, el, ill, sec] of [[23, 49.198, 92.12456, 1923.806], [24, 42.390, 97.07032, 1948.776], [25, 33.371, 99.63990, 1968.125], [26, 22.929, 99.49167, 1979.698], [27, 11.655, 96.50906, 1982.330], [28, -.008, 90.84677, 1976.122]]) {
    const o = on('1018-11-' + d); near(o.illum * 100, ill, .02, d + ' 割合'); near(o.alt, el, .1, d + ' 高さ'); near(o.size, sec / 60, .1, d + ' 直径');
  }
});
test('満月の瞬間は歌の日の朝 7 時台で、京都の月の入りより後', () => {
  const JPL = Date.UTC(1018, 11, 1, 22, 23.6);                          // 1018-11-25 22:23.6 UT（ユリウス暦）
  near(S.full(), JPL, 3 * 60000, '満月'); assert.ok(S.set() < S.full()); assert.ok(S.full() - S.set() < 40 * 60000);
});
test('99% 以上の夜は 121 夜のうち 8 夜で、どれも月は地平線の上', () => {
  const L = days.filter((o) => o.near);
  assert.deepEqual(L.map((o) => o.iso), ['1018-09-27', '1018-09-28', '1018-10-27', '1018-11-25', '1018-11-26', '1018-12-25', '1019-01-23', '1019-01-24']);
  assert.ok(L.every((o) => o.alt > 0)); assert.equal(days.reduce((a, b) => (b.illum > a.illum ? b : a)).iso, '1018-10-27');
  assert.ok(fs.readFileSync(path.join(__dirname, '../anohi/mochizuki/app.js'), 'utf8').includes(`約${((on('1018-11-25').illum - on('1018-11-26').illum) * 100).toFixed(2)}ポイント`));
  assert.equal(S.pct(on('1018-10-27')), '99.99%'); assert.equal(S.pct(on('1018-11-26')), '99.5%');
});
test('欠けの側は、前日の夜（下）と歌の夜（右上）で入れ替わる', () => {
  const a = on('1018-11-25').sunward + 180, b = on('1018-11-26').sunward + 180, rad = Math.PI / 180;
  assert.ok(Math.sin(a * rad) > .7); assert.ok(Math.cos(b * rad) > .7 && Math.sin(b * rad) < -.3);
});
test('目の言い方: 歌の夜と前日は見分けにくい、11/24 と 11/27 は境目、11/28 は分かる', () => {
  for (const [d, t] of [[24, '境目'], [25, '見分けにくい'], [26, '見分けにくい'], [27, '境目'], [28, '欠けが分かる']]) assert.ok(S.eyeText(on('1018-11-' + d)).endsWith(t), String(d));
});
test('旧暦の日付が国立天文台の暦日データベースと同じ', () => {
  for (const [iso, m, d] of [['1018-09-27', 8, 16], ['1018-10-12', 9, 1], ['1018-11-11', 10, 1], ['1018-11-26', 10, 16], ['1018-12-10', 11, 1], ['1019-01-09', 12, 1], ['1019-01-25', 12, 17]]) assert.deepEqual(on(iso).lunar, { m, d }, iso);
});
test('URL の日付: 範囲の外と無い日は読まない', () => {
  assert.equal(S.parse('1018-11-25'), -1); assert.equal(S.parse('1019-01-25'), 60);
  for (const s of ['1018-11-31', '1018-09-26', '1019-01-26', '1018-13-01', '2018-11-26', '', null, '<b>']) assert.equal(S.parse(s), null, String(s));
});
test('外へ送らない。保存は見た 2 夜の 1 つのキーだけ。「満月ではなかった」と言い切らない', () => {
  const dir = path.join(__dirname, '..', 'anohi', 'mochizuki'), all = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  assert.doesNotMatch(all, /sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/); assert.doesNotMatch(all, /満月ではなかった|見ていない/);
  assert.deepEqual([...new Set(all.match(/hoshizora-sanpo_[\w-]+/g))], ['hoshizora-sanpo_anohi-mochizuki']); assert.equal((all.match(/localStorage\.setItem\(/g) || []).length, 1);
});
