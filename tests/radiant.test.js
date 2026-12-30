'use strict';
// 流星群の放射点（プラネタリウムの look=radiant:。yorozu-plans Q-2681）
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { METEOR_SHOWERS, LOCS } = require('../data.js');
const Y = require('../tools/meteor-year.js');
const A = require('../astro.js');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

/** main.js の radiantAltAz と同じ計算（高度・北から東回りの方位、度） */
function altAz([ra, dec], id, iso) {
  const l = LOCS.find(x => x.id === id), ms = Date.parse(iso), D = A.DEG;
  const [r, d] = A.precessor(ms)(ra * D, dec * D);
  const [a, z] = A.altAz(Math.sin(d), Math.cos(d), r, A.lstRad(ms, l.lon), Math.sin(l.lat * D), Math.cos(l.lat * D));
  return [a / D, ((z / D) % 360 + 360) % 360];
}
const near = (got, want, tol) => got.forEach((g, i) => assert.ok(Math.abs(g - want[i]) <= tol, `${got} / ${want}`));

test('しぶんぎ座流星群の放射点の高度と方位（東京・2027-01-04）', () => {
  const R = METEOR_SHOWERS.quadrantids.radiant;
  // 国立天文台「しぶんぎ座流星群が極大（2027年1月）」の図（3 時頃の東京、等距離の全天図）から読んだ印の位置: 高度 約 34°・方位 約 50°
  near(altAz(R, 'tokyo', '2027-01-04T03:00+09:00'), [34, 50], 2);
  // 5 時は、同じ計算の 2 時間後。別の式（球面三角。J2000 → 2027.0 の歳差は年 50.3″ の一次）で確かめる
  const D = A.DEG, eq = 27.01;
  const ra = R[0] + eq * (3.075 + 1.336 * Math.sin(R[0] * D) * Math.tan(R[1] * D)) * 15 / 3600, dec = R[1] + eq * 20.04 * Math.cos(R[0] * D) / 3600;
  const days = (Date.parse('2027-01-04T05:00+09:00') - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const l = LOCS.find(x => x.id === 'tokyo'), H = (280.46062 + 360.98564737 * days + l.lon - ra) * D;
  const alt = Math.asin(Math.sin(l.lat * D) * Math.sin(dec * D) + Math.cos(l.lat * D) * Math.cos(dec * D) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H) * Math.cos(dec * D), Math.sin(dec * D) * Math.cos(l.lat * D) - Math.cos(dec * D) * Math.cos(H) * Math.sin(l.lat * D));
  const got = altAz(R, 'tokyo', '2027-01-04T05:00+09:00');
  near(got, [alt / D, (az / D + 360) % 360], 0.1);
  near(got, [53.3, 53.9], 0.1);
  near([Y.radiantAltAz(R, Date.parse('2027-01-04T05:00+09:00')).alt], [got[0]], 0.1);   // カレンダーの「高さ」とも同じ
});

