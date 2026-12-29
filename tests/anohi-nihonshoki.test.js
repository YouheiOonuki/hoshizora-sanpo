'use strict';
/* 日本書紀の日食の記事と、飛鳥の空（anohi/nihonshoki/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/nihonshoki/sora.js'), A = path.join(__dirname, '..', 'anohi'), DIR = path.join(A, 'nihonshoki'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const at = (s) => S.L.find((r) => r.iso === s), J = Object.fromEntries(S.L.map((r) => [r.iso, S.judge(r)]));
const local = (h, m, s) => h * 60 + m + s / 60 - 540 + S.ASUKA.lon * 4;     // 日本標準時 → 飛鳥の地方平均時の分
const near = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t}: ${a} と ${b}`), turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;

/* 谷川・相馬 2008 の表 2 の巻と年月日。西暦は国立天文台「日本の暦日データベース」（2026-12-28） */
test('記事は 11 件。巻 22 に 1、巻 23 に 2、巻 29 に 2、巻 30 に 6。西暦の日付が暦日データベースと同じ', () => {
  assert.deepEqual(S.L.map((r) => [r.maki, r.era, ...r.lunar, r.iso].join(' ')), ['22 推古 36 3 2 628-04-10', '23 舒明 8 1 1 636-02-12', '23 舒明 9 3 2 637-04-01', '29 天武 9 11 1 680-11-27', '29 天武 10 10 1 681-11-16', '30 持統 5 10 1 691-10-27', '30 持統 7 3 1 693-04-11', '30 持統 7 9 1 693-10-05', '30 持統 8 3 1 694-03-31', '30 持統 8 9 1 694-09-25', '30 持統 10 7 1 696-08-04']);
});
/* 国立天文台「日月食等データベース」の各地予報（2026-12-28。北緯 34.4736°・東経 135.8206°、日本標準時、ΔT は予測値の S2020） */
const NAO = { '628-04-10': [[8, 6, 52], [9, 15, 19], [10, 29, 31], .901, .886, 4415, 45.1, 115.1, 189], '637-04-01': [[7, 7, 16], [8, 13, 45], [9, 27, 46], .924, .911, 4333.5, 30.5, 105.7, 29], '680-11-27': [[10, 11, 30], [12, 0, 6], [13, 52, 3], .855, .783, 3950.9, 33.6, 183.3, 22], '681-11-16': [[8, 55, 35], [9, 55, 47], [11, 2, 18], .230, .125, 3942.1, 30, 150.2, 241] };
test('飛鳥で欠けた 4 件の時刻・食分・面積が、国立天文台の値と同じ（60 秒と 0.005 の内。ΔT をそろえると 10 秒と 0.002 の内）', () => {
  for (const [d, [a, b, c, mag, area, dt, alt, az, v]] of Object.entries(NAO)) for (const [q, sec, e] of [[undefined, 60, .005], [dt, 10, .002]]) {
    const j = S.judge(at(d), q), o = S.sky(at(d), j.top, q); near(j.start, local(...a), sec / 60, d + ' 始め'); near(j.top, local(...b), sec / 60, d + ' 最大'); near(j.end, local(...c), sec / 60, d + ' 終わり'); near(j.mag, mag, e, d + ' 食分'); near(j.area, area, e, d + ' 面積');
    if (q) { near(o.alt, alt, .2, d + ' 高さ'); near(o.az, az, .3, d + ' 方位'); near(turn(o.v - v), 0, 3, d + ' 月の向き'); }
  }
});
test('693-10-05 は、欠けたまま日が入る。始めと日の入りと、その時の食分が国立天文台の値と同じ（25 秒と 0.01 の内）', () => {
  const j = J['693-10-05']; assert.equal(j.setting, true); near(j.start, local(17, 16, 22), 25 / 60, '始め'); near(j.at, local(17, 32, 26), 25 / 60, '日の入り'); near(j.mag, .226, .01, '食分'); near(j.area, .126, .01, '面積'); assert.ok(j.top > j.set);
});
test('ほかの 6 件: 食の間に飛鳥が夜の 3 件、昼だが欠けない 2 件（国立天文台は 5 件とも「この地点では見えません」）、食がない 1 件', () => {
  assert.deepEqual(S.L.map((r) => J[r.iso].kind), ['mieru', 'nashi', 'mieru', 'mieru', 'mieru', 'hiru', 'yoru', 'yama', 'yoru', 'hiru', 'yoru']);
  const o = S.sky(at('636-02-12'), 720); assert.equal(o.mag, 0); assert.ok(o.sep > 5, String(o.sep));
});
test('ΔT を 3000〜5000 秒で変えても、693-10-05 のほかの 10 件の分け方は変わらない', () => {
  for (const r of S.L) if (r.iso !== '693-10-05') for (let q = 3000; q <= 5000; q += 250) assert.equal(S.judge(r, q).kind, J[r.iso].kind, r.iso + ' ' + q);
});
test('693-10-05 の山: 稜線は方位 260.5° で 3.65°。太陽が隠れるのは 17:16、欠け始めは 17:19。ΔT が約 4024 秒より大きいと、隠れる前に欠け始める', () => {
  const r = at('693-10-05'), j = J[r.iso]; near(S.ridge(260.5), 3.65, .001, '稜線'); assert.equal(S.ridge(250), null); assert.equal(S.ridge(272.1), null);
  near(j.kakure, 17 * 60 + 16 + 22 / 60, 5 / 60, '隠れる'); near(j.start, 17 * 60 + 19 + 25 / 60, 5 / 60, '欠け始め'); assert.equal(S.sky(r, 1036).hid, false); assert.equal(S.sky(r, 1037).hid, true); assert.equal(S.sky(r, 1050).mag, 0); assert.ok(S.sky(r, 1050).raw > .1);
  assert.equal(S.judge(r, 4015).kind, 'yama'); assert.equal(S.judge(r, 4035).kind, 'mieru'); assert.equal(S.judge(r, 3837.8).kind, 'yama');
});
test('欠けた 4 件・山に隠れるころの 1 件・欠けない 6 件。欠けた 4 件は、食の間の太陽の高さが 16° より上', () => {
  const n = (f) => S.L.filter((r) => f(J[r.iso])).length; assert.deepEqual([n((j) => j.kind === 'mieru'), n((j) => j.kind === 'yama'), n((j) => !['mieru', 'yama'].includes(j.kind))], [4, 1, 6]);
  for (const d of Object.keys(NAO)) for (const t of [J[d].start, J[d].top, J[d].end]) assert.ok(S.sky(at(d), t).alt > 16, d);
  const html = read('index.html').replace(/<[^>]+>/g, '');
  const c = (m, ...k) => S.L.filter((r) => m.includes(r.maki) && (!k.length || k.includes(J[r.iso].kind))).length, A3 = [22, 23, 29], B1 = [30];
  assert.equal(c([...A3, ...B1]), S.L.length); assert.equal(c(B1, 'mieru', 'nashi'), 0); assert.equal(c(A3, 'mieru', 'nashi'), c(A3));
  assert.ok(html.includes(`日食の記事が${S.L.length}件ある。計算すると、飛鳥の空で太陽が欠けたのは${n((j) => j.kind === 'mieru')}件。巻${A3.join('・')}は${c(A3)}件のうち${c(A3, 'mieru')}件が欠け、巻30（持統天皇）は${c(B1)}件のうち${c(B1, 'yama')}件が、太陽が山に隠れるころに欠け始めただけ。`));
  assert.ok(html.includes(`巻30の${c(B1)}件を、観測でなく予報の記録とする（42ページ）`)); assert.deepEqual(S.L.filter((r) => J[r.iso].kind === 'nashi').map((r) => r.y), [636]); assert.doesNotMatch(html, /11件とも|計算より早い/);
});
/* NASA の表の「食の最大」の時刻（TD）と場所 */
test('ベッセル要素: NASA の表の食の最大の場所で、太陽と月の中心が重なる', () => {
  const K = require('../anohi/shoku.js');
  for (const [d, h, m, s, lat, lon] of [['628-04-10', 1, 54, 42, 40.20407, 148.84772], ['637-04-01', 1, 19, 52, 50.91163, 158.2832], ['680-11-27', 4, 24, 53, 37.30479, 144.40295], ['681-11-16', 3, 27, 16, -9.15346, 145.28796], ['691-10-27', 4, 15, 17, -74.71202, 72.19568], ['693-04-11', 11, 36, 1, -23.91462, 31.76672], ['693-10-05', 9, 3, 11, 22.19948, 66.30841], ['696-08-04', 18, 13, 52, 12.61872, -77.44385]]) {
    const r = at(d), day = Math.floor(r.E.t0 / 86400000) * 86400000, o = K.bessel(r.E, { lat, lon }, day + ((h * 60 + m) * 60 + s - r.dt) * 1000, r.dt); assert.ok(o.gap < .003, d + ' ' + o.gap);
  }
});
test('画面: NASA の表の出典が在り、リンクの先が在る', () => {
  const html = read('index.html'); assert.match(html, /Eclipse Predictions by Fred Espenak and Jean Meeus \(NASA's GSFC\)/);
  for (const [, u] of html.matchAll(/(?:href|src)="(\.[^"]+)"/g)) { const t = path.resolve(DIR, u); if (path.relative(path.join(A, '..'), t).startsWith('..')) continue; assert.ok(fs.existsSync(u.endsWith('/') ? path.join(t, 'index.html') : t), u); }
});
test('画面の表の国立天文台の値が、照らした値と同じ。前後の日食の日付が在る', () => {
  const app = read('app.js'); for (const [d, v] of Object.entries(NAO)) assert.ok(app.includes(`'${d}': ['${v[1][0]}:${String(v[1][1]).padStart(2, '0')}', '${v[3].toFixed(3)}']`), d); assert.ok(app.includes("'693-10-05': ['17:32', '0.226']"));
});
test('記事が観測か予報かは、論文の読みを書く段落（題と、ページの番号つき）にだけ書く。外へ送らず、端末にも残さない', () => {
  const all = ['index.html', 'app.js', 'nihonshoki.css'].map(read).join('\n'), ron = /<p class="ron">[^]*?<\/p>/; assert.match(all.match(ron)[0], /論文<a href="[^"]+11-34-1\.pdf">「七世紀の日本天文学」<\/a>（谷川清隆・相馬充、2008年）は、[^]*（42ページ）[^]*（43ページ）[^]*（38ページ）/);
  assert.doesNotMatch(all.replace(ron, '').replace(/\/\*[^]*?\*\//g, ''), /観測|推算|予報|当たり|外れ|誤り|間違い/); assert.doesNotMatch(all, /localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/);
});
