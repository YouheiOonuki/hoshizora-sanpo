'use strict';
// 場所の保存（main.js の setLoc・visit・focusCon）: 自分で選んだ時だけ保存し、図鑑からのリンク（?c=cru など）で移った場所は保存しない
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
/** main.js から、名前の関数の字をそのまま取り出す（行の頭の } まで） */
const pick = (name) => { const m = new RegExp(`^function ${name}\\([\\s\\S]*?^\\}`, 'm').exec(main); return m ? m[0] : ''; };

function world() {
  const saved = {}, tokyo = { id: 'tokyo', lat: 35.68, lon: 139.77 }, sydney = { id: 'sydney', lat: -33.87, lon: 151.2 };
  const c = vm.createContext({ saved, loc: tokyo, radiant: null, PLACES: [tokyo, sydney], KEY: 'hzs_', DEG: Math.PI / 180, anim: 1, lastHud: 1, Math, JSON, Date, lsSet: (k, v) => { saved[k] = v; }, faceDefault() {}, updateLabels() {}, nextLocalHour: () => 0, conAltAz: () => [2, 0], clamp: (x) => x, defaultAlt: () => 0.5, jumpTo() {}, toast() {}, T: () => '', placeName: () => '', conName: () => '', setTimeout() {}, az0: 0, alt0: 0, selected: null, EN: false, kids: false });
  vm.runInContext([pick('setLoc'), pick('visit'), pick('focusCon')].join('\n'), c);
  return c;
}
const cru = { id: 'cru', center: { sinD: Math.sin(-60 * Math.PI / 180) } };

test('日本から見えない星座のリンク: シドニーの空にするが、保存している場所は替えない', () => {
  const c = world(); c.cru = cru;
  try { vm.runInContext('focusCon(cru)', c); } catch { /* 向きを合わせる所の先は、ここでは見ない */ }
  assert.equal(vm.runInContext('loc.id', c), 'sydney');
  assert.deepEqual(c.saved, {});
});
test('自分で選んだ場所は保存する', () => {
  const c = world(); vm.runInContext("setLoc(PLACES[1])", c);
  assert.equal(vm.runInContext('loc.id', c), 'sydney'); assert.deepEqual(c.saved, { hzs_loc: '{"id":"sydney"}' });
});