test('カレンダーのリンクの radiant: は、どれも data.js の流星群に当たる（日英）', () => {
  let n = 0;
  for (const dir of ['calendar', 'en/calendar']) for (const f of fs.readdirSync(path.join(root, dir)).filter(x => x.endsWith('.html'))) {
    for (const m of read(`${dir}/${f}`).matchAll(/look=(radiant[^"&]*)/g)) {
      const [ra, dec] = decodeURIComponent(m[1]).slice(8).split(',').map(Number);
      assert.ok(Object.values(METEOR_SHOWERS).some(s => s.radiant[0] === ra && s.radiant[1] === dec), `${dir}/${f} ${m[1]}`);
      n++;
    }
  }
  assert.ok(n >= 2, `${n}`);
});

test('放射点の文言が日本語・ひらがな・英語にそろっている', () => {
  const { TEXT } = require('../text.js');
  for (const k of ['ja', 'kana', 'en']) for (const s of ['radiant', 'radiantYet', 'radiantBelow', 'radiantNever']) assert.strictEqual(typeof TEXT[k][s], 'function', `${k}.${s}`);
  assert.strictEqual(TEXT.ja.radiantYet(TEXT.ja.radiant('しぶんぎ座流星群'), '0:40', true), 'しぶんぎ座流星群の放射点は、まだ地平線の下。翌日\u00a00:40\u00a0に昇る');
  assert.doesNotMatch(TEXT.kana.radiantYet('', '0:40', true) + TEXT.kana.radiantBelow('', '0:40', true), /[一-龠]/);
  for (const s of Object.values(METEOR_SHOWERS)) assert.doesNotMatch(s.kana + TEXT.kana.radiant(''), /[一-龠]/);
});

const vm = require('node:vm'), main = read('main.js').replace(/\r\n/g, '\n');
const pick = name => new RegExp(`^function ${name}\\([\\s\\S]*?^\\}`, 'm').exec(main)[0];

/** main.js の昇る時刻を、その場所・その時刻で動かす */
function rise(id, iso, R = METEOR_SHOWERS.quadrantids.radiant, EN = false) {
  const D = A.DEG, ms = Date.parse(iso), loc = LOCS.find(x => x.id === id), [r, d] = A.precessor(ms)(R[0] * D, R[1] * D);
  const c = vm.createContext({ ...A, OldSky: require('../old-sky.js'), Intl, loc, EN, radiant: { raRad: r, sinD: Math.sin(d), cosD: Math.cos(d) } });
  vm.runInContext(['localParts', 'radiantAltAz', 'radiantRise', 'radiantRiseText'].map(pick).join('\n') + '\nvar fmtCache={};', c);
  const at = vm.runInContext(`radiantRise(${ms})`, c);
  return { at, text: Number.isNaN(at) ? '' : vm.runInContext(`radiantRiseText(${ms}).join()`, c), alt: t => vm.runInContext(`radiantAltAz(${t})[0]`, c) / D };
}

test('しぶんぎ座流星群の放射点が昇る時刻（2027-01-03 の夜）', () => {
  // 期待する時刻は、行 Q-2684 に書かれた別の計算（J2000 の位置のまま、屈折なし）
  for (const [id, want] of [['tokyo', '2027-01-03T22:27+09:00'], ['fukuoka', '2027-01-03T23:28+09:00'], ['naha', '2027-01-04T00:40+09:00']]) {
    const { at, alt } = rise(id, '2027-01-03T21:00+09:00');
    assert.ok(Math.abs(at - Date.parse(want)) <= 5 * 60000, `${id} ${new Date(at).toISOString()} / ${want}`);
    assert.ok(Math.abs(alt(at)) < 0.01 && alt(at - 60000) < 0 && alt(at + 60000) > 0, `${id} 高度 ${alt(at)}`);
  }
});

test('昇る時刻は、いつ見ても次に高度 0 を上へ切る時（10 分ごとに探した答えと同じ）', () => {
  let n = 0;
  for (const R of Object.values(METEOR_SHOWERS).map(s => s.radiant)) for (const id of ['tokyo', 'naha', 'sydney']) for (let h = 0; h < 24; h += 3) {
    const t0 = Date.parse('2027-01-03T12:00Z') + h * 3600000, { at, alt } = rise(id, new Date(t0).toISOString(), R);
    if (alt(t0) >= 0 || Number.isNaN(at)) continue;
    let t = t0; while (alt(t) < 0 && t < t0 + 90000000) t += 600000;
    assert.ok(at > t - 600000 && at <= t, `${id} ${R} ${h}`); n++;
  }
  assert.ok(n > 20, `${n}`);
});

test('昇る時刻の字と、日が替わるか', () => {
  assert.match(rise('tokyo', '2027-01-03T21:00+09:00').text, /^22:\d\d,false$/);
  assert.match(rise('naha', '2027-01-03T22:00+09:00').text, /^0:\d\d,true$/);
  assert.match(rise('naha', '2027-01-04T00:10+09:00').text, /^0:\d\d,false$/);
  assert.match(rise('naha', '2027-01-03T22:00+09:00', undefined, true).text, /^12:\d\d AM,true$/);
});

test('地平線の下の 1 行: まだ昇っていない・いまは下・その場所では昇らない・上なら出さない', () => {
  const D = A.DEG, [ra, dec] = METEOR_SHOWERS.quadrantids.radiant.map(x => x * D);
  const note = (id, iso, lat) => {
    const l = LOCS.find(x => x.id === id);
    const c = vm.createContext({ ...A, loc: { ...l, lat: lat ?? l.lat }, radiant: { raRad: ra, sinD: Math.sin(dec), cosD: Math.cos(dec) }, radiantLabel: () => '', radiantRiseText: () => [], T: k => k });
    return vm.runInContext(`${pick('radiantAltAz')}\n${pick('radiantNote')}\nradiantNote(${Date.parse(iso)})`, c);
  };
  assert.strictEqual(note('naha', '2027-01-04T00:00+09:00'), 'radiantYet');
  assert.strictEqual(note('naha', '2027-01-04T05:00+09:00'), '');
  assert.strictEqual(note('naha', '2027-01-03T18:00+09:00'), 'radiantBelow');   // 沈んだ後
  assert.strictEqual(note('sapporo', '2027-01-03T20:00+09:00'), '');             // 札幌では沈まない
  assert.strictEqual(note('sydney', '2027-01-04T05:00+11:00', -45), 'radiantNever');
});
