'use strict';
/* 水島の戦いの日の日食と、空の明るさ（anohi/mizushima/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/mizushima/sora.js'), DIR = path.join(__dirname, '..', 'anohi', 'mizushima'), html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), app = fs.readFileSync(path.join(DIR, 'app.js'), 'utf8');
const near = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t}: ${a} と ${b}`), T = S.times(), TOP = S.sky(T.top);

/* 国立天文台「日月食等データベース」の各地予報（2026-12-30。日本標準時、ΔT 966.8 秒） */
test('食の始め・最大・終わりと、途中の食分・面積・太陽の高さが、国立天文台の値と同じ', () => {
  const m = (h, i, s) => h * 60 + i + s / 60, t = S.times(966.8); near(S.jst(t.start), m(10, 5, 35), .2, '始め'); near(S.jst(t.top), m(11, 43, 43), .2, '最大'); near(S.jst(t.end), m(13, 27, 27), .2, '終わり');
  for (const [h, i, s, mag, area, alt] of [[10, 20, 0, .15, .067, 30.7], [11, 0, 0, .551, .441, 33.5], [11, 40, 0, .926, .882, 34.9], [11, 43, 43, .942, .897, 34.9], [12, 20, 0, .632, .533, 34.6], [13, 0, 0, .259, .149, 32.7]]) {
    const o = S.sky(m(h, i, s) - S.jst(0), 966.8), n = `${h}:${i}`; near(o.mag, mag, .003, n + ' 食分'); near(1 - o.rest, area, .003, n + ' 面積'); near(o.alt, alt, .1, n + ' 高さ');
  }
});
test('ΔT を変えても、最も欠けた時に残る光は 10〜11%（下調べの表と同じ）', () => {
  for (const [dt, clock, rest] of [[777.5, '午前11時43分', .113], [1100, '午前11時35分', .1], [1560, '午前11時23分', .101], [2020, '午前11時11分', .101]]) { const t = S.times(dt); assert.equal(S.clock(t.top), clock); near(S.sky(t.top, dt).rest, rest, .0006, 'ΔT ' + dt); }
  for (let dt = 700; dt <= 2100; dt += 100) { const r = S.sky(S.times(dt).top, dt).rest; assert.ok(r > .0995 && r < .12, dt + ' ' + r); }
});
/* USNO Circular No. 171: 照度の幅は 124000 ルクスまで（4 章）。Figure 3 の例は、高さ -10°（整数に丸めた値）で 0.0278 ルクス */
test('照度の式が、元の資料の値と同じ。高さが下がると必ず暗くなる', () => {
  near(S.lux(90), 124000, 500, '天頂'); assert.ok(S.lux(-10.5) < .0278 && .0278 < S.lux(-9.5)); for (let h = -18; h < 90; h += .25) assert.ok(S.lux(h + .25) > S.lux(h), String(h));
});
test('日の入りからの分: 同じ照度になる時刻へ戻せて、最も欠けた時は 44 分前。日食の間、日の入りの明るさまで暗くなる時は無い', () => {
  for (const d of [-150, -44, 0, 30, 50]) near(S.same(S.lux(S.alt(S.SET + d))).d, d, .05, String(d)); assert.equal(S.from(S.same(TOP.lux).d), '日の入りの約44分前'); assert.equal(S.clock(S.SET), '午後4時53分');
  for (let t = S.T0; t <= S.T1; t++) assert.ok(S.sky(t).lux > 9 * S.lux(-.8333), String(t));
});
test('絵の明るさは照度の対数に比例し、最も欠けた時でも、日食の無い時から 1 割ほどしか下がらない', () => {
  near(S.tone(1000) - S.tone(100), S.tone(10) - S.tone(1), 1e-9, '10 倍ごと'); assert.equal(S.tone(S.NIGHT), 0); near(S.tone(TOP.full) - S.tone(TOP.lux), .113, .002, '差');
});
test('時刻・照度・日の入りの字と、URL の時刻', () => {
  assert.deepEqual([600, 720, 735, 810].map(S.clock), ['午前10時', '正午', '午後12時15分', '午後1時30分']); assert.deepEqual([61240, 662, 1.68, .0005].map(S.sig), ['61,000', '660', '1.7', '0.0005']);
  assert.deepEqual([-197, -60, .2, 12].map(S.from), ['日の入りの約3時間17分前', '日の入りの約1時間前', '日の入りのころ', '日の入りの約12分後']);
  assert.equal(S.parse('1143'), 703); for (const s of ['0959', '1331', '1261', '<b>', '', null]) assert.equal(S.parse(s), null);
});
test('画面: 題、冒頭の数字が計算と同じ、本文と出典、研究の題と年。金環か部分かは、研究が分かれる事だけを書く。発見の字が無い', () => {
  assert.match(html, /<h1>水島の戦いの日の日食と、空の明るさ<\/h1>/); const s = html.replace(/<[^>]+>/g, ''); assert.ok(s.includes(`最も欠けた時も太陽の光は${S.pct(TOP.rest)}残り、晴れていれば${S.from(S.same(TOP.lux).d)}と同じ明るさ。`));
  for (const w of ['天俄に曇りて日の光も見えず、闇の夜の如くになりたれば', '平氏の兵共は兼て知りたりければ', '国民図書、1926年）317ページ', '1183年11月17日の水島日食に関するΔT', '日本天文学会2012年春季年会', '『玉葉』に見える日蝕記事の検討', '2011年', "Eclipse Predictions by Fred Espenak and Jean Meeus (NASA's GSFC)", 'Circular No. 171']) assert.ok(s.includes(w), w);
  for (const w of ['分かれていて、斉藤国治『星の古記録』（1982年）は金環食、Stephenson（1997年）のΔTを使う計算は部分食とする。金環食になるのは、ΔTが1100〜2020秒の場合。', '注14（50ページ）は、水島では金環食になったはずとする。', '（2011年）43ページ。', '1100秒と2020秒は、水島で金環食になる範囲の両端。']) assert.ok(s.includes(w), w);
  const kenkyu = /この日食を扱った研究[\s\S]*?国立天文台の値との比較/; assert.match(s, kenkyu); assert.doesNotMatch(s.replace(kenkyu, '') + app, /金環|部分食|部分日食/); assert.doesNotMatch(s + app, /発見|判明|暦を作る/);
  const ring = (d) => { const q = S.sky(S.times(d).top, d); return q.gap < 1 - q.k; }; assert.deepEqual([S.DT, 1080, 1120, 1560, 2000, 2050].map(ring), [false, false, true, true, true, false]);
});
test('縦書きの字がある。外へ送らず、端末にも残さない', () => {
  const KU = new Function(fs.readFileSync(path.join(DIR, 'ku.js'), 'utf8') + ';return KU')().map((q) => q.t); assert.deepEqual(KU, ['寿永二年', '閏十月一日', '水島', '闇の夜の如く']);
  assert.doesNotMatch(fs.readdirSync(DIR).map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n'), /localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/);
});
