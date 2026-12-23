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
test('一覧は端末の記録を読むだけで、書かない・送らない', () => {
  assert.doesNotMatch(read('ichiran.js'), /setItem|removeItem|fetch\(|sendBeacon|XMLHttpRequest|innerHTML/);
});
