'use strict';
/* 土佐日記に書かれた月の出入りと地形（anohi/tosa/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/tosa/sora.js'), H = require('../anohi/tosa/haichi.js');
const DIR = path.join(__dirname, '..', 'anohi', 'tosa'), html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), RAD = Math.PI / 180, ALL = [8, 20].flatMap((d) => S.PTS[d].map((p, i) => [d, p, i]));
const CREDIT = '地理院タイル</a>（標高タイル（基盤地図情報数値標高モデル））を加工して作成';

/* JPL Horizons（https://ssd.jpl.nasa.gov/horizons/）、大気差なし。1 月 20 日 22:10 の室津港、1 月 8 日の翌 01:04 の前浜（地方時） */
test('月の高さと方位が JPL Horizons と同じ（0.1° の内）', () => {
  for (const [d, min, id, el, az] of [[20, 1330, 'murotsu', 5.41, 106.77], [8, 1504, 'maehama', 1.34, 289.84]]) { const m = S.sky(d, min, S.PTS[d][S.find(d, id)]).moon; assert.ok(Math.abs(m.air - el) < .1, `${id} 高さ ${m.air}`); assert.ok(Math.abs(m.az - az) < .1, `${id} 方位 ${m.az}`); }
});
test('旧暦と西暦: 1 月 8 日 = ユリウス暦 2 月 13 日、20 日 = 2 月 25 日。今の暦は +5 日', () => {
  const jul = (y, m, d) => { const a = Math.floor((14 - m) / 12), Y = y + 4800 - a, M = m + 12 * a - 3; return d + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4) - 32083; };   // ユリウス暦 → ユリウス通日
  for (const [k, m, d] of [[8, 2, 13], [20, 2, 25]]) { assert.equal(S.DAYS[k].ms0 / 86400000 + 2440588, jul(935, m, d)); const g = new Date(S.DAYS[k].ms0); assert.ok(S.DAYS[k].west.includes(`935年${m}月${d}日（今の暦で${g.getUTCMonth() + 1}月${g.getUTCDate()}日）`)); }
});
/* 大気で曲がる光を、半径 R/(1−k) の球の上のまっすぐな光に置きかえ、地球の中心を含む三角形の余弦定理から高さの角を出す（作る側は放物線の近似） */
test('稜線の高さが、距離と標高から別の式で出した値と同じ（表は 0.25° の内、絵の線は 0.35° の内）', () => {
  const R = 6371000 / .87, far = (e, h, D) => { const a = R + e, b = R + h, g = D / R, L = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(g)); return Math.acos((a * a + L * L - b * b) / (2 * a * L)) / RAD - 90; };
  for (const [d, p] of ALL) { if (p.deg == null) continue; const v = far(p.eye, p.m, p.km * 1000), near = p.km < 1 ? .5 * .1 / p.km * p.deg + .15 : .25; assert.ok(Math.abs(v - p.deg) < near, `${d} ${p.id} ${v} ${p.deg}`); assert.ok(Math.abs(S.ridge(p, p.az) - p.deg) < .35, `${d} ${p.id} 絵 ${S.ridge(p, p.az)} 表 ${p.deg}`); }
});
test('月が稜線にかかる方位が、点の表と同じ（1° の内）。8 日は 24 点とも山、20 日は西岸の 15 点が山、東岸の 14 点が海', () => {
  const n = { 8: [0, 0], 20: [0, 0] };
  for (const [d, p, i] of ALL) { const c = S.cross(d, i); assert.ok(c, p.id); assert.ok(Math.abs(c.moon.az - p.az) <= 1, `${p.id} ${c.moon.az} ${p.az}`); assert.equal(c.sea, S.ridge(p, c.moon.az) <= p.dip, p.id); n[d][+c.sea]++; if (d === 20) assert.equal(c.sea, p.lo > 134.178, p.id); }
  assert.deepEqual(n, { 8: [24, 0], 20: [15, 14] });
});
test('絵の月の中心が、絵の稜線（海は水平線）の上に在る（月の直径の 2% の内）', () => {
  for (const [d, p, i] of ALL) {
    const m = S.cross(d, i).moon, n = Math.floor((m.az - p.k[0]) * 4), f = (m.az - p.k[0]) * 4 - n, y = Math.max(p.dip, ...p.bands.filter((b) => b[n] != null && b[n + 1] != null).map((b) => b[n] + (b[n + 1] - b[n]) * f));
    assert.ok(Math.abs(m.alt - y) < .02 * m.size, `${d} ${p.id} ${(m.alt - y) / m.size}`);
  }
});
test('選べる点: 8 日は浜と大湊の説、20 日は岬と室津・津呂・白浜。開いた時は 20 日の室津港。岬の先端に点が無い', () => {
  const id = (d) => S.PTS[d].map((p) => p.id); assert.deepEqual(id(8).filter((s) => !/^h\d+$/.test(s)).sort(), ['ike', 'maehama', 'tochi']); assert.deepEqual(id(20).filter((s) => !/^[we]\d+$/.test(s)).sort(), ['murotsu', 'shirahama', 'tsuro']);
  assert.ok(S.PTS[20].every((p) => p.la > 33.249)); const o = S.parse(new URLSearchParams('')); assert.deepEqual([o.d, S.PTS[o.d][o.i].id], [20, 'murotsu']);
  for (const [q, d, s] of [['d=8', 8, 'maehama'], ['d=8&p=tochi', 8, 'tochi'], ['d=20&p=tochi', 20, 'murotsu'], ['d=9&p=<b>', 20, 'murotsu'], ['d=20&p=e3', 20, 'e3']]) { const r = S.parse(new URLSearchParams(q)); assert.deepEqual([r.d, S.PTS[r.d][r.i].id], [d, s], q); }
  assert.equal(new Set(ALL.map(([d, p]) => d + p.name)).size, ALL.length, '同じ呼び名の点が在る'); for (const [d, p, i] of ALL) { const q = S.onMap(d, p.la, p.lo), m = S.MAP[d]; assert.ok(q.x > 0 && q.x < m.w && q.y > 0 && q.y < m.h, p.id); assert.equal(S.nearest(d, q.x, q.y), i, p.id); }
});
test('答えの字: 点ごとに海か山か。山から出る時刻は出さない。低い山は月の大きさと比べる', () => {
  for (const [d, p, i] of ALL) { const w = S.words(d, i); assert.equal(w.ans, `この場所の計算では、月は${p.deg == null ? '海' : '山'}${d === 8 ? 'に入る' : 'から出る'}`); assert.doesNotMatch(Object.values(w).join(), /\d時|\d分/); assert.equal(/水平線との差は月/.test(w.more), p.deg != null && p.deg < 1, p.id); }
});
const wide = (t, z) => [...t].reduce((a, c) => a + (c === '°' ? .5 : /[\d.]/.test(c) ? .65 : 1), 0) * z;
for (const [w, h] of [[320, 290], [390, 290], [768, 290], [649, 400], [540, 400], [1200, 500]]) test(`絵の字: 全部の点で、重なり・端の切れが無く、計算していない方位を描かない（${w}×${h}）`, () => {
  const G = H.size(w, h), bad = [];
  for (const [d, p, i] of ALL) {
    const V = H.view(G, d, i), L = H.labels(G, V, d, wide), at = `${d} ${p.id} `, cx = V.X(V.c.moon.az), cy = V.Y(V.c.moon.alt), moon = { x: cx - V.r, y: cy - V.r, w: V.r * 2, h: V.r * 2 };
    if (V.a0 < p.k[0] - .01 || V.a1 > p.k[1] + .01) bad.push(at + `方位 ${V.a0.toFixed(1)}〜${V.a1.toFixed(1)} 描けるのは ${p.k}`);
    if (cx < V.x0 + V.r || cx > V.x1 - V.r || cy < V.r) bad.push(at + '月が切れる');
    L.forEach((a, k) => { if (a.x < V.x0 || a.x + a.w > V.x1 || a.y < 0 || a.y + a.h > h) bad.push(at + '切れ ' + a.t); if (H.hit(a, moon)) bad.push(at + '月に重なる ' + a.t); for (const b of L.slice(k + 1)) if (H.hit(a, b)) bad.push(`${at}重なり ${a.t} ${b.t}`); });
    if (!L.some((l) => l.kind === 'az')) bad.push(at + '方位の字が無い');
    const Z = H.zoom(G, V, L); if (V.r * 2 < 10 ? !Z : Z) bad.push(at + '拡大図の有無'); if (!Z) continue;
    const b = { x: Z.x - Z.R, y: Z.y - Z.R, w: Z.R * 2, h: Z.R * 2 }; if (b.x < V.x0 || b.x + b.w > V.x1 || b.y < 0 || b.y + b.h > h) bad.push(at + '拡大図が切れる'); if (H.hit(b, moon)) bad.push(at + '拡大図が月に重なる'); for (const a of L) if (H.hit(a, b)) bad.push(at + '拡大図が字に重なる ' + a.t); if (V.r * 2 * Z.k < 24) bad.push(at + '拡大図の月が小さい');
  }
  assert.deepEqual(bad, []);
});
test('ほかの日の月の表の値が計算と同じ', () => {
  const at = (days, h, p) => { const s = S.DAYS[8].ms0; S.DAYS[8].ms0 = Date.UTC(935, 1, 11 + days); const r = S.sky(8, h * 60, p); S.DAYS[8].ms0 = s; return r; }, MU = { la: 33.2868, lo: 134.146 };
  let m = at(10, 3, { la: 33.4243, lo: 134.0137 }).moon; assert.ok(m.alt < 0, '11 日');
  m = at(12, 20, MU).moon; assert.equal(Math.round(m.alt), 55); assert.equal(Math.round(m.illum * 100), 93);
  m = at(16, 5, MU).moon; assert.equal(Math.round(m.alt), 20); assert.ok(m.az > 250 && m.az < 280 && m.illum > .99);
  const AWA = { la: 34.23, lo: 134.65 }, UP = { la: 35, lo: 135.72 }; for (let h = 0; h < 5.6; h += .2) assert.ok(at(29, h, AWA).moon.alt < 0); assert.ok(at(29, 5.75, AWA).moon.alt > 0);
  assert.ok(at(45, 18.35, UP).sun.alt < 0 && at(45, 18.2, UP).sun.alt > 0 && at(45, 18.55, UP).moon.alt < 0 && at(45, 18.7, UP).moon.alt > 0);
});
test('前浜の月を先に隠すのは、約 80km 先の山でなく 5km 先の山。奈半利に近い浜は約 80km 先の山', () => {
  const p = S.PTS[8][S.find(8, 'maehama')], n = Math.round((p.az - p.k[0]) * 4); assert.deepEqual([Math.round(p.km), p.m], [5, 162]); assert.ok(p.bands[1][n] > p.bands[2][n], `${p.bands[1][n]} ${p.bands[2][n]}`);
  const L = S.PTS[8].filter((q) => q.km > 70); assert.ok(L.length >= 3 && L.every((q) => q.lo > 133.94 && q.km > 75 && q.km < 90)); assert.match(html, /前浜の月は約80km先の山より先に、5km先の標高162mの山に隠れる/);
});
test('説: 久保田は 20 日の欄だけ。引用の印とページ。日記の誤り・発見と読める字が無い', () => {
  const t = html.slice(html.indexOf('id="setsu"'), html.indexOf('class="notes"')), [d20, d8] = t.split('<div data-only="8">'); assert.match(d20, /久保田博/); assert.doesNotMatch(d8, /久保田/);
  for (const [s, r] of [[d20, /竹村義一<\/th><td>室津<\/td>[\s\S]*?43〜46ページ/], [d20, /萩谷朴<\/th><td>津呂<\/td>[\s\S]*?虚構（フィクション）[\s\S]*?28・43ページ（引用）/], [d20, /久保田博<\/th><td>岬の東の白浜<\/td>[\s\S]*?30・42ページ（引用）/], [d8, /萩谷朴[\s\S]*?見えなかったと思われる[\s\S]*?45ページ（引用）/], [d8, /竹村義一[\s\S]*?約80km先の、伊予との国境の山[\s\S]*?感じたとする[\s\S]*?45〜46ページ/]]) assert.match(s, r);
  assert.match(html, /竹村1974の引用による/); assert.match(html, /今の地形で計算。935年の海岸線/); assert.doesNotMatch(html, /間違|誤り|発見|初めて|正しくない|嘘/); assert.match(html, /<meta name="robots" content="noindex">/);
});
test('出典の字が、月の絵と地図のすぐ下と、シェアの画像に在る', () => {
  const f = [...html.matchAll(/<figure[\s\S]*?<\/figure>/g)].map((m) => m[0]); assert.equal(f.length, 2); for (const s of f) assert.ok(s.includes(CREDIT)); assert.match(html, /href="https:\/\/maps\.gsi\.go\.jp\/development\/ichiran\.html">地理院タイル/);
  assert.match(fs.readFileSync(path.join(DIR, 'app.js'), 'utf8'), /say\(x, CREDIT/);
});
test('外へ送らない。保存は 1 つのキーだけ', () => {
  const all = fs.readdirSync(DIR).map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n'); assert.doesNotMatch(all, /sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|cyberjapandata/);
  assert.deepEqual([...new Set(all.match(/hoshizora-sanpo_[\w-]+/g))], ['hoshizora-sanpo_anohi-tosa']); assert.equal((all.match(/localStorage\.setItem\(/g) || []).length, 1);
});
