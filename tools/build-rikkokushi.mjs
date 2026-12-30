/* 日本後紀〜三代実録の日食のページの、記事の表とベッセル要素（anohi/rikkokushi/kiji.js）を作る。
   使い方: node tools/build-rikkokushi.mjs <記事の表.json> <記事の無い食.json> <NASA の besselian.csv> <出す先.js>
   記事の表は 89 件（書・巻・和暦・干支・西暦・記事の字。Q-2851）。記事の字は『国史大系』の画像と 1 字ずつ照らした物。要素は NASA の日食の表（Five Millennium Catalog of Solar Eclipses）の行をそのまま写す。取りにいかない */
import fs from 'node:fs';
const [REC, GYAKU, CSV, OUT] = process.argv.slice(2), json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const L = fs.readFileSync(CSV, 'utf8').split(/\r?\n/), HD = L[0].replace(/"/g, '').split(',');
const jdn = (iso) => { const [y, m, d] = iso.split('-').map(Number), a = Math.floor((14 - m) / 12), b = y + 4800 - a; return d + Math.floor((153 * (m + 12 * a - 3) + 2) / 5) + 365 * b + Math.floor(b / 4) - 32083; };   // ユリウス暦
const ROWS = L.slice(1).filter((l) => { const y = parseInt(l, 10); return y >= 792 && y <= 887; }).map((l) => { const v = l.replace(/"/g, '').split(','); return Object.fromEntries(HD.map((h, i) => [h, v[i]])); });
function elem(iso) {                                                       // 都の日付から、前後 1 日ほどの内に在る食（840 年は、記事が食の次の日）
  const r = ROWS.find((r) => Math.abs(+r.julian_date - (jdn(iso) - .375)) < 1.1); if (!r) return null; const n = (k) => +r[k], hour = (n('julian_date') - 2440587.5) * 24, t0 = Math.round((hour - n('t0')) / 24) * 24 + n('t0');
  if (Math.abs(t0 - hour) > .75) throw new Error('t0 ' + iso);
  return [t0, ...['dt', 'x0', 'x1', 'x2', 'x3', 'y0', 'y1', 'y2', 'y3', 'd0', 'd1', 'd2', 'mu0', 'mu1', 'l10', 'l11', 'l12', 'l20', 'l21', 'l22', 'tan_f1', 'tan_f2'].map(n)];
}
const S = JSON.stringify, out = [];
for (const r of json(REC)) { const E = r.kind === 'nashi' ? null : elem(r.iso); if (!E && r.kind !== 'nashi') throw new Error('食が無い ' + r.iso); out.push([r.iso, r.book, r.maki, r.wareki, r.kan, r.honbun, E || r.near]); }
for (const r of json(GYAKU)) out.push([r.iso, r.book, 0, '', '', '', elem(r.iso)]);
out.sort((a, b) => a[0] < b[0] ? -1 : 1);
fs.writeFileSync(OUT, `'use strict';
/* 生成物: tools/build-rikkokushi.mjs。西暦（ユリウス暦。都の日付）・書（0 日本後紀 1 続日本後紀 2 日本文徳天皇実録 3 日本三代実録）・巻・和暦・干支・記事の字・食。
   記事の字は『国史大系』第 3〜5 巻（経済雑誌社）の画像と照らした。日本後紀で巻が 0 の 17 件は、本文が失われ、日本紀略に残る記事。和暦が空の 4 件は、都で欠けたのに記事が無い食。
   食は、NASA の日食の表の t0（TD。1970 年からの時間）・ΔT（秒）・ベッセル要素 x4 y4 d3 mu2 l1:3 l2:3 f1 f2。字の時は、その日に食が無く、最も近い食の日付
   Eclipse Predictions by Fred Espenak and Jean Meeus (NASA's GSFC). https://eclipse.gsfc.nasa.gov/SEcat5/SEcatalog.html */
const KIJI = [
${out.map((r) => S(r)).join(',\n')},
];
if (typeof module !== 'undefined') module.exports = KIJI;
`);
console.log(out.length, '件');
