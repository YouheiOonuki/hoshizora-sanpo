'use strict';
/* 西行が亡くなった日の月（anohi/saigyo/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/saigyo/sora.js');
const DIR = path.join(__dirname, '..', 'anohi', 'saigyo'), html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');

test('旧暦 2 月 16 日 = ユリウス暦 1190-03-23 = 今の暦の 3 月 30 日。2 月は 30 日まで', () => {
  const o = S.date(S.DEATH); assert.deepEqual([o.iso, o.gm, o.gd, o.lunar], ['1190-03-23', 3, 30, { m: 2, d: 16 }]);
  assert.deepEqual([S.N, S.date(0).iso, S.date(S.BUDDHA).iso, S.date(29).iso], [30, '1190-03-08', '1190-03-22', '1190-04-06']);
});
/* JPL Horizons（https://ssd.jpl.nasa.gov/horizons/）。弘川寺、1190 年、UT 11:57（ユリウス暦の日付）、大気差なし */
test('月の方位・高さ・光っている面が JPL Horizons と同じ（0.12° と 0.1 ポイントの内）', () => {
  const h = 11 + 57 / 60 + S.PLACE.lon / 15;
  for (const [d, az, el, lit] of [[13, 156.344, 64.020, 89.305], [14, 141.598, 53.841, 95.005], [15, 132.728, 42.232, 98.638], [16, 126.549, 29.865, 99.825], [17, 121.624, 17.075, 98.335], [18, 117.204, 4.096, 94.154]]) {
    const o = S.look(d - 1, h); assert.ok(Math.abs(o.air - el) < .12, `${d} 高さ ${o.air}`); assert.ok(Math.abs(o.az - az) * Math.cos(el * Math.PI / 180) < .12, `${d} 方位 ${o.az}`); assert.ok(Math.abs(o.illum * 100 - lit) < .1, `${d} ${o.illum}`);
  }
});
test('満月の瞬間は 16 日の午後 9 時半ごろ（JPL の黄経から 21:37）。いちばん丸いのも 16 日', () => {
  assert.equal(Math.floor(S.FULL / 24), S.DEATH); assert.ok(Math.abs(S.FULL % 24 - (21 + 37.5 / 60)) < 10 / 60, String(S.FULL % 24));
  const L = Array.from({ length: S.N }, (_, i) => S.look(i, S.AT).illum); assert.equal(L.indexOf(Math.max(...L)), S.DEATH);
  assert.deepEqual([S.BUDDHA, S.DEATH].map((i) => S.pct(S.look(i, S.AT))), ['98.7%', '99.8%']); assert.deepEqual([S.BUDDHA, S.DEATH].map((i) => S.untilFull(i, S.AT)), ['満月の約1日前', '満月の約30分前']);
});
test('亡くなった未の時（午後 1〜3 時）は月が地平線の下。月の出は午後 6 時すぎ', () => {
  for (let h = 13; h <= 15; h += .5) assert.ok(S.look(S.DEATH, h).alt < -30, String(h));
  const r = S.rise(S.DEATH) - S.DEATH * 24; assert.ok(r > 18.1 && r < 18.3, String(r));
});
test('URL の日付: 範囲の外と読めない字は読まない', () => {
  assert.equal(S.parse('1190-03-22'), S.BUDDHA); assert.equal(S.parse('1190-04-06'), 29);
  for (const s of ['1190-03-07', '1190-04-07', '1190-03-32', '1191-03-22', '', null, '<b>']) assert.equal(S.parse(s), null, String(s));
});
test('画面: noindex、題、底本の字、定家の記録', () => {
  assert.match(html, /<meta name="robots" content="noindex">/); assert.match(html, /<h1>西行が亡くなった日の月<\/h1>/);
  assert.match(html, /今年十六日望月也/); assert.match(html, /陽明文庫本/); assert.match(html, /釈迦の命日と同じ15日に死ぬことを願った/); assert.match(html, /望月の比はたがはぬ空なれど消けん雲のゆくへかなしな/); assert.doesNotMatch(html, /3ページ/);
});
test('外へ送らない。保存は見た日の 1 つのキーだけ', () => {
  const all = fs.readdirSync(DIR).map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
  assert.doesNotMatch(all, /sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/);
  assert.deepEqual([...new Set(all.match(/hoshizora-sanpo_[\w-]+/g))], ['hoshizora-sanpo_anohi-saigyo']); assert.equal((all.match(/localStorage\.setItem\(/g) || []).length, 1);
});
