'use strict';
/* 星図の星の名前の置き場と、流星群カレンダーの節へのリンク。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('星座図鑑の星図: 星の名前どうしが重ならず、図の右と左にはみ出さない', () => {
  let n = 0;
  for (const f of fs.readdirSync(path.join(ROOT, 'zukan')).filter(f => /^[a-z]{3}\.html$/.test(f))) {
    const svg = read('zukan/' + f).match(/<figure class="chart">([\s\S]*?)<\/svg>/)[1], w = +svg.match(/viewBox="0 0 (\d+)/)[1];
    const boxes = [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"( text-anchor="end")?>([^<]*)</g)].map(m => { const tw = m[4].length * 19; return { t: m[4], l: +m[1] - (m[3] ? tw : 0), r: +m[1] + (m[3] ? 0 : tw), y: +m[2] }; });
    boxes.forEach((b, i) => {
      n++;
      assert.ok(b.l >= 0 && b.r <= w, `${f} の ${b.t} が図の外に出る`);
      for (const o of boxes.slice(0, i)) assert.ok(b.r <= o.l || o.r <= b.l || Math.abs(b.y - o.y) >= 19, `${f} の ${b.t} と ${o.t} が重なる`);
    });
  }
  assert.ok(n > 30, `星の名前が ${n} 個しかない`);
});

test('流星群カレンダーの名前のリンクは、在るページか、同じページに在る節へ行く', () => {
  for (const f of ['calendar/meteor-showers.html', 'calendar/index.html', 'en/calendar/meteor-showers.html']) {
    const links = [...read(f).matchAll(/class="mcard-h"><a href="\.\/([^"#]*)(?:#([^"]+))?"/g)];
    if (f !== 'calendar/index.html') assert.ok(links.length > 5, f);
    for (const [, page, id] of links) {
      const to = path.posix.join(path.posix.dirname(f), page || 'index.html');
      assert.ok(fs.existsSync(path.join(ROOT, to)), `${f} → ${to}`);
      if (id) assert.ok(read(to).includes(`id="${id}"`), `${f} → ${to} に #${id} が無い`);
    }
  }
});
