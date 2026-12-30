'use strict';
/* 古典の空の頁の「この夜の空を開く」（anohi/sora-link.js）: 頁が持つ URL を main.js の openAt で開いて、高さ・方位と、話に出る太陽・月・星が画面に入る事、戻る先を見る */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const O = require('../old-sky.js'), A = require('../astro.js'), Dt = require('../data.js'), Share = require('../sky-share.js'), Link = require('../anohi/sora-link.js');
const ROOT = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'), main = read('main.js');
const pick = (name) => (new RegExp(`^function ${name}\\(.*\\}$`, 'm').exec(main) || new RegExp(`^function ${name}\\([\\s\\S]*?^\\}`, 'm').exec(main))[0];
const DEG = A.DEG, PLACES = [...Dt.LOCS, ...Dt.LOCS_OLD], turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;
const NAMES = Object.keys(Link.SCENE), S = Object.fromEntries(NAMES.map((n) => [n, require(`../anohi/${n}/sora.js`)]));
const BACK = vm.runInNewContext(/^const BACK = (\{[\s\S]*?\});/m.exec(read('text.js'))[0] + 'BACK');

/** main.js の openAt・faceAll・project をそのまま動かす画面 */
function screen(W, H) {
  const c = vm.createContext({ ...A, W, H, OldSky: O, SkyShare: Share, Intl, URLSearchParams, PLACES, prec: null, updateLabels() {}, toast() {}, deviceTz: () => 'Asia/Tokyo', clamp: (v, a, b) => Math.min(b, Math.max(a, v)), placeName: (l) => l.name, T: () => '', setTimeout() {}, CONS: [], kids: false, EN: false });
  vm.runInContext(`var fmtCache={}, loc, ms0, az0, alt0, fov; const TT=ms=>ms+OldSky.deltaT(ms); function jumpTo(ms){ms0=ms;}\n${['skyPlaceLabel', 'localParts', 'fromLocal', 'openAt', 'faceAll', 'faceDefault', 'focal', 'defaultAlt', 'project'].map(pick).join('\n')}
    function go(q){ loc=PLACES[0]; az0=alt0=0; fov=80; const ok=openAt(new URLSearchParams(q)); return {ok,ms:ms0,loc,fov}; }
    function where(alt,az){ const p=project(alt*DEG,az*DEG,focal(),Math.sin(alt0),Math.cos(alt0)); return p&&[p[0],p[1]]; }`, c);
  return c;
}
const SIZES = [[375, 812], [1280, 800]].map(([w, h]) => screen(w, h));
function at(g, id) {
  const ms = g.ms, t = ms + O.deltaT(ms), b = id === 'sun' ? A.sun(t) : id === 'moon' ? A.moon(t) : { ra: id.ra, dec: id.dec };
  const [a, z] = A.altAz(Math.sin(b.dec), Math.cos(b.dec), b.ra, A.lstRad(ms, g.loc.lon), Math.sin(g.loc.lat * DEG), Math.cos(g.loc.lat * DEG));
  return { alt: (a - (b.parallax || 0) * Math.cos(a)) / DEG, az: z / DEG };
}
const lift = (h) => (h < -1 ? h : h + 1 / Math.tan((h + 7.31 / (h + 4.4)) * DEG) / 60);
let n = 0;
/** things: [何, 頁の高さ, 頁の方位, 頁の高さが大気差入りか]。地平線の上の物は 2 つの幅で画面に入る */
function check(name, args, things, must = () => true, tol = 0.35) {
  const o = Link.make(name, '?d=x', S[name], ...args), url = new URL(o.url, `https://yorozu-craft.com/hoshizora-sanpo/anohi/${name}/`); assert.equal(url.pathname, '/hoshizora-sanpo/'); let up = 0;
  for (const c of SIZES) {
    const g = c.go(url.search.slice(1)); assert.ok(g.ok); assert.notEqual(g.loc.id, PLACES[0].id, o.url);
    for (const [id, alt, az, air] of things) {
      const q = at(g, id), h = air ? lift(q.alt) : q.alt, tag = `${name} ${o.url} ${JSON.stringify(id)}: 空 ${h} ${q.az} 頁 ${alt} ${az}`; n++;
      assert.ok(Math.abs(h - alt) < tol, tag); if (az != null) assert.ok(Math.abs(turn(q.az - az)) * Math.cos(alt * DEG) < tol, tag);
      if (q.alt < 0 || !must(id)) continue; up++; const p = c.where(q.alt, q.az); assert.ok(p && p[0] > 15 && p[0] < c.W - 15 && p[1] > 140 && p[1] < c.H - 75, `画面の外 ${c.W} ${p} ${tag}`);
    }
  }
  return { ...o, up };
}
test('14 頁の全部の場面: 開いた空の高さ・方位が頁と合い、話に出る太陽・月が幅 375 と 1280 で画面に入る', () => {
  const s = S, sun = (o) => [['sun', o.alt, o.az]], text = {}; const see = (k, o) => { (text[k] ||= new Set()).add(o.text); return o; };
  for (const p of Object.values(s.araumi.PLACES)) for (let d = 0; d < s.araumi.N; d += 3) {
    const [a, b] = s.araumi.range(p, d);
    for (let t = a; t <= b; t += 97) {
      const o = s.araumi.sky(p, d, t); see('araumi', check('araumi', [p, d, t], [['moon', o.moon.alt, o.moon.az]], () => false));
      const q = new URL(Link.make('araumi', '', s.araumi, p, d, t).url, 'https://a/b/c/').search;      // 天の川の、地平線から 15° の所が画面に入る
      for (const c of SIZES) { c.go(q); assert.ok([o.north, o.south].some((z) => { const r = c.where(15, z); return r && r[0] > 15 && r[0] < c.W - 15; }), `天の川 ${p.id} ${d} ${t}`); }
    }
  }
  for (const N of Object.values(s.halley.NEN)) for (let i = 0; i < N.n; i++) for (let t = 0; t < 1440; t += 60) { const o = s.halley.sky(N, i, t), P = o.prec(...(({ ra, dec }) => [ra, dec])(s.halley.comet(N, o.ms))); see('halley', check('halley', [N, i, t], [[{ ra: P[0], dec: P[1] }, o.comet.alt, o.comet.az], ['moon', o.moon.alt, o.moon.az]], (id) => id !== 'moon')); }
  for (const p of Object.values(s.honnoji.PLACES)) for (let i = 0; i < s.honnoji.N; i++) for (let t = s.honnoji.T0; t <= s.honnoji.T1; t += 15) see('honnoji', check('honnoji', [p, i, t], sun(s.honnoji.sky(p, i, t))));
  for (let i = 0; i < s.meigetsuki.N; i++) for (let h = s.meigetsuki.H0; h <= s.meigetsuki.H1; h += .5) { const o = s.meigetsuki.sky(i, h), P = A.precessor(O.read(s.meigetsuki.date(i).iso + 'T00:00Z', 0))((5 + 34 / 60 + 31.94 / 3600) * 15 * DEG, (22 + 52.2 / 3600) * DEG); see('meigetsuki', check('meigetsuki', [i, h], o.guest.alt > 0 ? [[{ ra: P[0], dec: P[1] }, o.guest.alt, o.guest.az, true]] : [])); }
  for (let t = s.mizushima.T0; t <= s.mizushima.T1; t++) see('mizushima', check('mizushima', [t], sun(s.mizushima.sky(t))));
  for (const o of s.mochizuki.days()) see('mochizuki', check('mochizuki', [o], [['moon', o.alt]]));
  for (const o of s.nanohana.days()) see('nanohana', check('nanohana', [o], [o.moon.alt > 0 ? ['moon', o.moon.alt, null, true] : ['sun', o.sun.alt, o.sun.az]]));
  for (const r of s.nihonshoki.L) for (let t = 360; t <= 1080; t += 15) see('nihonshoki', check('nihonshoki', [r, t], sun(s.nihonshoki.sky(r, t))));
  for (let k = 0; k < s.saigyo.N; k++) { const o = s.saigyo.look(k, s.saigyo.AT); see('saigyo', check('saigyo', [k], [['moon', o.air, o.az]])); }
  for (let k = 0; k < s.sekiheki.N; k++) for (let h = s.sekiheki.H0; h <= s.sekiheki.H1; h += .5) { const o = s.sekiheki.sky(k, h), T = s.sekiheki.TOU, G = s.sekiheki.GYU; see('sekiheki', check('sekiheki', [k, h], [['moon', o.moon.air, o.moon.az], ...[T, G].map((q) => q.stars[q.key]).map((q) => [{ ra: q.ra, dec: q.dec }, o.at(q).air, o.at(q).az])], (id) => id === 'moon' || Math.max(o.tou, o.gyu) < 60)); }   // 月と斗・牛が 60° より離れた夜は、幅 375 に全部は入らない。月を入れる
  for (const r of s.rikkokushi.L) see('rikkokushi', check('rikkokushi', [r], sun(s.rikkokushi.sky(r, r.j.at))));
  for (const r of s.shokunihongi.L) see('shokunihongi', check('shokunihongi', [r], sun(s.shokunihongi.sky(r, r.j.at))));
  for (const r of s.azumakagami.L) { const o = s.azumakagami.sky(r, r.j.at); see('azumakagami', check('azumakagami', [r], [[r.sun ? 'sun' : 'moon', o.alt, o.az]])); }
  for (const d of [8, 20]) s.tosa.PTS[d].forEach((p, i) => { const o = s.tosa.cross(d, i); see('tosa', check('tosa', [d, i], [['moon', o.moon.air, o.moon.az]])); });
  assert.deepEqual(Object.keys(text).sort(), NAMES.slice().sort()); assert.ok(n > 5000, String(n));
  const night = 'この夜の空を開く', day = 'この時の空を開く'; for (const k of ['honnoji', 'mizushima', 'nanohana']) assert.deepEqual([...text[k]], [day], k); for (const k of ['araumi', 'mochizuki', 'saigyo', 'tosa']) assert.ok(text[k].has(night), k); for (const k of ['mochizuki', 'saigyo', 'tosa']) assert.equal(text[k].size, 1);
});
test('頁の全部に部品が在り、場面の字を替える所で行き先も替える。部品の名前は anohi/ の頁と「戻る」の一覧と同じ', () => {
  const dirs = fs.readdirSync(path.join(ROOT, 'anohi'), { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(ROOT, 'anohi', d.name, 'sora.js'))).map((d) => d.name).sort();
  assert.deepEqual(NAMES.slice().sort(), dirs); assert.deepEqual(Object.keys(BACK).sort(), dirs);
  for (const d of dirs) {
    const h = read(`anohi/${d}/index.html`), js = read(`anohi/${d}/app.js`); assert.ok(h.indexOf('old-sky.js') < h.indexOf('../sora-link.js') && h.indexOf('../sora-link.js') < h.indexOf('./app.js') && h.includes('old-sky.js'), d);
    assert.equal(js.split(`SoraLink.set('${d}'`).length, 2, d); assert.match(/function text\(\) \{[\s\S]*?\n  \}/.exec(js)[0], /SoraLink\.set\(/, d);
  }
  for (const d of ['nihonshoki', 'shokunihongi', 'rikkokushi', 'azumakagami']) assert.ok(read(`anohi/${d}/app.js`).includes(`SoraLink.row(`), d);
});
test('戻る: 頁の名前と ?d= だけを受け、ほかの字・外の URL では出さない。共有などの普通の URL では出ない', () => {
  const run = (from) => { const c = vm.createContext({ BACK, ROOT: './', T: (k, v) => v, got: null, document: { createElement: () => ({}), querySelector: () => ({ after: (a) => { c.got = a; } }) } }); vm.runInContext(pick('backTo') + `\nbackTo(${JSON.stringify(from)})`, c); return c.got && c.got.href; };
  for (const d of NAMES) { const u = new URLSearchParams(Link.make(...{ araumi: ['araumi', '?p=izumozaki&d=1689-08-18&t=2100', S.araumi, S.araumi.PLACES.izumozaki, 0, 1260] }[d] || ['saigyo', '?d=1190-03-23', S.saigyo, 15]).url.split('?').slice(1).join('?')); assert.ok(run(u.get('from'))); assert.ok(run(d + '?d=1').startsWith(`./anohi/${d}/?d=1`)); }
  assert.equal(run('araumi?p=izumozaki&d=1689-08-18&t=2100'), './anohi/araumi/?p=izumozaki&d=1689-08-18&t=2100'); assert.equal(run('nihonshoki?d=628-04-10'), './anohi/nihonshoki/?d=628-04-10#scene');
  for (const v of [null, '', 'https://example.com', '//example.com', '../x', 'constructor', 'toString?d=1', 'tosa?d=1#x', 'tosa?d="><', 'tosa/../x', 'nai']) assert.equal(run(v), null, String(v));
});
test('1054 年の超新星は、その 2 年ほどの空にだけ出る。今の空には出ない', () => {
  assert.match(main, /const guestOn=simMs>=guest\.from&&simMs<guest\.to;/); assert.match(main, /if\(a<-0\.01\|\|\(s===guest&&!guestOn\)\)\{ s\.vis=false; continue; \}/);
  const a = O.read(S.meigetsuki.date(0).iso + 'T00:00Z', 0), b = O.read(S.meigetsuki.date(S.meigetsuki.N - 1).iso + 'T23:59Z', 0), m = /guest\.from=OldSky\.read\('([^']+)',0\); guest\.to=OldSky\.read\('([^']+)',0\)/.exec(main);
  assert.ok(O.read(m[1], 0) <= a && O.read(m[2], 0) > b && O.read(m[2], 0) < O.END);
});
