'use strict';
/* 古典に書かれた空の再現の一覧と、14 枚の行き来（anohi/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..'), A = path.join(ROOT, 'anohi'), PAGES = ['nanohana', 'mochizuki', 'meigetsuki', 'saigyo', 'sekiheki', 'tosa', 'honnoji', 'nihonshoki', 'araumi', 'shokunihongi', 'mizushima', 'rikkokushi', 'halley', 'azumakagami'];
const read = (...p) => fs.readFileSync(path.join(A, ...p), 'utf8');

test('一覧は 蕪村 → 道長 → 明月記 → 西行 → 赤壁賦 → 土佐日記 → 本能寺の変の前日 → 日本書紀 → 芭蕉 → 続日本紀 → 水島の戦い → 日本後紀〜三代実録 → ハレー彗星 → 吾妻鏡 の順。どの枚からも一覧とほかの 13 枚へ行ける', () => {
  assert.deepEqual([...read('index.html').matchAll(/<li><a href="\.\/(\w+)\/">/g)].map((m) => m[1]), PAGES);
  for (const p of PAGES) { const s = read(p, 'index.html'); assert.match(s, /<a href="\.\.\/">古典に書かれた空の再現<\/a>/, p); assert.deepEqual([...s.matchAll(/<a href="\.\.\/(\w+)\/"><img/g)].map((m) => m[1]), PAGES.filter((x) => x !== p), p); }
});
test('一覧に出す題は、各ページの h1 と同じ', () => {
  const h = (s) => /<h1>([^<]+)/.exec(s)[1], T = [...read('index.html').matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1]);
  assert.deepEqual(T, PAGES.map((p) => h(read(p, 'index.html'))));
});
test('相対のリンク・絵・スクリプトの先が在る', () => {
  for (const f of ['index.html', ...PAGES.map((p) => p + '/index.html')]) for (const [, u] of read(f).matchAll(/(?:href|src)="(\.[^"]+)"/g)) {
    const t = path.resolve(A, path.dirname(f), u); if (path.relative(ROOT, t).startsWith('..')) continue;   // about・プライバシーポリシーは別の repo
    assert.ok(fs.existsSync(u.endsWith('/') ? path.join(t, 'index.html') : t), f + ' → ' + u);
  }
});
test('一覧と 14 ページとも検索に出し、サイトマップに載り、計測の 1 行が月の出・月の入りのページと同じ。ほしぞらさんぽの入口から一覧へ行ける', () => {
  const map = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const beacon = (h) => h.match(/<!-- Cloudflare Web Analytics -->.*\n<\/body>/g), B = beacon(fs.readFileSync(path.join(ROOT, 'tsuki/index.html'), 'utf8')); assert.equal(B.length, 1);
  for (const p of ['', ...PAGES.map((x) => x + '/')]) { const h = read(p + 'index.html'); assert.doesNotMatch(h, /noindex/, p); assert.ok(map.includes(`<loc>https://yorozu-craft.com/hoshizora-sanpo/anohi/${p}</loc>`), p); assert.deepEqual(beacon(h), B, p); }
  assert.match(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), /<a href="\.\/anohi\/">古典に書かれた空の再現<\/a>/);
});
test('印の条件: 蕪村は合う日を 1 日、道長は 2 夜の両方、明月記は 2 つの印の両方、西行は 15・16 日の両方、赤壁賦は斗と牛の間の日を 1 日、土佐日記は山からと海からの両方、本能寺の変の前日は 6 月 1 日の食と食のない日の両方。足りない時と壊れた値では付かない', () => {
  const { seen } = require('../anohi/ichiran.js');
  for (const p of PAGES) for (const v of [null, [], {}, 'x', 3, ['<b>']]) assert.deepEqual(seen(p, v), [], p + ' ' + JSON.stringify(v));
  assert.deepEqual(seen('nanohana', ['1774-04-25', '1774-05-23']), ['4月25日', '5月23日']);
  assert.deepEqual(seen('mochizuki', ['1018-11-26']), []); assert.deepEqual(seen('meigetsuki', { d: [4, 45], m: ['song'] }), []);
  const M = require('../anohi/mochizuki/sora.js'), G = require('../anohi/meigetsuki/sora.js'), at = (i) => { const o = G.date(i), a = Math.round(G.sky(i, G.OX).guest.alt); return `旧暦${o.lunar.m}月${o.lunar.d}日 ${a < 0 ? '地平線の下' : '高さ'}${Math.abs(a)}°`; };
  assert.deepEqual(seen('mochizuki', ['1018-11-25', '1018-11-26']), M.days().filter((o) => o.k === -1 || o.k === 0).map((o) => `${o.m}月${o.d}日 ${M.pct(o)}`));
  assert.deepEqual(seen('meigetsuki', { d: [], m: ['song', 'rec'] }), [at(G.MID), at(G.SONG)]);
  const Y = require('../anohi/saigyo/sora.js'), K = require('../anohi/sekiheki/sora.js');
  assert.deepEqual(seen('saigyo', ['1190-03-22']), []); assert.deepEqual(seen('saigyo', [Y.BUDDHA, Y.DEATH].map((i) => Y.date(i).iso)), [Y.BUDDHA, Y.DEATH].map((i) => `旧暦2月${i + 1}日 ${Y.pct(Y.look(i, Y.AT))}`));
  assert.deepEqual(seen('sekiheki', K.BETWEEN.map((i) => K.date(i).iso)), K.BETWEEN.map((i) => `旧暦7月${i + 1}日`)); assert.deepEqual(seen('sekiheki', ['1082-08-12', '1082-08-08']), ['旧暦7月12日']);
  assert.deepEqual(seen('tosa', ['yama']), []); assert.deepEqual(seen('tosa', ['umi', 'yama']), ['旧暦1月20日 山から出る場所', '海から出る場所']);
  const H = require('../anohi/honnoji/sora.js'), L = H.date(H.DAY1).lunar; assert.deepEqual(seen('honnoji', ['shoku']), []); assert.deepEqual(seen('honnoji', ['shoku', 'nashi']), [`旧暦${L.m}月${L.d}日 京都で最大${H.pct(H.sky(H.PLACES.kyoto, H.DAY1, H.times(H.PLACES.kyoto).top).mag)}`, '日食のない日']);
});
test('共有の絵が 15 枚在り（1200×630）、構造化データの場所が canonical と同じ', () => {
  for (const [f, n] of [['index.html', 'ichiran'], ...PAGES.map((p) => [p + '/index.html', p])]) {
    const s = read(f), url = /rel="canonical" href="([^"]+)"/.exec(s)[1], ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/.exec(s)[1]), img = `https://yorozu-craft.com/hoshizora-sanpo/anohi/og/${n}.jpg`;
    assert.equal(ld.url, url, f); assert.equal(ld.image, img, f); assert.ok(s.includes(`<meta property="og:image" content="${img}">`), f); assert.ok(s.includes(`<meta property="og:url" content="${url}">`), f);
    const b = fs.readFileSync(path.join(A, 'og', n + '.jpg')); let i = 2; while (b[i + 1] !== 0xC0 && b[i + 1] !== 0xC2) i += 2 + b.readUInt16BE(i + 2);
    assert.deepEqual([b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)], [1200, 630], n);
  }
});
test('日食の 5 枚: 上の時刻に「地方時」、国立天文台との表に「日本標準時」が見える', () => {
  for (const p of ['honnoji', 'mizushima', 'nihonshoki', 'shokunihongi', 'rikkokushi']) {
    const s = read(p, 'index.html'), k = s.indexOf('<h2>国立天文台の値との比較'); assert.ok(k > 0 && s.slice(k, s.indexOf('</thead>', k)).includes('日本標準時'), p);
    if (!['shokunihongi', 'rikkokushi'].includes(p)) assert.ok(s.includes('<h2 id="h-time">時刻（地方時）</h2>'), p);
  }
  for (const S of [require('../anohi/shokunihongi/sora.js'), require('../anohi/rikkokushi/sora.js')]) for (const r of S.L) if (r.j.kind !== 'nashi') assert.match(S.words(r).sub, /（地方時）/, r.iso);
});
test('一覧は端末の記録を読むだけで、書かない・送らない', () => {
  assert.doesNotMatch(read('ichiran.js'), /setItem|removeItem|fetch\(|sendBeacon|XMLHttpRequest|innerHTML/);
});
