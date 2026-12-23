'use strict';
/* 明月記の客星の空（anohi/meigetsuki/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/meigetsuki/sora.js');
const days = Array.from({ length: S.N }, (_, i) => S.date(i)), idx = (iso) => days.findIndex((o) => o.iso === iso);

test('記録の「四月中旬」（旧暦 4/11〜20）は、丑の時の間ずっと客星が地平線の下', () => {
  for (let i = S.RECORD[0]; i <= S.RECORD[1]; i++) { assert.equal(days[i].lunar.m, 4); for (let h = 1; h <= 3; h += .25) assert.ok(S.sky(i, h).guest.alt < -18, days[i].iso + ' ' + h); }
  assert.deepEqual([days[0].lunar.d, days[9].lunar.d], [11, 20]);
});
test('丑の時に見える最初の日は 1054-06-26（旧暦 5/18）で、その後は毎日見える', () => {
  assert.equal(days[S.FIRST].iso, '1054-06-26'); assert.deepEqual(days[S.FIRST].lunar, { m: 5, d: 18 });
  for (let i = 0; i < S.N; i++) assert.equal(S.atOx(i), i >= S.FIRST, days[i].iso);
});
test('3 時に地平線から出る最初の日は旧暦 5/17〜18（大気差を入れた高さ 0.1° と 0.6°）。山が無い場合', () => {
  assert.deepEqual([days[S.RISE].lunar, days[S.FIRST].lunar], [{ m: 5, d: 17 }, { m: 5, d: 18 }]);
  const a = (i) => +S.sky(i, 3).guest.alt.toFixed(1); assert.deepEqual([S.RISE - 1, S.RISE, S.FIRST, S.FIRST + 1].map(a), [-1.4, .1, .6, 1.2]);
});
test('開いた時の日は『宋史』の五月己丑 = ユリウス暦 1054-07-04 = 旧暦 5/26。3 時に東の高さ 6° で見える', () => {
  const o = days[S.SONG], jd = Date.UTC(1054, o.m - 1, o.d + 6) / 86400000 + 2440588;      // 正午のユリウス日。干支は (JD + 49) を 60 で割った余り（甲子 = 0、己丑 = 25）
  assert.deepEqual([o.iso, o.lunar, (jd + 49) % 60], ['1054-07-04', { m: 5, d: 26 }, 25]);
  assert.equal(S.sky(S.SONG, 3).guest.seen, true); assert.equal(S.guestText(S.sky(S.SONG, 3)), '超新星は東、高さ6°');
});
test('2 つの記録の日: 太陽との離れと、日の出の時の高さ', () => {
  const r = (i) => [Math.round(S.sky(i, 3).gap), Math.round(S.dawn(i).alt)];
  assert.deepEqual([r(S.RECORD[0]), r(4), r(S.RECORD[1]), r(S.SONG)], [[8, -7], [4, -4], [2, -1], [36, 28]]);
  for (let i = S.RECORD[0]; i <= S.RECORD[1]; i++) assert.ok(S.sky(i, 3).gap < 8 && S.dawn(i).alt < 0, days[i].iso);
});
test('夜が明けると見えなくなる。見え始めは日ごとに早くなる', () => {
  const a = S.span(idx('1054-06-26')), b = S.span(idx('1054-07-04')); assert.ok(a[0] > 2.9 && a[0] <= 3 && a[1] > 4.5 && a[1] < 4.9); assert.ok(b[0] < a[0]);
  assert.equal(S.span(0), null); assert.equal(S.sky(idx('1054-08-05'), 5.3).guest.seen, false);
});
test('旧暦の日付が国立天文台の暦日データベースと同じ', () => {
  for (const [iso, m, d] of [['1054-05-20', 4, 11], ['1054-05-29', 4, 20], ['1054-06-09', 5, 1], ['1054-06-26', 5, 18], ['1054-07-04', 5, 26], ['1054-07-08', 6, 1]]) assert.deepEqual(days[idx(iso)].lunar, { m, d }, iso);
});
/* JPL Horizons（https://ssd.jpl.nasa.gov/horizons/）。京都、UT 17:57、大気差なし。日付は UT の日 + 1 が京都の朝 */
test('太陽・月・惑星の位置と明るさが JPL Horizons と同じ（0.12° と 0.15 等の内）', () => {
  const h = 17 + 57 / 60 + S.PLACE.lon / 15 - 24;
  for (const [ut, n, az, alt, mag] of [['05-30', 'sun', 44.154490, -17.772941], ['07-04', 'sun', 42.955154, -18.883951], ['06-24', 'moon', 201.626658, 25.798472], ['07-04', 'moon', 72.973337, 12.998986],
    ['06-24', 'mercury', 60.093994, -5.997876, 0.302], ['06-19', 'venus', 0.717553, -36.874005, -4.087], ['07-19', 'mars', 47.608394, -15.551583], ['06-19', 'jupiter', 12.673919, -34.042056], ['06-04', 'saturn', 111.254145, 24.514023], ['07-04', 'saturn', 136.815, 44.220352]]) {
    const s = S.sky(idx('1054-' + ut) + 1, h), o = s.planets[n] || s[n];
    assert.ok(Math.abs(o.alt - alt) < .12, `${n} ${ut} 高さ ${o.alt}`); assert.ok(Math.abs(o.az - az) * Math.cos(alt * Math.PI / 180) < .12, `${n} ${ut} 方位 ${o.az}`);
    if (mag != null) assert.ok(Math.abs(o.mag - mag) < .15, `${n} ${ut} ${o.mag}`);
  }
});
test('URL の日付と時刻: 範囲の外と読めない字は読まない', () => {
  assert.deepEqual(S.parse('1054-06-26', '0300'), { i: S.FIRST, h: 3 });
  for (const s of ['1054-02-31', '1054-08-06', '1055-06-26', '', null, '<b>']) assert.equal(S.parse(s, null).i, null, String(s));
  for (const t of ['0030', '0501', '0560', '1300', '', null]) assert.equal(S.parse(null, t).h, null, String(t));
});
test('外へ送らない。保存は調べた日の 1 つのキーだけ', () => {
  const dir = path.join(__dirname, '..', 'anohi', 'meigetsuki'), all = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  assert.doesNotMatch(all, /sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/);
  assert.deepEqual([...new Set(all.match(/hoshizora-sanpo_[\w-]+/g))], ['hoshizora-sanpo_anohi-meigetsuki']); assert.equal((all.match(/localStorage\.setItem\(/g) || []).length, 1);
});
