'use strict';
/* 古典に書かれた空の再現の一覧と、3 枚の行き来（anohi/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..'), A = path.join(ROOT, 'anohi'), PAGES = ['nanohana', 'mochizuki', 'meigetsuki'];
const read = (...p) => fs.readFileSync(path.join(A, ...p), 'utf8');

test('一覧は 蕪村 → 道長 → 明月記 の順。どの枚からも一覧とほかの 2 枚へ行ける', () => {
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
test('4 ページとも noindex で、anohi/ の外のページ・サイトマップからはリンクしていない', () => {
  for (const f of ['index.html', ...PAGES.map((p) => p + '/index.html')]) assert.match(read(f), /<meta name="robots" content="noindex">/, f);
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (['anohi', 'tests', 'tools', 'node_modules', '.git'].includes(e.name) ? [] : walk(path.join(d, e.name))) : /\.(html|xml|js)$/.test(e.name) ? [path.join(d, e.name)] : []));
  for (const f of walk(ROOT)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /anohi/, path.relative(ROOT, f));
});
test('印の条件: 蕪村は合う日を 1 日、道長は 2 夜の両方、明月記は 2 つの印の両方。足りない時と壊れた値では付かない', () => {
  const { seen } = require('../anohi/ichiran.js');
  for (const p of PAGES) for (const v of [null, [], {}, 'x', 3, ['<b>']]) assert.deepEqual(seen(p, v), [], p + ' ' + JSON.stringify(v));
  assert.deepEqual(seen('nanohana', ['1774-04-25', '1774-05-23']), ['4月25日', '5月23日']);
  assert.deepEqual(seen('mochizuki', ['1018-11-26']), []); assert.deepEqual(seen('meigetsuki', { d: [4, 45], m: ['song'] }), []);
  const M = require('../anohi/mochizuki/sora.js'), G = require('../anohi/meigetsuki/sora.js'), at = (i) => { const o = G.date(i), a = Math.round(G.sky(i, G.OX).guest.alt); return `旧暦${o.lunar.m}月${o.lunar.d}日 ${a < 0 ? '地平線の下' : '高さ'}${Math.abs(a)}°`; };
  assert.deepEqual(seen('mochizuki', ['1018-11-25', '1018-11-26']), M.days().filter((o) => o.k === -1 || o.k === 0).map((o) => `${o.m}月${o.d}日 ${M.pct(o)}`));
  assert.deepEqual(seen('meigetsuki', { d: [], m: ['song', 'rec'] }), [at(G.MID), at(G.SONG)]);
});
test('共有の絵が 4 枚在り（1200×630）、構造化データの場所が canonical と同じ', () => {
  for (const [f, n] of [['index.html', 'ichiran'], ...PAGES.map((p) => [p + '/index.html', p])]) {
    const s = read(f), url = /rel="canonical" href="([^"]+)"/.exec(s)[1], ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/.exec(s)[1]), img = `https://yorozu-craft.com/hoshizora-sanpo/anohi/og/${n}.jpg`;
    assert.equal(ld.url, url, f); assert.equal(ld.image, img, f); assert.ok(s.includes(`<meta property="og:image" content="${img}">`), f); assert.ok(s.includes(`<meta property="og:url" content="${url}">`), f);
    const b = fs.readFileSync(path.join(A, 'og', n + '.jpg')); let i = 2; while (b[i + 1] !== 0xC0 && b[i + 1] !== 0xC2) i += 2 + b.readUInt16BE(i + 2);
    assert.deepEqual([b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)], [1200, 630], n);
  }
});
test('一覧は端末の記録を読むだけで、書かない・送らない', () => {
  assert.doesNotMatch(read('ichiran.js'), /setItem|removeItem|fetch\(|sendBeacon|XMLHttpRequest|innerHTML/);
});
