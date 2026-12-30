'use strict';
/* 837 年と 684 年のハレー彗星の空（anohi/halley/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const O = require('../old-sky.js'), S = require('../anohi/halley/sora.js'), H = require('./fixtures/halley-horizons.json'), DIR = path.join(__dirname, '..', 'anohi', 'halley');
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), app = fs.readFileSync(path.join(DIR, 'app.js'), 'utf8'), words = html.replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, '');
const at = (id) => { const k = S.KIJI.find((r) => r.id === id); return S.sky(S.NEN[k.nen], k.i, k.t); }, near = (v, w, d, m) => assert.ok(Math.abs(v - w) <= d, `${m}: ${v} / ${w}`);

test('彗星の方位と高さは、10 日ぶんの 1 時間ごとの JPL Horizons の値と 0.1° 以内で合う', () => {
  for (const [id, mon] of [['837', { Apr: '04' }], ['684', { Sep: '09' }]]) {
    const N = S.NEN[id]; let n = 0;
    for (const [s, az, alt] of H[id]) {
      const [, y, m, d, h] = /(\d+)-(\w+)-(\d+) (\d+)/.exec(s), t = (O.read(`${y}-${mon[m]}-${d}T${h}:00Z`, 0) - S.ut(N, 0, 0)) / 60000; if (t < 0 || t >= N.n * 1440) continue;
      n++; assert.ok(S.angle(S.sky(N, Math.floor(t / 1440), t % 1440).comet, { alt, az }) < .1, `${id} ${s}`);
    }
    assert.equal(n, 240);
  }
});
test('記事の 4 つの夜: 東南、東へ向く尾、20° の所の半月、西北', () => {
  const a = at('tounan'); near(a.comet.az, 148, 1, '方位'); near(a.comet.alt, 38, .6, '高さ'); assert.equal(S.houi(a.comet.az), '南東'); assert.ok(a.dark);
  const b = at('koubou'); near(b.comet.alt, 44, .5, '高さ'); near(b.comet.az, 187, 1, '真南の近く'); near(S.hem(b), 90, 5, '尾の向きの線の裾は真東の近く');
  const c = at('gekkou'); near(c.gap, 20, .5, '月との離れ'); near(c.moon.illum, .56, .01, '月の光'); assert.ok(c.moon.alt > 60);
  const d = at('seihoku'); assert.equal(S.houi(d.comet.az), '北西'); near(d.comet.alt, 11.5, .3, '高さ'); assert.ok(d.moon.alt < 0 && d.dark);
});
test('尾の向きは、太陽とちょうど反対（太陽・彗星・尾の点が 1 本の大円）', () => {
  for (const k of S.KIJI) { const o = at(k.id); for (const q of [5, 20, 40]) { const v = o.tail(q); near(S.angle(v, o.comet), q, 1e-6, k.id); near(S.angle(v, o.sun), Math.min(S.angle(o.comet, o.sun) + q, 360 - S.angle(o.comet, o.sun) - q), 1e-6, k.id); } }
});
test('837 年は、明け方の南東 → 夜半の南の地平線の近く → 宵の南東 と移る。最も近いのは 10 日の夜、約 500 万 km', () => {
  const N = S.NEN[837], v = (d, t) => S.sky(N, d - N.d0, t).comet;
  assert.equal(S.houi(v(9, 240).az), '南東'); assert.ok(v(9, 240).alt > 15 && v(9, 1140).alt < 0); assert.ok(v(11, 30).alt > 0 && v(11, 30).alt < 12); assert.equal(S.houi(v(11, 30).az), '南'); assert.equal(S.houi(v(11, 1140).az), '南東'); assert.ok(v(12, 240).alt < 0);
  let m = null; for (let i = 0; i < N.n; i++) for (let t = 0; t < 1440; t += 30) { const o = S.sky(N, i, t); if (!m || o.comet.km < m.comet.km) m = o; } assert.equal(S.date(N, m.i).d, 10); assert.ok(m.t > 1080); near(m.comet.km / 1e4, 500, 5, '距離'); near(m.comet.km / 384400, 13, .3, '月までの何倍');
  const p = S.comet(N, S.ut(N, 2, 1140)), q = S.comet(N, S.ut(N, 3, 1140)); near(Math.acos(Math.sin(p.dec) * Math.sin(q.dec) + Math.cos(p.dec) * Math.cos(q.dec) * Math.cos(p.ra - q.ra)) / S.RAD, 52, .5, '1 日の動き');
});
test('日付: 旧暦と西暦、URL の読み取り', () => {
  const f = (k) => { const r = S.KIJI.find((x) => x.id === k), d = S.date(S.NEN[r.nen], r.i); return [d.old, d.iso]; };
  assert.deepEqual(f('tounan'), ['承和4年3月4日', '0837-04-12']); assert.deepEqual(f('gekkou'), ['承和4年3月9日', '0837-04-17']); assert.deepEqual(f('seihoku'), ['天武13年7月23日', '0684-09-07']);
  // 干支（ユリウス通日 + 49 を 60 で割った余り、甲子 = 0）: 丁卯 3、壬申 8
  for (const [k, e] of [['tounan', 3], ['gekkou', 8], ['seihoku', 8]]) assert.equal((O.read(f(k)[1] + 'T00:00Z', 0) / 86400000 + 2440588 + 49) % 60, e, k);
  assert.deepEqual(S.parse('0684-09-07', '1930'), { nen: '684', i: 3, t: 1170 }); assert.deepEqual(S.parse('837-04-17', null), { nen: '837', i: 9, t: 1140 }); for (const d of ['0837-04-18', '0837-04-07', '0760-05-20', '', null]) assert.equal(S.parse(d, '1900'), null);
});
test('画面: 記事の字の札が 4 つ、本文と計算の値、日本書紀の日食の頁と行き来できる', () => {
  for (const k of S.KIJI) { const m = new RegExp(`data-k="${k.id}"><b>([^<]+)</b><span>(.*?)</span>`).exec(html); assert.equal(m[1], k.ji); assert.equal(m[2].replace(/<[^>]+>/g, ''), S.date(S.NEN[k.nen], k.i).old.replace(/^.*年/, '') + ' ' + S.clock(k.t)); }
  const a = at('tounan').comet, b = at('koubou').comet, c = at('gekkou'), d = at('seihoku').comet, r = Math.round;
  for (const s of [`南東（方位${r(a.az)}°）、高さ${r(a.air)}°`, `高さ${r(b.air)}°`, `彗星から${r(c.gap)}°の所に半月（明るい部分${r(c.moon.illum * 100)}%）`, `北西（方位${r(d.az)}°）、高さ${r(d.air)}°`, '尾の長さは計算できない', '記事に時刻は書かれていない', '『続日本紀』に彗星の記事はない']) assert.ok(words.includes(s), s);
  assert.match(html, /<p><a href="\.\.\/nihonshoki\/">/); assert.match(fs.readFileSync(path.join(DIR, '../nihonshoki/index.html'), 'utf8'), /684年の彗星の記事: <a href="\.\.\/halley\/">/);
});
test('書かない事: 中国の記録との一致、等級、868 年・877 年の記事。端末に保存しない・送らない', () => {
  assert.doesNotMatch(words, /中国|唐の記録|等級|[0-9]等|868|877|世界初|初めて/); assert.doesNotMatch(app, /localStorage|fetch\(|innerHTML/);
  const t = /<title>([^<｜]+)/.exec(html)[1], d = /name="description" content="([^"]+)"/.exec(html)[1]; assert.ok(t.length <= 32, t); assert.ok(d.length >= 70 && d.length <= 120, String(d.length));
});
