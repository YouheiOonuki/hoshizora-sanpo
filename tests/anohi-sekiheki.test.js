'use strict';
/* 赤壁賦に書かれた月の位置（anohi/sekiheki/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/sekiheki/sora.js');
const DIR = path.join(__dirname, '..', 'anohi', 'sekiheki'), html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), RAD = Math.PI / 180;

test('旧暦 7 月 16 日 = ユリウス暦 1082-08-12（簡錦松 2022）= 今の暦の 8 月 18 日', () => {
  const o = S.date(S.FU); assert.deepEqual([o.iso, o.gm, o.gd, o.lunar], ['1082-08-12', 8, 18, { m: 7, d: 16 }]); assert.deepEqual([S.date(0).iso, S.date(S.N - 1).iso], ['1082-07-28', '1082-08-25']);
});
/* JPL Horizons（https://ssd.jpl.nasa.gov/horizons/）。黄州 114.87E 30.45N、UT 13:20（ユリウス暦の日付）、大気差なし */
test('月の方位と高さが JPL Horizons と同じ（0.12° の内）', () => {
  const h = 13 + 20 / 60 + S.PLACE.lon / 15;
  for (const [d, az, el] of [[9, 210.492, 32.323], [10, 195.961, 36.619], [11, 180.423, 39.076], [12, 164.544, 39.497], [13, 149.191, 37.922], [14, 135.052, 34.619], [15, 122.406, 29.976], [16, 111.184, 24.373], [17, 101.134, 18.128], [18, 91.949, 11.472]]) {
    const m = S.sky(d - 1, h).moon; assert.ok(Math.abs(m.air - el) < .12, `${d} 高さ ${m.air}`); assert.ok(Math.abs(m.az - az) * Math.cos(el * RAD) < .12, `${d} 方位 ${m.az}`);
  }
});
test('16 日の月の出と高さが、簡錦松の論文の値と同じ（1° の内）', () => {
  const r = S.rise(S.FU); assert.ok(Math.abs(r - 19) < .1, String(r)); assert.ok(Math.abs(S.sky(S.FU, r).moon.az - 95.4) < 1);
  for (const [h, el, az] of [[20.6, 20, 107.88], [21.45, 30, 115.98]]) { const m = S.sky(S.FU, h).moon; assert.ok(Math.abs(m.alt - el) < 1, String(m.alt)); assert.ok(Math.abs(m.az - az) < 1, String(m.az)); }
});
test('午後 9 時に月が斗と牛の間に在るのは、7 月 11・12 日だけ。16 日の夜は、どの時刻も間に無い', () => {
  assert.deepEqual(S.BETWEEN.map((i) => i + 1), [11, 12]); for (let h = S.H0; h <= S.H1; h += .5) assert.equal(S.sky(S.FU, h).between, false, String(h));
});
test('画面の字の角度と時刻が計算と同じ', () => {
  const s = S.sky(S.FU, S.AT); assert.deepEqual([s.tou, s.gyu].map(Math.round), [73, 48]); const g = S.GYU.stars[S.GYU.key], d = ((s.moon.ra - g.ra) / RAD % 360 + 360) % 360; assert.equal(Math.round(d), 48, '間の東の端（やぎ座β星の赤経）からの赤経の差 ' + d);
  assert.match(html, /斗と牛の間から<span class="nw">東へ約48°<\/span>離れている/); assert.deepEqual(S.BETWEEN.map((i) => S.FU - i), [5, 4]); assert.match(html, /4〜5日前の/);
  assert.match(html, /19時に方位95度24分から出る。<br>21時27分に高さ30度、方位115度59分/);   // 簡錦松の論文の値のまま
});
test('斗と牛の星の並び: 6 つずつ、距星は φ Sgr と β Cap、21 時に地平線の上', () => {
  for (const z of [S.TOU, S.GYU]) { assert.equal(z.stars.length, 6); assert.deepEqual([...new Set(z.ln.flat())].sort(), [0, 1, 2, 3, 4, 5]); for (const o of z.stars) assert.ok(S.sky(S.FU, S.AT).at(o).alt > 20); }
  assert.deepEqual([S.TOU.stars[S.TOU.key].mag, S.GYU.stars[S.GYU.key].mag], [3.17, 3.05]);
});
/* 字の幅は、和文 1・数字 0.65・° 0.5 とした大きめの値。ブラウザの実の幅でも同じ検査を通した */
const H = require('../anohi/sekiheki/haichi.js'), wide = (t, z) => [...t].reduce((a, c) => a + (c === '°' ? .5 : /\d/.test(c) ? .65 : 1), 0) * z;
for (const [w, h] of [[390, 388], [768, 578], [768, 354], [1280, 354]]) test(`空の字: 全部の日と時刻で、重なりも端の切れも無い（${w}×${h}）`, () => {
  const G = H.size(w, h), bad = [];
  for (let i = 0; i < S.N; i++) for (let m = S.H0 * 60; m <= S.H1 * 60; m += 10) {
    const L = H.layout(G, i, m / 60, wide), at = `7/${i + 1} ${m / 60}時`, moon = { x: L.me.x - G.r, y: L.me.y - G.r, w: G.r * 2, h: G.r * 2 };
    L.labels.forEach((a, k) => {
      if (a.x < 0 || a.y < 0 || a.x + a.w > G.right || a.y + a.h > G.hy) bad.push(at + ' 切れ ' + a.parts[0].t);
      for (const b of L.labels.slice(k + 1)) if (H.hit(a, b)) bad.push(`${at} 重なり ${a.parts[0].t} ${b.parts[0].t}`);
      if (L.up && H.hit(a, moon)) bad.push(at + ' 月に重なる ' + a.parts[0].t);
      for (const d of L.moons) if (d.i !== a.day && H.hit(a, { x: d.p.x - G.g, y: d.p.y - G.g, w: G.g * 2, h: G.g * 2 })) bad.push(`${at} ${d.i + 1}日の月に重なる ${a.parts[0].t}`);
    });
    if (L.up && !L.labels.some((l) => l.kind === 'moon')) bad.push(at + ' 月の名札が無い');
    for (const [f, k] of [[L.figs[0], 'tou'], [L.figs[1], 'gyu']]) {
      const on = f.key.alt > 0 && f.V.some((p) => p.alt > 0 && p.x > 6 && p.x < G.right - 6), l = L.labels.find((q) => q.kind === k); if (on !== !!l) bad.push(`${at} ${f.z.name}の名札 ${on} ${!!l}`);
      if (l && L.up !== (l.parts.length === 2)) bad.push(at + ' 角度の字');
    }
    assert.equal(L.lines.length, L.up ? [L.seen.tou, L.seen.gyu].filter(Boolean).length : 0, at); assert.equal(L.low, L.seen.tou && L.seen.gyu ? '' : (L.seen.tou ? '牛' : L.seen.gyu ? '斗' : '斗と牛') + 'は地平線の下', at);
  }
  assert.deepEqual(bad, []);
  for (const i of [9, 10, 11, S.FU]) { const L = H.layout(G, i, S.AT, wide); for (const k of ['tou', 'gyu', 'kata', 'aida']) assert.ok(L.labels.some((l) => l.kind === k), `${i + 1}日 ${k}`); }
});
test('URL の日付と時刻: 範囲の外と読めない字は読まない', () => {
  assert.deepEqual(S.parse('1082-08-08', '2100'), { i: 11, h: 21 }); assert.equal(S.parse(null, '0030').h, 24.5);
  for (const s of ['1082-07-27', '1082-08-26', '1082-07-32', '1083-08-08', '', null, '<b>']) assert.equal(S.parse(s, null).i, null, String(s));
  for (const t of ['1859', '0501', '1260', '2400', '', null]) assert.equal(S.parse(null, t).h, null, String(t));
});
test('画面: noindex、題、2 つの論文、本文の合う・合わないを決める字が無い', () => {
  assert.match(html, /<meta name="robots" content="noindex">/); assert.match(html, /<h1>赤壁賦に書かれた月の位置<\/h1>/); assert.match(html, /簡錦松（2022年）/); assert.match(html, /蔡根祥（2017年）/); assert.match(html, /凌廷堪・張爾岐/); assert.doesNotMatch(html, /間違|誤り|合わない|正しくない/);
});
test('外へ送らない。保存は見た日の 1 つのキーだけ', () => {
  const all = fs.readdirSync(DIR).map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
  assert.doesNotMatch(all, /sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/);
  assert.deepEqual([...new Set(all.match(/hoshizora-sanpo_[\w-]+/g))], ['hoshizora-sanpo_anohi-sekiheki']); assert.equal((all.match(/localStorage\.setItem\(/g) || []).length, 1);
});
