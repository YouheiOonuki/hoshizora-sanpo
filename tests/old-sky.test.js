'use strict';
/* 1887 年までの空（old-sky.js と main.js）: ユリウス暦・地方平均時・古典の空の場所。古典の空の頁（anohi/）の全部の場面と、同じ日時・場所で開いた空を比べる */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const O = require('../old-sky.js'), A = require('../astro.js'), Dt = require('../data.js');
const Share = require('../sky-share.js');
const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8').replace(/\r\n/g, '\n');
const pick = (name) => new RegExp(`^function ${name}\\([\\s\\S]*?^\\}`, 'm').exec(main)[0];
const PLACES = [...Dt.LOCS, ...Dt.LOCS_OLD], DEG = A.DEG, turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;

/** main.js の openAt をそのまま動かし、開いた時刻・場所・知らせを返す */
function open(q) {
  const c = vm.createContext({ ...A, OldSky: O, SkyShare: Share, Intl, URLSearchParams, PLACES, loc: PLACES.find((l) => l.id === 'tokyo'), prec: null, got: { toast: [] }, updateLabels() {}, faceDefault() {}, deviceTz: () => 'Asia/Tokyo', defaultAlt: () => 0.5,
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)), placeName: (l) => l.name, skyPlaceLabel: (d) => `北緯${d.lat}°・東経${d.lon}°あたりの空`, T: (k, ...a) => [k, ...a], setTimeout: (f) => f(), CONS: [], az0: 0, alt0: 0 });
  vm.runInContext(`var fmtCache={}; const TT=ms=>ms+OldSky.deltaT(ms); function jumpTo(ms){got.ms=ms;} function toast(v){got.toast.push(v);}\n${['localParts', 'fromLocal', 'twilightAt', 'openAt'].map(pick).join('\n')}\ngot.ok=openAt(new URLSearchParams(${JSON.stringify(q)})); got.loc=loc; if(got.ok) got.p=localParts(got.ms,loc.tz);`, c);
  return c.got;
}
/** 画面と同じ計算の高さと方位（大気の屈折なし。月は視差を入れる） */
function at(g, id) {
  const ms = g.ms, t = ms + O.deltaT(ms), b = id === 'sun' ? A.sun(t) : id === 'moon' ? A.moon(t) : A.planet(id, t, A.precessor(ms));
  const [a, z] = A.altAz(Math.sin(b.dec), Math.cos(b.dec), b.ra, A.lstRad(ms, g.loc.lon), Math.sin(g.loc.lat * DEG), Math.cos(g.loc.lat * DEG));
  return { alt: (a - (b.parallax || 0) * Math.cos(a)) / DEG, az: z / DEG };
}
const lift = (h) => h + (h < -1 ? 0 : 1 / Math.tan((h + 7.31 / (h + 4.4)) * DEG) / 60);   // 頁が屈折を入れて出す高さと比べる時だけ
/** 頁の日付の字と、0 時からの分（前の日・次の日にかかる物も）→ URL の lt */
const lt = (iso, min) => O.write(O.read(`${iso.padStart(10, '0')}T00:00Z`, 0) + Math.round(min) * 60000, 0);
let count = 0;
function same(name, g, id, alt, az, tol = 0.2) {
  count++; const o = at(g, id); assert.ok(Math.abs(o.alt - alt) < tol, `${name} ${id} 高さ: 空 ${o.alt} 頁 ${alt}`);
  if (az != null) assert.ok(Math.abs(turn(o.az - az)) * Math.cos(alt * DEG) < tol, `${name} ${id} 方位: 空 ${o.az} 頁 ${az}`);
}
/** 開いて、画面の日付と時刻の字が、頁の字（URL に入れた字）のままかを見る */
function go(id, str) { const g = open(`lt=${str}&loc=${id}&look=moon`); assert.equal(g.loc.id, id); assert.equal(`${g.p.year.padStart(4, '0')}-${g.p.month}-${g.p.day}T${g.p.hour}:${g.p.minute}`, str); return g; }

