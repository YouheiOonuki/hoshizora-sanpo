'use strict';
/* 芭蕉「荒海や」の句の夜の天の川（anohi/araumi/）。実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../anohi/araumi/sora.js'), RIKU = require('../anohi/araumi/riku.js'), P = S.PLACES;
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'anohi', 'araumi'), html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const near = (a, b, e, t) => assert.ok(Math.abs(S.turn(a - b)) <= e, `${t}: ${a} と ${b}`), day = (m, d) => Math.round((Date.UTC(1689, m - 1, d) - Date.UTC(1689, 0, 1)) / 86400000);

/* Q-2705 の下調べ（別の台本で出した値）の表。方位と高さは 1 度、時刻は 1 分まで */
test('帯が地平線と交わる方位・最高点・佐渡からの角が、下調べの表と同じ（3 つの説の 20〜22 時）', () => {
  for (const [id, h, n, s, top, gap] of [['izumozaki', 20, 18, 198, 64, 25], ['izumozaki', 21, 25, 205, 75, 34], ['izumozaki', 22, 34, 214, 86, 43], ['naoetsu', 20, 19, 199, 67, 4], ['naoetsu', 21, 27, 207, 78, 12], ['naoetsu', 22, 35, 215, 88, 20], ['takada', 20, 20, 200, 67, 6], ['takada', 21, 27, 207, 78, 14], ['takada', 22, 36, 216, 89, 22]]) {
    const p = P[id], o = S.sky(p, p.day, h * 60); for (const [k, v, w] of [['北', o.north, n], ['南', o.south, s], ['最高点', o.top.alt, top], ['佐渡から', o.gap, gap]]) near(v, w, 1, `${id} ${h}時 ${k}`); assert.equal(o.over, null);
  }
});
test('月の高さと方位、帯の点（銀経 0・40・80・120・150）が、下調べの表と同じ', () => {
  for (const [id, h, alt, az] of [['izumozaki', 20, 4, 263], ['izumozaki', 21, -8, 272], ['naoetsu', 20, 15, 231], ['naoetsu', 21, 6, 241], ['takada', 21, 10, 231], ['takada', 22, 0, 240]]) { const m = S.sky(P[id], P[id].day, h * 60).moon; near(m.alt, alt, 1, id + h + '月の高さ'); near(m.az, az, 1, id + h + '月の方位'); }
  for (const [id, h, L] of [['izumozaki', 21, [[21, 200], [58, 180], [71, 76], [37, 37], [8, 27]]], ['naoetsu', 20, [[24, 189], [57, 158], [62, 74], [31, 34], [4, 21]]]]) L.forEach(([alt, az], i) => { const l = [0, 40, 80, 120, 150][i], q = S.band(S.frame(P[id], P[id].day, h * 60), l); near(q.alt, alt, 1, `${id} 銀経${l}`); near(q.az, az, 1, `${id} 銀経${l}`); });
});
test('日の入り・日の出・月の入りの時刻（1 分の内）', () => {
  for (const [id, set, rise, moon] of [['izumozaki', [18, 49], [29, 19], [20, 25]], ['naoetsu', [18, 44], [29, 22], [21, 37]], ['takada', [18, 43], null, [22, 6]]]) { const e = S.events(P[id], P[id].day), t = (v, [h, m], n) => assert.ok(Math.abs(v - h * 60 - m) <= 1.01, `${id} ${n} ${v}`); t(e.set, set, '日の入り'); if (rise) t(e.rise, rise, '日の出'); t(e.moonset, moon, '月の入り'); }
});
test('佐渡の方位: 灯台 3 つの幅。標高から出した稜線は、その幅の中に在る（1 度の内）', () => {
  for (const [id, a, b] of [['izumozaki', 306.5, 350.3], ['naoetsu', 357.4, 15.4], ['takada', 356.8, 13.9]]) {
    near(P[id].sado[0], a, .2, id); near(P[id].sado[1], b, .2, id); const v = RIKU[id].sado.flatMap((n) => (Array.isArray(n) ? Array(n[0]).fill(0) : [n])); for (const k of ['sado', 'far', 'near']) assert.equal(RIKU[id][k].reduce((n, q) => n + (Array.isArray(q) ? q[0] : 1), 0), 720, id + k);
    v.forEach((h, i) => { if (h) { const z = S.turn(i / 2); assert.ok(z > P[id].sado[0] - 1 && z < P[id].sado[1] + 1, `${id} ${z}`); } });
  }
  assert.equal(Math.max(...RIKU.izumozaki.sado.filter(Number.isFinite)), 73);
});
test('季節: 出雲崎の午後 9 時に、佐渡の方位の低い所を通る（4/16 は 10〜23 度、5/1 は 10〜15 度、5/16 は 5〜8 度）', () => {
  for (const [m, d, lo, hi] of [[4, 16, 10, 23], [5, 1, 10, 15], [5, 16, 5, 8]]) { const o = S.sky(P.izumozaki, day(m, d), 1260).over; assert.ok(o.all); near(o.lo, lo, 1, `${m}/${d}`); near(o.hi, hi, 1, `${m}/${d}`); }
});
test('日付のつまみの印: 出雲崎・午後 9 時は 4 月後半〜5 月中ごろ（4/16〜5/16）。句の日には付かない', () => {
  const iso = (v) => v.map((q) => q.map((d) => S.date(d).iso.slice(5))), L = S.lowDays(P.izumozaki, 1260); assert.deepEqual(iso(L), [['04-16', '05-16']]);
  for (const p of Object.values(P)) for (const t of [1200, 1260, 1320]) assert.ok(!S.lowDays(p, t).some(([a, b]) => p.day >= a && p.day <= b), p.id + t);
});
test('日付のつまみの印: 印の日と、日を動かした時の画面の字「高さ…の所を通る」が、全部の日で合う。場所と時刻で印が替わる', () => {
  const seen = new Set();
  for (const p of Object.values(P)) for (const t of [990, 1100, 1200, 1290, 1440, 1600, 1720, 1860]) {
    const L = S.lowDays(p, t); if (t >= 1200 && t <= 1600) seen.add(p.id + JSON.stringify(L)); L.forEach(([a, b], i) => assert.ok(a <= b && (!i || a > L[i - 1][1] + 1)));
    for (let d = 0; d < S.N; d++) { const [a, b] = S.range(p, d), m = S.words(p, d, Math.max(a, Math.min(b, t))).sado.match(/では、高さ(\d+)(?:〜(\d+))?°の所を通る/), hit = !!m && +m[1] >= 5 && +(m[2] || m[1]) <= 23; assert.equal(L.some(([x, y]) => d >= x && d <= y), hit, `${p.id} ${t} ${S.date(d).iso}`); }
  }
  assert.equal(seen.size, 12, '場所 3 つと時刻 4 つで、印が全部違う');
});
test('日付のつまみの印: 天球の上の点から数え直しても同じ日（中心の線の点を 0.05 度おきに取り、佐渡の方位に入る点の高さを見る）', () => {
  for (const [id, t] of [['izumozaki', 1260], ['izumozaki', 1500], ['naoetsu', 1200], ['takada', 1320]]) {
    const p = P[id], L = S.lowDays(p, t); for (let d = 0; d < S.N; d += 3) { const F = S.frame(p, d, t); let lo = 99, hi = -99; for (let l = 0; l < 360; l += .05) { const o = S.band(F, l), z = S.turn(o.az); if (z < p.sado[0] || z > p.sado[1]) continue; lo = Math.min(lo, o.alt); hi = Math.max(hi, o.alt); }
      if (Math.min(Math.abs(lo - 4.5), Math.abs(hi - 23.5)) < .15) continue; assert.equal(L.some(([a, b]) => d >= a && d <= b), lo >= 4.5 && hi < 23.5, `${id} ${t} ${S.date(d).iso} ${lo} ${hi}`); }
  }
});
test('夜の間も、日の間も、帯はとばずに動く（4 分で 2 度、1 日で 2 度まで）', () => {
  const ang = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 180 / Math.PI; for (const p of Object.values(P)) { for (let t = 1130; t < 1750; t += 4) for (const i of [0, 1, 2]) assert.ok(ang(S.frame(p, p.day, t)[i], S.frame(p, p.day, t + 4)[i]) < 2); for (let d = 0; d < S.N - 1; d += 7) for (const i of [0, 1, 2]) assert.ok(ang(S.frame(p, d, 1260)[i], S.frame(p, d + 1, 1260)[i]) < 2); }
});
test('旧暦と西暦: 7 月 1 日 = 1689-08-15。4・7・8 日の説の日。範囲の外の日には旧暦を書かない', () => {
  assert.equal(S.date(S.L1).iso, '1689-08-15'); assert.deepEqual(Object.values(P).map((p) => [S.date(p.day).iso, S.date(p.day).lunar]), [['1689-08-18', 4], ['1689-08-21', 7], ['1689-08-22', 8]]); assert.equal(S.date(S.L1 - 1).lunar, null); assert.equal(S.date(S.L1 + 12).lunar, null);
});
test('答えの字: 開いた時・直江津の午後 8 時・5 月 1 日。どの日と時刻でも「この場所・この時刻の計算では」で始まり、断定の字が無い', () => {
  const w = (id, d, t) => S.words(P[id], d, t), o = w('izumozaki', P.izumozaki.day, 1260); assert.equal(o.ans, 'この場所・この時刻の計算では、天の川は北北東の地平線から頭の上の近くを通り、南南西へ。'); assert.match(o.sado, /^佐渡の方向（307〜350°）からは、いちばん近い所でも34°離れている。$/); assert.equal(o.moon, '地平線の下（午後8時25分に沈んだ）');
  assert.match(w('naoetsu', P.naoetsu.day, 1200).sado, /357〜15°）からは、いちばん近い所でも4°/); assert.match(w('izumozaki', day(5, 1), 1260).sado, /^佐渡の方向（307〜350°）では、高さ10〜15°の所を通る。$/);
  for (const p of Object.values(P)) for (let d = 0; d < S.N; d += 13) { const [a, b] = S.range(p, d); assert.ok(a > 960 && a < 1200 && b > 1680 && b < 1900); for (let t = a; t <= b; t += 47) { const q = S.words(p, d, t); assert.match(q.ans, /^この場所・この時刻の計算では、天の川は/); assert.doesNotMatch(Object.values(q).join(), /NaN|undefined|横たわ|null|見えた|見えない/); } }
});
test('URL: 開いた時は出雲崎・7 月 4 日・午後 9 時。壊れた値は開いた時の値、昼の時刻は日の入りへ寄せる', () => {
  const f = (q) => { const o = S.parse(new URLSearchParams(q)); return [o.p.id, S.date(o.d).iso, o.t]; }; assert.deepEqual(f(''), ['izumozaki', '1689-08-18', 1260]); assert.deepEqual(f('p=<b>&d=1689-02-31&t=2560'), ['izumozaki', '1689-08-18', 1260]); assert.deepEqual(f('p=__proto__&d=1690-01-01'), ['izumozaki', '1689-08-18', 1260]);
  assert.deepEqual(f('p=naoetsu&d=1689-08-21&t=0300'), ['naoetsu', '1689-08-21', 1620]); assert.equal(f('t=1200')[2], S.range(P.izumozaki, P.izumozaki.day)[0]); for (const p of Object.values(P)) for (const t of [1200, 1500, 1621]) assert.deepEqual(f(S.query(p, 120, t)), [p.id, S.date(120).iso, t]);
});
test('ページの字: 論文の題とページ、日記の出どころ、出典。こちらの結論の形・使わないと決めた字が無い', () => {
  assert.match(html, /小島吉雄「奥の細道ところどころ（三）」『語文』4、1951年、26〜31ページ/); assert.match(html, /小島吉雄「奥の細道ところどころ（四）」『語文』6、1952年、42〜48ページ[\s\S]*?見つけた出典はこの1つだけ/); assert.match(html, /『曾良旅日記』（「奥の細道随行日記」）[\s\S]*?山梨県立大学「芭蕉DB」の翻刻/);
  assert.equal((html.match(/横たわら/g) || []).length, 1, '「横たわらない」は、論文の読みとして 1 回だけ'); assert.doesNotMatch(html.replace(/<title>.*/, ''), /発見|初めて|誤り|間違|句会|発句/);
  assert.match(html, /<p class=\"moto\">[^\n]*地理院タイル<\/a>（標高タイル（基盤地図情報数値標高モデル））を加工して作成/); assert.match(fs.readFileSync(path.join(DIR, 'app.js'), 'utf8'), /put\(CREDIT/);
  assert.deepEqual([...html.slice(html.indexOf('class="tenki"')).matchAll(/7月(\d+)日<\/th><td>/g)].map((m) => +m[1]), [3, 4, 5, 6, 7, 8, 9, 10, 11]);
});
test('リンクと絵の先が在る', () => {
  for (const [, u] of html.matchAll(/(?:href|src)="(\.[^"]+)"/g)) { const t = path.resolve(DIR, u); if (path.relative(ROOT, t).startsWith('..')) continue; assert.ok(fs.existsSync(u.endsWith('/') ? path.join(t, 'index.html') : t), u); } assert.ok(fs.existsSync(path.join(ROOT, 'anohi/og/araumi.jpg')));
});
test('外へ送らない・保存しない', () => { const all = fs.readdirSync(DIR).map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n'); assert.doesNotMatch(all, /localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|cyberjapandata/); });
