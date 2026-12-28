'use strict';
/* 本能寺の変の前日の日食（anohi/honnoji/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/honnoji/sora.js'), K = S.PLACES.kyoto, Z = S.PLACES.azuchi;
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'anohi', 'honnoji'), html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const local = (p, h, m, s) => h * 60 + m + (s || 0) / 60 - 540 + p.lon * 4;   // 日本標準時 → その場所の地方平均時の分
const near = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t}: ${a} と ${b}`), turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;

/* 国立天文台「日本の暦日データベース」（2026-12-28） */
test('天正 10 年 6 月 1 日 = ユリウス暦 1582-06-20 = 今の暦の 6 月 30 日。5 月は 29 日まで。6 月 2 日はその次の日', () => {
  const o = S.date(S.DAY1); assert.deepEqual([o.iso, o.gm, o.gd, o.lunar], ['1582-06-20', 6, 30, { m: 6, d: 1 }]);
  assert.deepEqual([S.date(S.DAY1 - 1).iso, S.date(S.DAY1 - 1).lunar], ['1582-06-19', { m: 5, d: 29 }]); assert.deepEqual([S.date(S.DAY1 + 1).iso, S.date(S.DAY1 + 1).lunar, S.date(S.DAY1 + 1).gm], ['1582-06-21', { m: 6, d: 2 }, 7]);
  assert.deepEqual([S.date(0).iso, S.date(0).lunar, S.date(S.N - 1).iso, S.date(S.N - 1).lunar], ['1582-06-15', { m: 5, d: 25 }, '1582-06-25', { m: 6, d: 6 }]);
});
/* 国立天文台「日月食等データベース」の各地予報（2026-12-28。日本標準時、ΔT 140.2 秒） */
test('食の始め・最大・終わりと食分・面積が、国立天文台の値と同じ（30 秒と 0.002 の内）', () => {
  for (const [p, a, b, c, mag, area] of [[K, [14, 15, 36], [15, 27, 18], [16, 31, 27], .592, .498], [Z, [14, 16, 17], [15, 27, 25], [16, 31, 9], .584, .489]]) {
    const t = S.times(p); near(t.start, local(p, ...a), .5, p.name + ' 始め'); near(t.top, local(p, ...b), .5, p.name + ' 最大'); near(t.end, local(p, ...c), .5, p.name + ' 終わり');
    const o = S.sky(p, S.DAY1, t.top); near(o.mag, mag, .002, p.name + ' 食分'); near(o.area, area, .002, p.name + ' 面積');
  }
});
test('途中の食分・面積・月の向き・太陽の高さと方位が、国立天文台の表と同じ（京都）', () => {
  for (const [h, m, mag, area, v, alt, az] of [[14, 30, .158, .074, 200, 55.4, 260.5], [15, 0, .457, .346, 179, 49.3, 265.7], [15, 20, .581, .485, 151, 45.2, 268.8], [15, 40, .557, .458, 115, 41.1, 271.7], [16, 0, .391, .277, 90, 37, 274.4], [16, 20, .153, .07, 77, 32.9, 277]]) {
    const o = S.sky(K, S.DAY1, local(K, h, m)); near(o.mag, mag, .005, h + ':' + m + ' 食分'); near(o.area, area, .005, h + ':' + m + ' 面積'); near(turn(o.v - v), 0, 1.5, h + ':' + m + ' 向き'); near(o.alt, alt, .1, h + ':' + m + ' 高さ'); near(o.az, az, .1, h + ':' + m + ' 方位');
  }
});
/* NASA の表: 食の最大 05:30:27 TD、北緯 35.0°・東経 100.8°、太陽の高さ 78°、月と太陽の直径の比 1.0210 */
test('ベッセル要素: NASA の表の「食の最大」の場所と時刻で、太陽と月の中心が重なる', () => {
  const p = { lat: 35.01921, lon: 100.77307 }, t = 5 * 60 + 30 + (27 - S.DT) / 60 + p.lon * 4, o = S.bessel(p, t);
  assert.ok(o.gap < .001, String(o.gap)); near(o.k, 1.02096, .0001, '直径の比'); near(S.look(p, S.DAY1, t).alt, 78.1, .1, '高さ');
});
test('astro.js だけで出した重なりとの差: 最大の時刻で中心の間隔 0.02° の内', () => {
  for (const p of [K, Z]) { const t = S.times(p).top; near(S.sky(p, S.DAY1, t).sep, S.look(p, S.DAY1, t).sep, .02, p.name); }
});
test('前後の日には食がない。太陽と月の間隔は、いちばん近い日で 12° より大きい', () => {
  for (const p of [K, Z]) for (let i = 0; i < S.N; i++) if (i !== S.DAY1) for (let t = S.T0; t <= S.T1; t += 30) { const o = S.sky(p, i, t); assert.equal(o.mag, 0); assert.equal(o.area, 0); assert.ok(o.sep > 12, i + ' ' + o.sep); }
});
test('面積: 離れている・ちょうど重なる・月が小さい時', () => { assert.equal(S.area(2.1, 1), 0); assert.equal(S.area(0, 1.02), 1); near(S.area(0, .9), .81, 1e-9, '金環'); near(S.area(1, 1), .391, .001, '半分ずれ'); });
test('時刻の字。URL の日付・時刻・場所は、範囲の外と読めない字を読まない', () => {
  assert.deepEqual([S.clock(840), S.clock(930.6), S.clock(1020)], ['午後2時', '午後3時31分', '午後5時']);
  assert.deepEqual(S.parse('1582-06-21', '1545', 'azuchi'), { i: 6, t: 945, p: 'azuchi' });
  for (const [d, t, p] of [['1582-06-14', '1359', 'osaka'], ['1582-06-26', '1701', 'toString'], ['1582-06-2', '1565', '<b>'], [null, null, null]]) assert.deepEqual(S.parse(d, t, p), { i: null, t: null, p: null });
});
test('画面: 題、noindex、出典、国立天文台の値', () => {
  const app = fs.readFileSync(path.join(DIR, 'app.js'), 'utf8'); assert.match(html, /<h1>本能寺の変の前日の日食<\/h1>/); assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /Eclipse Predictions by Fred Espenak and Jean Meeus \(NASA's GSFC\)/); for (const s of ['14:15:36', '15:27:18', '16:31:27', '14:16:17', '15:27:25', '16:31:09']) assert.ok(app.includes(s), s);
  assert.ok(!fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').includes('honnoji'));
});
test('縦書きの字が、日付の順に全部ある', () => {
  const KU = new Function(fs.readFileSync(path.join(DIR, 'ku.js'), 'utf8') + ';return KU')().map((q) => q.t), n = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  assert.deepEqual(KU, ['天正十年', ...Array.from({ length: S.N }, (_, i) => { const { m, d } = S.date(i).lunar; return n[m] + '月' + (d > 20 ? '二十' + n[d - 20] : n[d]) + '日'; }), '京都', '安土']);
});
test('外へ送らない。保存は 1 つのキーだけ', () => {
  const all = fs.readdirSync(DIR).map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n'); assert.doesNotMatch(all, /sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/);
  assert.deepEqual([...new Set(all.match(/hoshizora-sanpo_[\w-]+/g))], ['hoshizora-sanpo_anohi-honnoji']); assert.equal((all.match(/localStorage\.setItem\(/g) || []).length, 1);
});
