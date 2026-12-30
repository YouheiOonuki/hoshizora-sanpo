'use strict';
/* 空の頁の日食・月食の形（eclipse.js と main.js の joinDiscs・drawShadow）を、国立天文台の値と、古典の空の頁（NASA のベッセル要素）の値と照らす */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const E = require('../eclipse.js'), O = require('../old-sky.js'), A = require('../astro.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n'), main = read('main.js'), DEG = A.DEG, turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;
const pick = (name) => (new RegExp(`^function ${name}\\(.*\\}$`, 'm').exec(main) || new RegExp(`^function ${name}\\([\\s\\S]*?^\\}`, 'm').exec(main))[0];

/** main.js の joinDiscs で置いた 2 つの丸から、絵の食分と、太陽から見た月の向き（真上が 0°、左回り）を測る */
function drawn(W, H, p, ms, fov = 80) {
  const e = E.solar(p, ms), c = vm.createContext({ W, H, fov, DEG, e, got: null, lerp: (a, b, t) => a + (b - a) * t, smooth: (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); } });
  vm.runInContext(`var az0=e.sun[1], alt0=Math.min(e.sun[0],70*DEG); ${['focal', 'project', 'joinDiscs'].map(pick).join('\n')}
    const f=focal(), s=Math.sin(alt0), k=Math.cos(alt0), at=v=>project(v[0],v[1],f,s,k), S=at(e.sun), N=at(e.moon), Z=at([e.sun[0]+.001,e.sun[1]]);
    const sb={sx:S[0],sy:S[1],r:Math.max(9,0.53*DEG*f*2)}, mb={sx:N[0],sy:N[1],r:Math.max(9,0.26*DEG*f*2.4)}, before=mb.r;
    const joined=joinDiscs(sb,mb,e,f,s,k), dx=mb.sx-sb.sx, dy=mb.sy-sb.sy, d=Math.hypot(dx,dy), ang=(x,y)=>Math.atan2(-x,-y)/DEG;
    got={joined,mag:(sb.r+mb.r-d)/(2*sb.r),v:ang(dx,dy)-ang(Z[0]-S[0],Z[1]-S[1]),size:mb.r/sb.r,same:mb.r===before&&mb.sx===N[0]&&mb.sy===N[1]};`, c);
  return { ...c.got, e };
}
const SIZES = [[375, 812], [1280, 800]];
/** 絵が、食分 mag・向き v と合う（食分 0.02、向き 4°。中心がほぼ重なる時の向きは見ない） */
function fits(name, p, ms, mag, v, tol = 4) {
  for (const [w, h] of SIZES) for (const fov of [80, 30]) {
    const g = drawn(w, h, p, ms, fov); assert.ok(g.joined, name); assert.ok(Math.abs(g.mag - mag) <= 0.02, `${name} ${w} 食分 絵 ${g.mag} 値 ${mag}`); assert.ok(Math.abs(g.size - g.e.k) < 1e-9, name);
    if (v != null && g.e.gap > 0.12) assert.ok(Math.abs(turn(g.v - v)) < tol, `${name} ${w} 向き 絵 ${g.v} 値 ${v}`);
  }
}
/* 国立天文台「日月食等データベース」の日食各地予報（2026-12-30 に取得。日本標準時）: 時刻、食分、天頂からの方向角 */
const NAO = {
  '2030-06-01': { 札幌: [[43.0667, 141.35], ['16:00.0', .23, 225], ['16:20.0', .483, 226], ['16:40.0', .745, 227], ['16:56.6', .959, null]],
    東京: [[35.6581, 139.7414], ['16:00.0', .076, 228], ['16:40.0', .557, 243], ['17:00.0', .765, 277], ['17:07.9', .795, 309], ['17:20.0', .727, 354], ['17:40.0', .482, 20], ['18:00.0', .197, 29]],
    福岡: [[33.5833, 130.4], ['16:20.0', .307, 242], ['17:08.2', .66, 305]], 那覇: [[26.2167, 127.6667], ['16:40.0', .286, 255], ['17:17.6', .459, 298]] },
  '2035-09-02': { 札幌: [[43.0667, 141.35], ['9:20.0', .361, 308], ['10:09.8', .813, 227]],
    東京: [[35.6581, 139.7414], ['9:00.0', .182, 340], ['9:40.0', .672, 337], ['10:00.0', .908, 342], ['10:08.9', .993, null], ['10:20.0', .885, 134], ['10:40.0', .655, 135], ['11:20.0', .2, 122]],
    福岡: [[33.5833, 130.4], ['9:20.0', .595, 3], ['9:51.5', .862, 69]], 那覇: [[26.2167, 127.6667], ['9:20.0', .495, 42], ['9:47.3', .614, 80]] },
};
const jst = (d, t) => { const [h, m] = t.split(':').map(Number); return Date.parse(`${d}T00:00:00+09:00`) + (h * 60 + m) * 60000; };
test('今の年の日食: 2030-06-01 と 2035-09-02 の欠けの深さと向きが、国立天文台の値と同じ', () => {
  for (const [d, towns] of Object.entries(NAO)) for (const [n, [q, ...rows]] of Object.entries(towns)) for (const [t, mag, v] of rows) {
    const p = { lat: q[0], lon: q[1] }, e = E.solar(p, jst(d, t)); assert.ok(Math.abs(e.mag - mag) < 0.008, `${d} ${n} ${t} ${e.mag} ${mag}`); fits(`${d} ${n} ${t}`, p, jst(d, t), mag, v);
  }
  const mito = { lat: 36.37, lon: 140.47 }, ring = E.solar({ lat: 43.0667, lon: 141.35 }, jst('2030-06-01', '16:56.6'));
  assert.equal(E.solar(mito, jst('2035-09-02', '10:09.4')).rest, 0, '水戸は皆既'); assert.ok(E.solar({ lat: 35.6581, lon: 139.7414 }, jst('2035-09-02', '10:08.9')).rest > 0, '東京は皆既にならない');
  assert.ok(ring.k < 1 && ring.gap < 1 - ring.k, '札幌は金環'); assert.ok(drawn(1280, 800, { lat: 35.6581, lon: 139.7414 }, jst('2035-09-02', '10:08.9')).mag < 0.985);
});
test('古典の空の頁の日食: 頁の絵と、食分 0.02・向き 4° の内で同じ', () => {
  const S = (n) => require(`../anohi/${n}/sora.js`); let n = 0, worst = 0;
  const same = (name, p, ms, o, tol) => { const mag = (1 + o.k - o.gap) / 2; if (mag <= 0.02) return; n++; worst = Math.max(worst, Math.abs(E.solar(p, ms).mag - mag)); fits(name, p, ms, mag, o.v, tol); };
  { const s = S('honnoji'); for (const p of Object.values(s.PLACES)) for (let t = s.T0; t <= s.T1; t += 10) same('honnoji ' + t, p, O.read('1582-06-20T00:00', p.lon) + t * 60000, s.sky(p, s.DAY1, t)); }
  { const s = S('mizushima'); for (let t = s.T0; t <= s.T1; t += 10) same('mizushima ' + t, s.P, O.read('1183-11-17T00:00', s.P.lon) + t * 60000, s.sky(t)); }
  { const s = S('nihonshoki'); for (const r of s.L) if (r.E) { const j = s.judge(r); for (const dt of [-40, -20, 0, 20, 40]) same(`nihonshoki ${r.iso} ${dt}`, s.ASUKA, s.msOf(r, j.at + dt), s.sky(r, j.at + dt)); } }
  for (const n of ['shokunihongi', 'rikkokushi']) { const s = S(n); for (const r of s.L) if (r.E && r.j.mag) for (const dt of [-30, 0, 30]) same(`${n} ${r.iso} ${dt}`, r.m0, r.day + (r.j.at + dt - r.m0.lon * 4) * 60000, s.sky(r, r.j.at + dt), n === 'rikkokushi' ? Math.max(4, 0.03 / s.sky(r, r.j.at + dt).gap / DEG) : 4); }   // 深い食は中心が近く、わずかなずれで向きが大きく変わる。月の中心のずれを太陽の半径の 0.03 までにする
  assert.ok(n > 150, String(n)); assert.ok(worst < 0.015, String(worst));
});
test('日食でない時の丸は変えない。離れているのに欠けて見える事も無い', () => {
  const p = { lat: 35.6581, lon: 139.7414 }; let far = 0, close = 0;
  for (let ms = Date.UTC(2026, 11, 1); ms < Date.UTC(2031, 0, 1); ms += 37 * 60000) {
    if (A.moon(ms).illum >= 0.003) continue; const g = drawn(375, 812, p, ms); if (g.e.sun[0] < 0) continue;
    if (!g.joined) { assert.ok(g.same); far++; } else { close++; if (g.e.mag <= 0) assert.ok(g.mag < 0, new Date(ms).toISOString()); }
  }
  assert.ok(far > 300 && close > 5, `${far} ${close}`);
  assert.match(main, /const near=M\.illum<0\.003\?Eclipse\.solar\(loc,simMs\):null;/); assert.match(main, /if\(joined&&near\.mag>0\) drawBite\(/);
});
/* 国立天文台「月食各地予報」（tools/official-events.js の LUNAR_STAGES と同じ取得）: 時刻と、その時の食分 */
test('月食: 欠け始め・皆既の始めと終わり・最大の食分が、国立天文台の値と同じ', () => {
  const p = { lat: 35.6581, lon: 139.7414 }, at = (d, t, mag) => { const e = E.lunar(p, jst(d, t)); assert.ok(Math.abs(e.mag - mag) < 0.01, `${d} ${t} ${e.mag} ${mag}`); return e; };
  at('2028-07-07', '2:08.5', 0); at('2028-07-07', '3:19.8', .394); at('2028-07-07', '4:31.0', 0);
  at('2029-01-01', '0:07.4', 0); at('2029-01-01', '1:16.0', 1); at('2029-01-01', '1:52.1', 1.251); at('2029-01-01', '2:28.2', 1); at('2029-01-01', '3:36.9', 0);
  at('2029-12-21', '5:55.1', 0); at('2029-12-21', '7:14.7', 1); at('2030-06-16', '2:20.7', 0); at('2030-06-16', '3:33.4', .508); at('2030-06-16', '4:46.0', 0);
  const m = E.lunar(p, jst('2029-12-21', '6:45.0')); assert.ok(m.mag > .6 && m.mag < .7 && m.moon[0] > -DEG, '東京では、欠けたまま沈む');
  assert.ok(m.axis[0] > m.moon[0], '影は上の側');
  let n = 0; for (let ms = Date.UTC(2026, 11, 1); ms < Date.UTC(2028, 0, 1); ms += 3600000) if (A.moon(ms).illum > 0.997 && E.lunar(p, ms).mag > 0) n++; assert.equal(n, 0, '2027 年は本影に入る月食が無い');
});
test('式の照らし: Meeus の例題 47.a（1992-04-12）と、食の頁の部品が両方の言語で読まれる', () => {
  const m = E.moon(-0.077221081451); assert.ok(Math.abs(((m.lon % 360) + 360) % 360 - 133.162655) < 1e-5 && Math.abs(m.lat + 3.229126) < 1e-5 && Math.abs(m.km - 368409.7) < .1);
  for (const f of ['index.html', 'en/index.html']) { const h = read(f); assert.ok(h.indexOf('old-sky.js') < h.indexOf('eclipse.js') && h.indexOf('eclipse.js') < h.indexOf('/main.js'), f); } assert.ok(read('sw.js').includes("'./eclipse.js'"));
});
