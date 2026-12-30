'use strict';
/* 吾妻鏡の日食・月食の記事と、鎌倉の空（anohi/azumakagami/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/azumakagami/sora.js'), DIR = path.join(__dirname, '..', 'anohi/azumakagami'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), html = read('index.html'), text = html.replace(/<[^>]+>/g, '');
const [HD, ...ROW] = fs.readFileSync(path.join(__dirname, 'fixtures/azumakagami-hyo.tsv'), 'utf8').trim().split(/\r?\n/).map((l) => l.split('\t')), HYO = ROW.map((v) => Object.fromEntries(HD.map((h, i) => [h, v[i]])));
const by = Object.fromEntries(S.L.map((r) => [r.id, r])), min = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; }, near = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t}: ${a} と ${b}`), jikoku = (a, b, e, t) => near(((a - b + 720) % 1440 + 1440) % 1440, 720, e, t);

test('60 件の日付・区分・原文・鎌倉での見え方が、下調べの一覧と同じ', () => {
  assert.equal(HYO.length, 60); assert.equal(S.L.length, 71); assert.equal(new Set(S.L.map((r) => r.iso)).size, 71); assert.deepEqual(S.L.map((r) => r.iso), S.L.map((r) => r.iso).sort());
  for (const h of HYO) { const r = by[h['番号']], kind = r.j.kind, m = h['鎌倉での見え方']; assert.deepEqual([r.wareki, r.iso, r.ku, r.awa], [h['和暦'], h['ユリウス暦'], h['区分'], h['記録と計算']], r.id); assert.ok([h['原文_吉川本（国書刊行会1915）'], h['原文_国史大系（経済雑誌社）']].includes(r.honbun), r.id); assert.equal(kind === 'kaketa', /^(欠けた|見えた)/.test(m), `${r.id} ${kind} ${m}`); }
});
test('食分（0.012 の内）と、始め・最大・終わりの時刻（1.6 分の内）が一覧と同じ', () => {
  let n = 0; for (const h of HYO) { const r = by[h['番号']], j = r.j; if (j.kind !== 'kaketa') continue; n++; near(j.mag, +h['食分'], .012, r.id); jikoku(j.start, min(h['始め']), 1.6, r.id + ' 始め'); jikoku(j.end, min(h['終わり']), 1.6, r.id + ' 終わり'); if (!j.setting && !j.rising) jikoku(j.at, min(h['最大']), 1.6, r.id + ' 最大'); } assert.equal(n, 42);
});
/* 湯浅吉美 2007 の値と比べた 6 件は、下調べで 15 分以内。ここでは、その時の計算の値（鎌倉の地方時）から動いていない事を見る */
test('湯浅の論文の値と比べた日食 6 件の最大の時刻', () => { for (const [id, t] of [['S1', '07:53'], ['S2', '14:10'], ['S4', '13:16'], ['S13', '14:18'], ['S16', '17:44'], ['S21', '09:44']]) near(by[id].j.at, min(t), 1, id); });
test('国立天文台の値との表 15 件: 食分の差 0.015、時刻は国立天文台が 2〜6 分早い', () => {
  const T = [...read('app.js').matchAll(/'(\d{4}-\d\d-\d\d)': \['(\d+:\d\d)', '(\d\.\d{3})'\]/g)]; assert.equal(T.length, 15); for (const [, d, t, m] of T) { const r = S.L.find((r) => r.iso === d), q = ((r.j.at - min(t)) % 1440 + 1440) % 1440; near(r.j.mag, +m, .015, d); assert.ok(q > 2 && q < 6, `${d} ${q}`); }
});
test('画面の数。「見えた」23 件は、その日に欠けた 20 と、別の夜の 3、「見えず」27 件は 16 + 7 + 3 + 1。建長 4 年は数に入れない', () => {
  const K = S.KAZU; assert.deepEqual(K, { kiji: 59, nisshoku: 22, gesshoku: 37, mieta: 23, sonohi: 20, betsu: 3, mienu: 27, kakenai: 16, kumo: 7, hare: 3, tenNashi: 1, hoka: 9, ten: 45, awanai: 13, nai: 11 }); assert.equal(K.mieta + K.mienu + K.hoka, K.kiji); assert.equal(K.kakenai + K.kumo + K.hare + K.tenNashi, K.mienu);
  const n = (a) => S.X.filter((r) => r.awa === a).length; assert.deepEqual([n('合う'), n('合わない'), n('比べる字が無い')], [41, 13, 5]); assert.ok(!S.X.includes(by['S追'])); assert.ok(text.includes('残る46件は、合うのが41件、比べる字がないのが5件')); assert.ok(text.includes('合わない夜と日（13件）')); assert.ok(text.includes('「見えた」と書く23件のうち20件は、計算でもその日に鎌倉で欠けた。残る3件は'));
  assert.deepEqual(S.L.filter((r) => r.ku === '見えず' && r.hare).map((r) => r.id).sort(), ['M41', 'M46', 'M56', 'M60', 'S18', 'S5']); assert.deepEqual(Object.keys(S.CHIGAI).sort(), S.L.filter((r) => r.awa === '合わない').map((r) => r.id).sort());
});
test('開いた時点は 1215 年 9 月 9 日の皆既月食。「合う」で、天気の字が在る', () => {
  for (const d of [null, '', 'x', '__proto__', '1215-09-10']) assert.equal(S.L[S.parse(d)].id, 'M30'); const r = by.M30; assert.deepEqual([r.awa, r.ku, r.ten, r.j.full, r.honbun], ['合う', '見えた', '晴', true, '十四日、辛丑、晴、子刻月蝕、皆既正見、']); assert.equal(S.words(r).sub, '9月10日午前1時47分（地方時）に最大。月は南西、高さ43°'); for (const q of S.L) assert.equal(S.parse(q.iso), q.i);
});
test('1244 年 2 月 25 日の月食は、欠けたまま昇り、昇った後に皆既になる', () => { const j = by.M51.j; assert.ok(j.rising && j.start < j.a && j.a < j.A0 && j.A0 < j.at); assert.equal(S.sky(by.M51, j.a).mag < 1, true); assert.equal(S.words(by.M51).sub, '午後5時52分（地方時）に欠けたまま昇り、午後7時に最大'); });
test('月食の影の向き: 欠け始めの影は、月の東の側に在る（鎌倉から見て、南の空なら左）', () => { const r = by.M38, o = S.sky(r, r.j.start + 5); assert.ok(o.v > 20 && o.v < 160, String(o.v)); });
test('記事の無い日食 11 件は食分 0.3 以上。1243 年は 0.81', () => { const N = S.L.filter((r) => !r.kiji); assert.equal(N.length, 11); assert.ok(N.every((r) => r.j.mag >= .3)); near(by['N1243-03-22'].j.mag, .81, .005, '1243'); });
test('建長 4 年: 2 つの版の字。どちらが正しいかは書かない', () => { const r = by['S追']; assert.match(r.honbun, /巳一點日三分正現/); assert.match(r.kokushi, /月三分正現/); assert.doesNotMatch(text + read('app.js') + read('sora.js'), /誤り|誤写|正しいのは|初めて見つけ|新発見/); });
test('湯浅の 2 本を、題・年・ページつきで挙げる。公開の前なので noindex', () => { assert.match(text, /1件ずつ計算して記事と比べた研究は、湯浅吉美の論文が先にある/); assert.match(text, /「『吾妻鏡』に見える日蝕記事の検証：東国武家社会における日蝕の扱い」（埼玉学園大学紀要 人間学部篇 第7号、2007年、53〜66ページ）/); assert.match(text, /同 第10号、2010年、63〜76ページ/); assert.match(html, /<meta name="robots" content="noindex">/); assert.match(text, /Eclipse Predictions by Fred Espenak and Jean Meeus \(NASA's GSFC\)/); });
test('どの件の字にも壊れた値が無い', () => { for (const r of S.L) { const w = S.words(r), c = S.chigai(r) || []; assert.doesNotMatch([...w.kiroku, ...w.ans, w.sub, w.chu, ...c].join(''), /NaN|undefined|null|-/, r.id); if (r.j.at && !r.j.nai) assert.match(w.sub, /（地方時）/, r.id); } });
test('リンクと絵の先が在る。外へ送らない・保存しない', () => { for (const [, u] of html.matchAll(/(?:href|src)="(\.[^"]+)"/g)) { const t = path.resolve(DIR, u); if (path.relative(path.join(__dirname, '..'), t).startsWith('..')) continue; assert.ok(fs.existsSync(u.endsWith('/') ? path.join(t, 'index.html') : t), u); } assert.doesNotMatch(fs.readdirSync(DIR).map(read).join('\n'), /localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/); });
