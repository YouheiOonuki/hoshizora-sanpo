'use strict';
/* 続日本紀の日食の記事と、都の空（anohi/shokunihongi/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/shokunihongi/sora.js'), ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'anohi/shokunihongi'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), html = read('index.html'), text = html.replace(/<[^>]+>/g, '');
const CSV = fs.readFileSync(path.join(__dirname, 'fixtures/shokunihongi-hyo.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split(',')), GYAKU = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/shokunihongi-gyaku.json'), 'utf8'));
const by = Object.fromEntries(S.L.map((r) => [r.iso, r])), min = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; }, near = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t}: ${a} と ${b}`), J = (f) => S.L.filter((r) => r.maki && f(r));

test('72 件の巻・和暦・干支・都・分類が、下調べの表と同じ。日付の順に並ぶ', () => {
  const K = { kaketa: '欠けた', yoru: '地平線の下', hiru: '昼だが欠けない', nashi: '食が無い' }; assert.equal(CSV.length, 72);
  for (const c of CSV) { const r = by[c[4]]; assert.deepEqual([r.maki, r.wareki, r.kan, r.m0.name, K[r.j.kind]], [+c[1], c[2].replace(/(\D)1年/, '$1元年'), c[3], c[5] + '京', c[6]], c[4]); }
  assert.deepEqual(J(() => true).map((r) => r.iso), CSV.map((c) => c[4])); assert.deepEqual(S.L.map((r) => r.iso), S.L.map((r) => r.iso).sort());
});
test('欠けた 22 件の食分（0.001 の内）、最大・始め・終わりの時刻（1 分の内）、面積、太陽の高さ、欠けて昇る・入るが、表と同じ', () => {
  let n = 0; for (const c of CSV) if (c[7]) { n++; const r = by[c[4]], j = r.j; near(j.mag, +c[8], .001, c[4] + ' 食分'); near(j.at, min(c[7]), 1, c[4] + ' 最大'); near(j.area, +c[9], .002, c[4] + ' 面積'); near(S.sky(r, j.at).alt, +c[10], .1, c[4] + ' 高さ'); near(j.start, min(c[11]), 1, c[4] + ' 始め'); near(j.end, min(c[12]), 1, c[4] + ' 終わり'); assert.deepEqual([j.rising, j.setting], [c[13] === '○', c[14] === '○'], c[4]); }
  assert.equal(n, 22);
});
test('見えない 48 件の、食が最大の時刻が表と同じ（1 分の内。次の日にかかる 3 件も）', () => {
  let n = 0; for (const c of CSV) if (!c[7] && c[16]) { n++; const [d, t] = c[16].split(' '), r = by[c[4]]; near(r.j.at, min(t) + (d === c[4] ? 0 : 1440), 1, c[4]); } assert.equal(n, 48);
  assert.deepEqual(S.L.filter((r) => r.j.at >= 1440).map((r) => r.iso), ['710-05-03', '720-10-06', '730-10-16']);
});
/* gyaku.json の時刻は、秒を切り捨てた分。日の出の時の食分は、5 秒きざみで見た値なので、0.0015 まで違う（785 年） */
test('記事の無い 14 件の日付・都・食分・時刻・高さが、下調べの表と同じ', () => {
  assert.deepEqual(S.L.filter((r) => !r.maki).map((r) => r.iso), GYAKU.map((g) => g.iso)); assert.equal(GYAKU.length, 14);
  for (const g of GYAKU) { const r = by[g.iso]; assert.equal(r.j.kind, 'kaketa'); assert.equal(r.m0.name, g.miyako + '京'); near(r.j.mag, g.mag, .002, g.iso); near(r.j.at, min(g.at) + .5, .6, g.iso); near(S.sky(r, r.j.at).alt, g.alt, .6, g.iso); assert.deepEqual([r.j.rising, r.j.setting], [g.rising, g.setting], g.iso); }
});
test('夜の 35 件は、食が最大の時刻に太陽が地平線の下に在る。昼の 13 件は上に在って、食の間に欠けない', () => {
  for (const r of J((r) => r.j.kind === 'yoru')) assert.ok(S.sky(r, r.j.at).alt < S.RIM, r.iso); for (const r of J((r) => r.j.kind === 'hiru')) { assert.ok(S.sky(r, r.j.at).alt > S.RIM, r.iso); for (let t = r.j.at - 180; t <= r.j.at + 180; t += 2) assert.equal(S.sky(r, t).mag, 0, r.iso); }
});
test('画面の数が、計算の数と同じ', () => {
  const K = S.KAZU; assert.deepEqual(K, { kiji: 72, kaketa: 22, yoru: 35, hiru: 13, nashi: 2, nai: 14 }); assert.ok(text.includes(`697〜791年の「日有蝕之」${K.kiji}件のうち、計算すると都で太陽が欠けたのは${K.kaketa}件。${K.yoru}件は、食が最大のころ、太陽が地平線の下。`)); assert.ok(html.includes(`<h1>続日本紀の日食の記事${K.kiji}件と、都の空</h1>`));
  assert.ok(text.includes(`都で欠けた${K.kaketa + K.nai}件のうち、続日本紀に記事がない${K.nai}件`)); assert.ok(text.includes(`${S.L.length}件を表で見る`));
  const y = (L) => L.map((r) => r.y).join('・'), low = J((r) => r.j.mag < .1); assert.equal(low.length, 3); assert.ok(text.includes(low.map((r) => r.y + '年').join('・') + 'の3件は、食分が0.1より小さい'));
  assert.ok(text.includes(`${y(J((r) => r.j.kind === 'kaketa' && r.j.at < 720 && S.sky(r, r.j.at).alt < 5 && ['731', '736', '741', '776'].includes(String(r.y))))}年の4件は、東の山のために見えなかった可能性がある`));
});
/* 国立天文台「日月食等データベース」の各地予報（2026-12-29。都の座標、日本標準時、ΔT は S2020）。app.js の表と同じ値 */
test('国立天文台の値との表 12 件: 食分の差 0.004、時刻の差 1 分の内。719 年はどちらも見えない', () => {
  const T = [...read('app.js').matchAll(/'(\d{3}-\d\d-\d\d)': (?:\['(\d+:\d\d)', '(\d\.\d{3})'\]|null)/g)]; assert.equal(T.length, 12);
  for (const [, d, t, m] of T) { const j = by[d].j; if (!t) { assert.equal(d, '719-05-24'); assert.equal(j.kind, 'hiru'); continue; } near(j.mag, +m, .004, d); near(j.at + 540 - by[d].m0.lon * 4, min(t) + .5, 1.2, d); }
});
test('都: 710 年 4 月 13 日から平城京、741 年〜744 年 2 月は恭仁京、784 年 12 月から長岡京。どの件にも都が在る', () => {
  assert.deepEqual(['710-05-03', '709-11-06', '740-04-01', '741-03-22', '743-07-26', '746-05-25', '783-11-29', '785-04-14'].map((d) => by[d].m0.name), ['平城京', '藤原京', '平城京', '恭仁京', '恭仁京', '平城京', '平城京', '長岡京']); assert.ok(S.L.every((r) => r.m0));
});
test('どの件の字にも壊れた値が無い。食の無い 2 件は、前か後の食の日付を出す', () => {
  for (const r of S.L) { const w = S.words(r); assert.doesNotMatch(w.ans.join('') + w.sub, /NaN|undefined|null|-/, r.iso); } assert.match(S.words(by['698-08-12']).sub, /^1か月前の698年7月13日に食がある/); assert.match(S.words(by['765-10-19']).sub, /^1か月後の765年11月18日に食がある/);
  assert.deepEqual(S.words(by['734-12-30']), { ans: ['太陽の直径の', '86%', 'が欠けた'], sub: '午後0時58分に最大。太陽は南南西、高さ31°' });
});
test('URL の ?d=: 在る日はその件、無い日と壊れた値は 734 年 12 月 30 日', () => { for (const d of [null, '', '734-12-31', '<b>', '__proto__']) assert.equal(S.L[S.parse(d)].iso, '734-12-30'); for (const r of S.L) assert.equal(S.parse(r.iso), r.i); });
test('説は、題・年・ページつきで論文の節にだけ書く。全部について書くのは 1933 年の 1 本。言い過ぎる字が無い', () => {
  const setsu = /<section class="setsu">[^]*?<\/section>/.exec(html)[0], t = setsu.replace(/<[^>]+>/g, ''); assert.match(t, /Snellen “A few remarks on the subject of the Shoku Nihongi and the solar eclipses recorded therein”（1933年、151〜158ページ）[^]*（158ページ）/); assert.match(t, /「七世紀の日本天文学」（国立天文台報 第11巻、2008年）[^]*「続日本紀のはじめの部分」[^]*（55ページ）/); assert.match(t, /72件の全部について書いているのは、1933年の1本だけ/);
  const all = html.replace(setsu, '') + read('app.js') + read('sora.js'); assert.doesNotMatch(all, /予報を|発見|定説|誤り|間違|分かった|当たり|外れ/); assert.doesNotMatch(t, /発見|定説|誤り|分かった/); assert.equal((text.match(/天気は分からない/g) || []).length, 1); assert.match(html, /Eclipse Predictions by Fred Espenak and Jean Meeus \(NASA's GSFC\)/);
});
test('noindex。一覧・サイトマップ・ほかのページからのリンクが無い。リンクと絵の先が在る', () => {
  assert.match(html, /<meta name="robots" content="noindex">/); assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8'), /shokunihongi/); for (const f of ['', ...fs.readdirSync(path.join(ROOT, 'anohi')).filter((n) => n !== 'shokunihongi' && fs.existsSync(path.join(ROOT, 'anohi', n, 'index.html')))]) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'anohi', f, 'index.html'), 'utf8'), /shokunihongi/, f);
  for (const [, u] of html.matchAll(/(?:href|src)="(\.[^"]+)"/g)) { const t = path.resolve(DIR, u); if (path.relative(ROOT, t).startsWith('..')) continue; assert.ok(fs.existsSync(u.endsWith('/') ? path.join(t, 'index.html') : t), u); } assert.ok(fs.existsSync(path.join(ROOT, 'anohi/og/shokunihongi.jpg')));
});
test('外へ送らない・保存しない', () => { assert.doesNotMatch(fs.readdirSync(DIR).map(read).join('\n'), /localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/); });
test('件数の欄: 72 = 22 + 48 + 2。48 の内訳は 35 と 13 だけで、2 と 14 は別に置く', () => {
  const K = S.KAZU; assert.equal(K.kaketa + (K.yoru + K.hiru) + K.nashi, 72); assert.match(html, />72件 = 22 \+ 48 \+ 2</); const ul = /<div class="k-shita">[^]*?<ul>([^]*?)<\/ul>/.exec(html)[1];
  assert.deepEqual([...ul.matchAll(/data-n="(\w+)"/g)].map((m) => m[1]), ['yoru', 'hiru']); assert.match(html, /ほかに、記事なし <b data-n="nai">/);
});
test('都の絵の寺は、その年と都に在った物だけ。絵に出る 86 件の全部で確かめる', () => {
  const w = {}; new Function('window', read('miyako.js'))(w); const M = w.AnohiMiyako, out = {};
  for (const r of S.L) { const d = M.dirOf(S.sky(r, r.j.at)); for (const id of Object.keys(M.TERA)) if (M.aru(id, r.m0.id, d, r.y)) (out[id] ??= []).push(r.y); }
  const HAJIME = { motoyakushiji: 698, daikandaiji: 707, yakushiji: 718, yakushijiTo: 730, daianji: 749, daianjiTo: 766, kofukuji: 721, kofukujiTo: 730, daibutsuden: 751, todaijiTo: 764 };
  assert.deepEqual(Object.keys(M.TERA).sort(), Object.keys(HAJIME).sort()); for (const [id, y] of Object.entries(HAJIME)) { assert.ok(out[id].length, id); assert.ok(Math.min(...out[id]) > y, id); }
  assert.ok(Math.max(...out.daikandaiji) < 711); for (const r of S.L) if (['kuni', 'nagaoka'].includes(r.m0.id)) for (const d of 'esw') for (const id of Object.keys(M.TERA)) assert.ok(!M.aru(id, r.m0.id, d, r.y));
});
