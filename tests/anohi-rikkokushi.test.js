'use strict';
/* 日本後紀〜三代実録の日食の記事と、都の空（anohi/rikkokushi/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/rikkokushi/sora.js'), ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'anohi/rikkokushi'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), html = read('index.html'), text = html.replace(/<[^>]+>/g, '');
const CSV = fs.readFileSync(path.join(__dirname, 'fixtures/rikkokushi-hyo.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split(',')), GYAKU = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/rikkokushi-gyaku.json'), 'utf8'));
const by = Object.fromEntries(S.L.map((r) => [r.iso, r])), min = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; }, near = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t}: ${a} と ${b}`), J = (f) => S.L.filter((r) => r.kiji && f(r));

test('89 件の書・巻・和暦・干支・都・分類が、下調べの表と同じ。日付の順に並ぶ', () => {
  const K = { kaketa: '欠けた', yoru: '地平線の下', hiru: '昼だが欠けない', nashi: '食が無い' }; assert.equal(CSV.length, 89);
  for (const c of CSV) { const r = by[c[4]]; assert.deepEqual([r.s0.name, r.maki, r.wareki, r.kan, r.m0.name, K[r.j.kind]], [c[0], +c[1], c[2], c[3], c[5] + '京', c[6]], c[4]); }
  assert.deepEqual(J(() => true).map((r) => r.iso), CSV.map((c) => c[4])); assert.deepEqual(S.L.map((r) => r.iso), S.L.map((r) => r.iso).sort());
});
test('欠けた 34 件の食分（0.002 の内）、最大・始め・終わりの時刻（1 分の内）、高さ、欠けて昇る・入るが、表と同じ', () => {
  let n = 0; for (const c of CSV) if (c[7]) { n++; const r = by[c[4]], j = r.j; near(j.mag, +c[8], .002, c[4] + ' 食分'); near(j.at, min(c[7]), 1, c[4] + ' 最大'); near(S.sky(r, j.at).alt, +c[9], .2, c[4] + ' 高さ'); near(j.start, min(c[10]), 1, c[4] + ' 始め'); near(j.end, min(c[11]), 1, c[4] + ' 終わり'); assert.deepEqual([j.rising, j.setting], [c[12] === '○', c[13] === '○'], c[4]); }
  assert.equal(n, 34);
});
test('都で見えない 53 件: 食が最大の時刻が表と同じ（1 分の内。前の日の件も）。4 件だけは、都での最大の時刻', () => {
  let n = 0; const tochi = []; for (const c of CSV) if (!c[7] && c[14]) { n++; const [d, t] = c[14].split(' '), r = by[c[4]]; if (r.j.tochi) { tochi.push(r.y); continue; } near(r.j.at, min(t) + (d === c[4] ? 0 : d < c[4] ? -1440 : 1440), 1, c[4]); }
  assert.equal(n, 53); assert.deepEqual(tochi, [854, 858, 870, 883]); assert.ok(text.includes(`${tochi.join('・')}年の4件は、都で最も欠ける時刻に`));
  for (const r of J((r) => r.j.kind === 'yoru')) assert.ok(S.sky(r, r.j.at).alt < S.RIM, r.iso); for (const r of J((r) => r.j.kind === 'hiru')) { assert.ok(S.sky(r, r.j.at).alt > S.RIM, r.iso); for (let t = r.j.at - 180; t <= r.j.at + 180; t += 2) assert.equal(S.sky(r, t).mag, 0, r.iso); }
});
test('記事の無い 4 件の日付・書・食分・時刻が、下調べの表と同じ', () => {
  assert.deepEqual(S.L.filter((r) => !r.kiji).map((r) => [r.iso, r.sho]), GYAKU.map((g) => [g.iso, g.book])); for (const g of GYAKU) { const r = by[g.iso]; assert.equal(r.j.kind, 'kaketa'); near(r.j.mag, g.mag, .002, g.iso); near(r.j.at, min(g.at), 1, g.iso); assert.deepEqual([r.j.rising, r.j.setting], [g.rising, g.setting]); }
});
test('記事の字: どの件にも日食の字と、その日の干支が在る（794 年だけは底本が癸未）。日付の月と、書の期間が合う', () => {
  for (const r of J(() => true)) { assert.match(r.honbun, /日(有蝕(之)?|蝕無光|蝕十五分之)/, r.iso); if (r.iso !== '794-05-04') assert.ok(r.honbun.includes(r.kan.slice(0, 2)), r.iso); assert.equal(/朔/.test(r.kan), /月1日$/.test(r.wareki), r.iso); assert.ok(r.iso >= r.s0.from && r.iso < r.s0.to, r.iso); }
  assert.equal(by['794-05-04'].honbun, '四月癸未朔。日有蝕。'); assert.equal(by['873-07-28'].honbun, '秋七月癸亥朔。日蝕無光。虧昃如月初生。自午至未乃復。'); assert.equal(S.moto(by['792-11-19']), '日本後紀の逸文（日本紀略）'); assert.equal(S.moto(by['877-05-17']), '日本三代実録 巻31');
  assert.equal(J((r) => r.sho === 0 && !r.maki).length, 17); assert.ok(J((r) => r.sho > 0).every((r) => r.maki)); assert.match(html, /<tr class="uchi"><th scope="row">うち逸文<\/th><td><\/td><td>17<\/td>/);
});
test('画面の数が、計算の数と同じ', () => {
  const K = S.KAZU; assert.deepEqual(K, { kiji: 89, kaketa: 34, yoru: 34, hiru: 19, nashi: 2, nai: 4 }); assert.equal(K.kaketa + K.yoru + K.hiru + K.nashi, K.kiji);
  assert.ok(text.includes(`792〜887年の日食の記事${K.kiji}件のうち、計算すると都で太陽が欠けたのは${K.kaketa}件。${K.yoru}件は、食が最大のころ、太陽が地平線の下。`)); assert.match(html, />89件 = 34 \+ 53 \+ 2</); assert.ok(text.includes(`都で欠けた${K.kaketa + K.nai}件のうち、記事がない${K.nai}件`)); assert.ok(text.includes(`${S.L.length}件を表で見る`));
  const y = (L) => L.map((r) => r.y).join('・'); assert.ok(text.includes(`欠けた${y(J((r) => r.j.rising || r.j.setting))}年の7件は`)); assert.deepEqual(J((r) => r.j.mag < .1).map((r) => r.iso), ['829-11-30', '867-06-06']); assert.match(text, /829年・867年6月の2件は、食分が0\.1より小さい/);
});
test('六国史の表: 前の 2 書は、それぞれのページの計算の数。後の 4 書は、このページの数', () => {
  const T = [...html.matchAll(/<tr(?: class="uchi")?><th scope="row">(?:<a [^>]*>)?([^<]+)(?:<\/a>)?<\/th><td>[^<]*<\/td><td>(\d+)<\/td><td>(\d+)<\/td><td>(\d+)<\/td><td>(\d+)<\/td><\/tr>/g)].map((m) => [m[1], ...m.slice(2).map(Number)]), N = require('../anohi/nihonshoki/sora.js'), Z = require('../anohi/shokunihongi/sora.js').KAZU, k = N.L.map((r) => N.judge(r).kind), c = (f) => k.filter(f).length;
  assert.deepEqual(T, [['日本書紀', k.length, c((x) => x === 'mieru'), c((x) => ['hiru', 'yoru', 'yama'].includes(x)), c((x) => x === 'nashi')], ['続日本紀', Z.kiji, Z.kaketa, Z.yoru + Z.hiru, Z.nashi], ...S.SHO.flatMap((s, i) => [[['日本後紀', '続日本後紀', '文徳実録', '三代実録'][i], s.kiji, s.kaketa, s.mienai, s.nashi], ...(i ? [] : [['うち本文', true], ['うち逸文', false]].map(([n, h]) => { const q = J((r) => r.sho === 0 && !!r.maki === h).map((r) => r.j.kind), c = (...k) => q.filter((x) => k.includes(x)).length; return [n, q.length, c('kaketa'), c('yoru', 'hiru'), c('nashi')]; }))])]);
  const hyo = (s) => /<table class="roku">[^]*?download>[^\n]*/.exec(s)[0].replace(/<\/?a\b[^>]*>/g, ''); for (const a of ['nihonshoki', 'shokunihongi']) assert.equal(hyo(fs.readFileSync(path.join(ROOT, 'anohi', a, 'index.html'), 'utf8')), hyo(html), a);
  for (const t of T) assert.equal(t[1], t[2] + t[3] + t[4], t[0]);
});
/* 49・38・31 は、NASA の表の 792〜887 年の食を全部計算した下調べの数（Q-2851）。記事の数はここで数える */
test('夜の日食の記事の数: 831 年 3 月まで 2 件、861 年まで 12 件、887 年まで 20 件', () => {
  const n = (a, b) => J((r) => r.j.kind === 'yoru' && r.iso >= a && r.iso < b).length; assert.deepEqual([n('792', '831-04'), n('831-04', '862'), n('862', '888')], [2, 12, 20]); assert.match(text, /792年〜831年3月が49件中2件、831年4月〜861年が38件中12件、宣明暦を使った862〜887年が31件中20件/);
});
/* 国立天文台「日月食等データベース」の各地予報（2026-12-30。都の座標、日本標準時、ΔT は S2020）。app.js の表と同じ値 */
test('国立天文台の値との表 13 件: 食分の差 0.007、時刻の差 1 分ほどの内。867 年 11 月はどちらも見えない', () => {
  const T = [...read('app.js').matchAll(/'(\d{3}-\d\d-\d\d)': (?:\['(\d+:\d\d)', '(\d\.\d{3})'\]|null)/g)]; assert.equal(T.length, 13);
  for (const [, d, t, m] of T) { const j = by[d].j; if (!t) { assert.equal(d, '867-11-30'); assert.equal(j.kind, 'hiru'); continue; } near(j.mag, +m, .007, d); near(j.at + 540 - by[d].m0.lon * 4, min(t) + .5, 1.6, d); }
});
test('都: 794 年 11 月 18 日から平安京。座標は、大極殿遺址碑の度分秒と同じ', () => {
  assert.deepEqual(['794-05-04', '795-04-24'].map((d) => by[d].m0.name), ['長岡京', '平安京']); assert.ok(S.L.every((r) => r.m0)); const h = S.MIYAKO.find((m) => m.id === 'heian'); near(h.lat, 35 + 1 / 60 + 8.9 / 3600, 1e-5, '緯度'); near(h.lon, 135 + 44 / 60 + 32 / 3600, 1e-5, '経度');
});
test('どの件の字にも壊れた値が無い。食の無い 2 件は、最も近い食の日付を出す', () => {
  for (const r of S.L) { const w = S.words(r); assert.doesNotMatch(w.ans.join('') + w.sub + r.wareki, /NaN|undefined|null|-/, r.iso); } assert.equal(S.words(by['816-03-13']).sub, '最も近い日食は816年3月3日'); assert.equal(S.words(by['840-10-30']).sub, '食の最大は前の日の午後1時3分（地方時）。太陽は南南西、高さ37°');
  assert.deepEqual(S.words(by['873-07-28']), { ans: ['太陽の直径の', '89%', 'が欠けた'], sub: '午後0時39分（地方時）に最大。太陽は南南西、高さ72°' });
});
test('URL の ?d=: 在る日はその件、無い日と壊れた値は 873 年 7 月 28 日', () => { for (const d of [null, '', '873-07-29', '<b>', '__proto__']) assert.equal(S.L[S.parse(d)].iso, '873-07-28'); for (const r of S.L) assert.equal(S.parse(r.iso), r.i); });
test('説は、名・題・年・ページつきで論文の節にだけ書く。議論の引用は底本の字', () => {
  assert.match(text, /吉田拓矢「日本古代における日蝕予報」（時間学研究 第11巻、2020年、19〜34ページ）/); assert.match(text, /「夜蝕不奏」/); assert.match(text, /「雖當夜食。不可不奏」/); const ron = /<h2>見えない日食の記事についての論文<\/h2>[^]*?<\/section>/.exec(html)[0];
  assert.doesNotMatch(html.replace(ron, '') + read('app.js') + read('sora.js'), /予報を|予報して|発見|定説|誤り|間違|分かった|的中/); assert.equal((text.match(/天気は分からない/g) || []).length, 1); assert.match(html, /Eclipse Predictions by Fred Espenak and Jean Meeus \(NASA's GSFC\)/);
});
test('月食の記事: 17 件 = 見えた 11 + 食の無い 6。見えない 56 回の記事は 0 件。日食の 53 件は計算の数と同じ', () => {
  const G = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/rikkokushi-gesshoku.json'), 'utf8')), n = (f) => G.shoku.filter(f).length;
  assert.equal(G.shoku.length, 142); assert.equal(n((x) => x.mieta), 86); assert.equal(n((x) => !x.mieta), 56); assert.equal(n((x) => x.kiji && x.mieta), 11); assert.equal(n((x) => x.kiji && !x.mieta), 0); assert.equal(G.nashi.length, 6);
  assert.ok(text.includes('月食の記事は17件。11件は都で見えた月食、6件は月食のない日の記事。都で見えない月食は792年〜887年に56回起きたが、その記事はない。日食は、都で見えなかった53件も記事になっている。')); assert.ok(text.includes('皆既・部分月食142回'));
  assert.equal(J((r) => r.j.kind === 'yoru' || r.j.kind === 'hiru').length, 53); assert.ok(html.includes('（天文月報 第9巻第5号、1916年、52〜55ページ）'));
});
test('リンクと絵の先が在る。前の 2 書のページから、文の中のリンクが 1 本ずつ在る', () => {
  for (const a of ['shokunihongi', 'nihonshoki']) assert.equal((fs.readFileSync(path.join(ROOT, 'anohi', a, 'index.html'), 'utf8').match(/<a href="\.\.\/rikkokushi\/">[^<]/g) || []).length, 1, a);
  for (const [, u] of html.matchAll(/(?:href|src)="(\.[^"]+)"/g)) { const t = path.resolve(DIR, u); if (path.relative(ROOT, t).startsWith('..')) continue; assert.ok(fs.existsSync(u.endsWith('/') ? path.join(t, 'index.html') : t), u); } assert.ok(fs.existsSync(path.join(ROOT, 'anohi/og/rikkokushi.jpg')));
});
test('872 年 1 月 16 日: 日食は起きず、夕方に月と金星が近づく事までを書き、隠したとは書かない', () => { assert.match(text, /この日に日食は起きない。夕方、月と金星が0\.2°まで近づく計算になる。/); assert.doesNotMatch(text, /金星を隠/); });
test('データの表 172 件: 書き出した結果とファイルが同じ。書ごとの数が画面の表と同じ', () => {
  const B = require('../tools/build-nisshoku.js'), D = JSON.parse(B.read()), c = (b, k) => D.items.filter((r) => r.book === b && k(r)).length; assert.equal(B.output(), B.read()); assert.equal(D.license, 'CC0-1.0'); assert.equal(D.items.length, 172); assert.equal(D.items.filter((r) => r.lost_volume).length, 17);
  assert.deepEqual(D.items.map((r) => r.date), D.items.map((r) => r.date).sort()); assert.doesNotMatch(B.read(), /NaN|undefined/);
  for (const [b, n, k] of [['日本書紀', 11, 4], ['続日本紀', 72, 22], ['日本後紀', 20, 15], ['続日本後紀', 12, 7], ['日本文徳天皇実録', 10, 3], ['日本三代実録', 47, 9]]) assert.deepEqual([c(b, () => true), c(b, (r) => r.result === '都で欠けた')], [n, k], b); for (const r of D.items) assert.equal(r.magnitude != null, r.result === '都で欠けた', r.date);
});
test('外へ送らない・保存しない', () => { assert.doesNotMatch(fs.readdirSync(DIR).map(read).join('\n'), /localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/); });
test('都の絵の寺は、その年に在った物だけ。絵に出る 93 件の全部で確かめる', () => {
  const w = {}; new Function('window', read('miyako.js'))(w); const M = w.AnohiMiyako, out = {}; for (const r of S.L) { const d = M.dirOf(S.sky(r, r.j.at)); for (const id of Object.keys(M.TERA)) if (M.aru(id, r.m0.id, d, r.y)) (out[id] ??= []).push(r.y); }
  const HAJIME = { saijiKondo: 813, saijiKodo: 832, tojiKodo: 839 }; assert.deepEqual(Object.keys(M.TERA).sort(), Object.keys(HAJIME).sort()); for (const [id, y] of Object.entries(HAJIME)) { assert.ok(out[id].length, id); assert.ok(Math.min(...out[id]) > y, id); }
});
