'use strict';
/* 月の光っている側の向き（anohi/muki.js）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { muki } = require('../anohi/muki.js'), A = require('../astro.js');
const DIR = path.join(__dirname, '..', 'anohi'), RAD = Math.PI / 180, turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;

/* 別の求め方: 月から太陽へ、球の上を少しだけ進んだ点を作り、月から見た左右と上下のずれを測る。返すのは画面の向き（右 0、下が正） */
function step(m, s) {
  const v = (o) => [Math.cos(o.alt * RAD) * Math.sin(o.az * RAD), Math.cos(o.alt * RAD) * Math.cos(o.az * RAD), Math.sin(o.alt * RAD)], a = v(m), b = v(s), e = 1e-5, p = a.map((x, i) => x + e * (b[i] - x)), L = Math.hypot(...p);
  return Math.atan2(-(Math.asin(p[2] / L) / RAD - m.alt), turn(Math.atan2(p[0], p[1]) / RAD - m.az) * Math.cos(m.alt * RAD)) / RAD;
}
const same = (o, t) => assert.ok(Math.abs(turn(muki(o.moon, o.sun) - step(o.moon, o.sun))) < .1, `${t} ${muki(o.moon, o.sun)} ${step(o.moon, o.sun)}`);
const T = require('../anohi/tosa/sora.js'), K = require('../anohi/sekiheki/sora.js'), M = require('../anohi/meigetsuki/sora.js'), N = require('../anohi/nanohana/sora.js'), D = require('../anohi/mochizuki/sora.js'), G = require('../anohi/saigyo/sora.js');

test('向き: 高さも方位も近い時は平らな図と同じ。太陽が右・左・真下に在る時', () => {
  assert.ok(Math.abs(muki({ alt: 0, az: 100 }, { alt: 0, az: 130 })) < 1e-9); assert.ok(Math.abs(Math.abs(muki({ alt: 0, az: 100 }, { alt: 0, az: 70 })) - 180) < 1e-9); assert.ok(Math.abs(muki({ alt: 30, az: 100 }, { alt: -20, az: 100 }) - 90) < 1e-9);
});
test('土佐日記: 20 日の室津港 −105°、白浜 −104°、8 日の前浜 −66°（右 0°、上 90°）', () => {
  for (const [d, id, v] of [[20, 'murotsu', -105], [20, 'shirahama', -104], [8, 'maehama', -66]]) assert.equal(Math.round(-muki(T.cross(d, T.find(d, id)).moon, T.cross(d, T.find(d, id)).sun)), v, id);
  for (const d of [8, 20]) T.PTS[d].forEach((p, i) => same(T.cross(d, i), p.id));
});
test('赤壁賦・明月記・菜の花: 全部の日で、球の上を進んだ向きと同じ', () => {
  for (let i = 0; i < K.N; i++) same(K.sky(i, K.AT), '赤壁賦 ' + i); for (let i = 0; i < M.N; i++) same(M.sky(i, 3), '明月記 ' + i); for (const o of N.days()) same(o, '菜の花 ' + o.iso);
  const v = (o) => Math.round(-muki(o.moon, o.sun)); assert.deepEqual([v(K.sky(K.FU, K.AT)), v(M.sky(M.SONG, 3)), v(N.days().find((o) => o.iso === '1774-04-25'))], [-163, -138, 84]);
});
test('道長・西行: ページが自分で出す向きが、月と太陽の高さと方位から出した向きと同じ（1° の内）', () => {
  const at = (ms, dt, la, lo) => { const m = A.moon(ms + dt), s = A.sun(ms + dt), f = (o, par) => { const [a, z] = A.altAz(Math.sin(o.dec), Math.cos(o.dec), o.ra, A.lstRad(ms, lo), Math.sin(la * RAD), Math.cos(la * RAD)); return { alt: (a - par * Math.cos(a)) / RAD, az: z / RAD }; }; return muki(f(m, m.parallax), f(s, 0)); };
  let n = 0; const near = (u, v, t) => { n++; assert.ok(Math.abs(turn(u - v)) < 1, `${t} ${u} ${v}`); };   // 満月のすぐ前後（99.9% 以上）は、向きが少しの差で大きく回るので外す
  for (const o of D.days()) if (o.illum < .999) near(at(Date.UTC(o.y, o.m - 1, o.d + 6, 19 - 9), 1480000, 35.02, 135.76), o.sunward, '道長 ' + o.iso);
  for (let i = 0; i < G.N; i++) { const o = G.look(i, 21); if (o.illum < .999) near(at(Date.UTC(1190, 2, 15 + i) + (21 - 135.66 / 15) * 3600000, 947000, 34.46, 135.66), o.sunward, '西行 ' + o.i); }
  assert.ok(n > 140, String(n));
});
test('平らな図の上の差で向きを出していない', () => {
  for (const n of ['nanohana', 'meigetsuki', 'sekiheki', 'tosa']) { const js = fs.readFileSync(path.join(DIR, n, 'app.js'), 'utf8'), h = fs.readFileSync(path.join(DIR, n, 'index.html'), 'utf8'); assert.doesNotMatch(js, /rotate\(Math\.atan2/, n); assert.match(js, /muki\((o|n|q)\.moon, \1\.sun\)/, n); assert.ok(h.indexOf('../muki.js') > 0 && h.indexOf('../muki.js') < h.indexOf('./app.js'), n); }
});