test('古典の空の頁の全部の場面で、同じ日付・時刻・場所で開いた空の高さと方位が、頁の計算と合う（0.2° の内）', () => {
  const S = (n) => require(`../anohi/${n}/sora.js`), seen = new Set(), use = (n) => { seen.add(n); return S(n); };
  { const s = use('araumi'); for (const p of Object.values(s.PLACES)) for (let d = 0; d < s.N; d += 7) for (const t of [1200, 1260, 1380]) { const o = s.sky(p, d, t), n = `araumi ${p.id} ${d}`, g = go(p.id, lt(s.date(d).iso, t)); same(n, g, 'moon', o.moon.alt, o.moon.az); } }
  { const s = use('halley'); for (const N of Object.values(s.NEN)) for (let i = 0; i < N.n; i++) for (const t of [240, 1140, 1380]) { const o = s.sky(N, i, t), g = go(N.loc, lt(s.date(N, i).iso, t)); for (const id of ['sun', 'moon']) same(`halley ${N.id} ${i}`, g, id, o[id].alt, o[id].az); } }
  { const s = use('honnoji'); for (const p of Object.values(s.PLACES)) for (let i = 0; i < s.N; i++) for (let t = s.T0; t <= s.T1; t += 30) { const o = s.sky(p, i, t); same('honnoji', go(p.id, lt(s.date(i).iso, t)), 'sun', o.alt, o.az); } }
  { const s = use('meigetsuki'); for (let i = 0; i < s.N; i++) for (const h of [1, 3, 5]) { const o = s.sky(i, h), g = go('kyoto', lt(s.date(i).iso, h * 60)); for (const id of ['sun', 'moon', ...A.PLANET_IDS]) { const v = o.planets[id] || o[id], q = at(g, id); if (q.alt > 1) { count++; assert.ok(Math.abs(lift(q.alt) - v.alt) < .2, `meigetsuki ${i} ${id} ${lift(q.alt)} ${v.alt}`); assert.ok(Math.abs(turn(q.az - v.az)) * Math.cos(v.alt * DEG) < .2); } } } }
  { const s = use('mizushima'); for (let t = s.T0; t <= s.T1; t += 10) { const o = s.sky(t); same('mizushima', go('mizushima', lt('1183-11-17', t)), 'sun', o.alt, o.az); } }
  { const s = use('mochizuki'); for (const o of s.days()) { const g = open(`t=${o.iso}T19:00:00%2B09:00&loc=kyoto`); assert.equal(g.p.hour + g.p.minute, '1903'); same('mochizuki ' + o.iso, g, 'moon', o.alt); } }
  { const s = use('nanohana'); for (const o of s.days()) { const h = s.hm(o.ms).match(/(\d+)時(\d+)分/), g = go('maya', lt(o.iso, +h[1] * 60 + +h[2])), q = at(g, 'moon'); count++; assert.ok(Math.abs(lift(q.alt) - o.moon.alt) < .3, `nanohana ${o.iso} ${lift(q.alt)} ${o.moon.alt}`); same('nanohana ' + o.iso, g, 'sun', o.sun.alt, o.sun.az, .3); } }
  { const s = use('nihonshoki'); for (const r of s.L) for (const t of [480, 720, 960]) { const o = s.sky(r, t); same('nihonshoki ' + r.iso, go('asuka', lt(r.iso, t)), 'sun', o.alt, o.az); } }
  { const s = use('shokunihongi'), ID = { fujiwara: 'fujiwara', heijo: 'nara', kuni: 'kuni', nagaoka: 'nagaoka' }; for (const r of s.L) { const t = Math.round(r.j.at), o = s.sky(r, t); same('shokunihongi ' + r.iso, go(ID[r.m0.id], lt(r.iso, t)), 'sun', o.alt, o.az); } }
  { const s = use('rikkokushi'), ID = { nagaoka: 'nagaoka', heian: 'kyoto' }; for (const r of s.L) { const t = Math.round(r.j.at), o = s.sky(r, t); same('rikkokushi ' + r.iso, go(ID[r.m0.id], lt(r.iso, t)), 'sun', o.alt, o.az); } }
  { const s = use('azumakagami'); for (const r of s.L) { const t = Math.round(r.j.at), o = s.sky(r, t); same('azumakagami ' + r.iso, go('kamakura', lt(r.base, t)), r.sun ? 'sun' : 'moon', o.alt, o.az, .3); } }
  { const s = use('saigyo'); for (let i = 0; i < s.N; i++) { const o = s.look(i, s.AT); same('saigyo ' + i, go('hirokawa', lt(s.date(i).iso, s.AT * 60)), 'moon', o.air, o.az); } }
  { const s = use('sekiheki'); for (let i = 0; i < s.N; i++) for (let h = s.H0; h <= s.H1; h++) { const o = s.sky(i, h).moon; same('sekiheki ' + i, go('huangzhou', lt(s.date(i).iso, h * 60)), 'moon', o.air, o.az); } }
  { const s = use('tosa'); for (const [d, id, iso] of [[8, 'maehama', '0935-02-13'], [20, 'murotsu', '0935-02-25']]) for (let t = 1320; t <= 1560; t += 10) { const o = s.sky(d, t, s.PTS[d][s.find(d, id)]).moon; same('tosa ' + d, go(id, lt(iso, t)), 'moon', o.air, o.az); } }
  const dirs = fs.readdirSync(path.join(__dirname, '..', 'anohi'), { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(__dirname, '..', 'anohi', d.name, 'sora.js'))).map((d) => d.name);
  assert.deepEqual([...seen].sort(), dirs.sort(), '頁が増えたら、ここにも足す'); assert.ok(count > 1500, String(count));
});
test('古典の空の場所の座標が、各頁の場所と同じ（0.004° の内）', () => {
  const S = (n) => require(`../anohi/${n}/sora.js`), of = (id) => Dt.LOCS_OLD.find((l) => l.id === id), t = S('tosa'), M = S('shokunihongi').MIYAKO, m = (id) => M.find((q) => q.id === id), pt = (d, id) => { const p = t.PTS[d][t.find(d, id)]; return { lat: p.la, lon: p.lo }; };
  const P = { kyoto: S('meigetsuki').PLACE, nara: m('heijo'), fujiwara: m('fujiwara'), kuni: m('kuni'), nagaoka: m('nagaoka'), hirokawa: S('saigyo').PLACE, maya: S('nanohana').PLACE, kamakura: S('halley').NEN[1222], azuchi: S('honnoji').PLACES.azuchi, mizushima: S('mizushima').P, maehama: pt(8, 'maehama'), murotsu: pt(20, 'murotsu'), ...S('araumi').PLACES, huangzhou: S('sekiheki').PLACE };
  for (const [id, p] of Object.entries(P)) { assert.ok(Math.abs(of(id).lat - p.lat) < .004 && Math.abs(of(id).lon - p.lon) < .004, id); }
  assert.deepEqual(Dt.LOCS_OLD.map((l) => l.id).filter((id) => !P[id]), ['asuka']);
  assert.equal(new Set(PLACES.concat(Dt.LOCS_WORLD).map((l) => l.id)).size, PLACES.length + Dt.LOCS_WORLD.filter((l) => !PLACES.includes(l)).length, 'id は重ならない');
});
/* 国立天文台「こよみの計算 長期版」と NASA/JPL Horizons（どちらも 2026-12-30 に見た値）。京都、日本標準時、大気差 35 分角 */
test('1000 年と 1700 年の月の出が、国立天文台・JPL と同じ（1 分の内、方位 0.1°）', () => {
  for (const [s, az] of [['1000-09-16T17:54', 93.1], ['1000-09-17T18:19', 85.2], ['1000-09-20T19:50', 63.4], ['1700-09-28T17:59', 90.0], ['1700-09-29T18:31', 85.1]]) {
    const g = open(`t=${s}:00%2B09:00&loc=kyoto`), f = (dt) => at({ ...g, ms: g.ms + dt * 60000 }, 'moon').alt + 35.13 / 60;
    assert.ok(f(-1) < 0 && f(1.5) > 0, `${s} ${f(-1)} ${f(1.5)}`); assert.ok(Math.abs(at(g, 'moon').az - az) < .3, s);
  }
});
test('ユリウス暦: 暦日データベースの曜日と日付、改暦の境、無い日', () => {
  const p = (s) => { const q = O.parts(O.read(s, 0), 0); return [q.year, q.month, q.day, q.weekday, q.julian].join(' '); };
  assert.equal(p('1000-09-16T12:00Z'), '1000 09 16 Mon true'); assert.equal(p('1582-10-04T12:00Z'), '1582 10 04 Thu true'); assert.equal(p('1582-10-15T12:00Z'), '1582 10 15 Fri false');
  assert.equal(O.read('1582-10-15T00:00Z', 0) - O.read('1582-10-04T00:00Z', 0), 86400000);
  assert.equal(O.read('1000-09-16T09:30Z', 0), Date.parse('1000-09-22T09:30Z'));
  for (const s of ['1582-10-05T00:00Z', '1582-10-14T00:00Z', '1001-02-29T00:00Z', '1000-13-01T00:00Z', '1000-09-16T24:00Z', '1000-09-16']) assert.ok(Number.isNaN(O.read(s, 0)), s);
  assert.ok(Number.isFinite(O.read('1000-02-29T00:00Z', 0)), 'ユリウス暦の 1000 年は閏年');
  for (let t = O.read('0400-01-01T05:07', 135.76); t < O.END; t += 86400000 * 97.3) assert.ok(Math.abs(O.read(O.write(t, 135.76), 135.76) - t) < 60500);
});
test('時刻: Z・時差つき・時刻だけの字が同じ時を指す。京都と東京の地方時は 16 分ちがう', () => {
  const a = open('t=1000-09-16T09:30:00Z&loc=kyoto'), b = open('t=1000-09-16T18:30:00%2B09:00&loc=kyoto'), c = open('t=1000-09-16T18:33&loc=kyoto'), d = open('t=1000-09-16T09:30:00Z&loc=tokyo');
  assert.equal(a.ms, b.ms); assert.ok(Math.abs(a.ms - c.ms) < 60000); assert.equal(a.p.hour + a.p.minute, '1833'); assert.equal(d.p.hour + d.p.minute, '1849'); assert.equal(a.p.julian, true);
});
test('一覧に無い loc は知らせる。緯度・経度の loc と、loc の無い URL では知らせない', () => {
  const g = open('t=2026-10-02T12:00:00Z&loc=dazaifu'); assert.equal(g.loc.id, 'tokyo'); assert.deepEqual([...g.toast[0]], ['noPlace', 'dazaifu', '東京']);
  const only = open('loc=dazaifu'); assert.equal(only.ok, false); assert.equal(only.toast[0][0], 'noPlace');
  const n = open('lt=1000-09-16T18:33&loc=35,-136'); assert.equal(n.loc.lon, -136); assert.equal(n.toast[0][0], 'linkedToast'); assert.equal(open('loc=95,10').toast[0][0], 'noPlace');
  assert.equal(open('t=2026-10-02T12:00:00Z').toast[0][0], 'linkedToast'); assert.deepEqual(open('').toast, []);
});
test('1888 年からの動きは変わらない: 時刻の字は Intl のまま、位置を引く時刻も惑星の表も元のまま', () => {
  for (const s of ['1888-01-01T00:00', '1900-01-01T00:00Z', '2026-10-02T21:04:00+09:00', '2026-12-30', '', 'abc']) assert.equal(O.read(s, 139.767), null, s);
  assert.equal(O.old(Date.parse('1887-12-31T14:59:59Z')), true); assert.equal(O.old(Date.parse('1887-12-31T15:00:00Z')), false);
  for (let t = O.END; t < Date.UTC(2101, 0); t += 86400000 * 211.37) {
    assert.equal(O.deltaT(t), 0); const g = open(`t=${new Date(Math.round(t)).toISOString()}&loc=osaka`); assert.equal(g.ms, Math.round(t));
    const o = {}; for (const p of new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(new Date(g.ms))) o[p.type] = p.value;
    assert.deepEqual({ ...g.p }, o);
  }
  assert.match(main, /const e=OldSky\.old\(ms\)\?[^:]+:'now'; if\(e===epoch\) return;/); assert.match(main, /prec=e==='now'\?precNow:/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'astro.js'), 'utf8'), /table=ms<OLD_PLANETS\?KEPLER_OLD:KEPLER/);
});
test('太陽・月・惑星の位置を引く時刻は、main.js のどこでも TT を通す', () => {
  assert.deepEqual(main.match(/(?<![\w.])(?:sun|moon)\((?!TT\()[^)]*\)/g), null); assert.deepEqual(main.match(/(?<![\w.])planet\(\w+,(?!TT\()/g), null);
});
