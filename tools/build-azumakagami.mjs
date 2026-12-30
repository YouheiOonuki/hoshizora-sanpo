/* 吾妻鏡の日食・月食のページの、記事の表とベッセル要素（anohi/azumakagami/kiji.js）を作る。
   使い方: node tools/build-azumakagami.mjs <記事の一覧.tsv> <NASA の besselian.csv> <出す先.js>
   記事の一覧は 60 件（Q-2874。番号・和暦・干支・ユリウス暦・天気・区分・2 つの版の原文・版ごとの画像のコマ・記録と計算）。取りにいかない */
import fs from 'node:fs';
const [TSV, CSV, OUT] = process.argv.slice(2), rows = (f, d) => { const L = fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.replace(/"/g, '').split(d)); return L.slice(1).map((v) => Object.fromEntries(L[0].map((h, i) => [h, v[i]]))); };
const jdn = (iso) => { const [y, m, d] = iso.split('-').map(Number), a = Math.floor((14 - m) / 12), b = y + 4800 - a; return d + Math.floor((153 * (m + 12 * a - 3) + 2) / 5) + 365 * b + Math.floor(b / 4) - 32083; };   // ユリウス暦
const ROWS = rows(CSV, ',').filter((r) => +r.year >= 1185 && +r.year <= 1267);
function elem(iso) {
  const r = ROWS.find((r) => Math.abs(+r.julian_date - (jdn(iso) - .375)) < 1.1); if (!r) throw new Error('食が無い ' + iso); const n = (k) => +r[k], hour = (n('julian_date') - 2440587.5) * 24, t0 = Math.round((hour - n('t0')) / 24) * 24 + n('t0');
  if (Math.abs(t0 - hour) > .75) throw new Error('t0 ' + iso);
  return [t0, ...['dt', 'x0', 'x1', 'x2', 'x3', 'y0', 'y1', 'y2', 'y3', 'd0', 'd1', 'd2', 'mu0', 'mu1', 'l10', 'l11', 'l12', 'l20', 'l21', 'l22', 'tan_f1', 'tan_f2'].map(n)];
}
/* 食の夜か日が、記事の日と違う件。前後の日の記事 5 件のうち 4 件と、次の夜の月食（25・39）、月の字を 1 つ直すと当たる月食（27・48。湯浅 2010） */
const SHOKU = { S11: '1231-10-27', S14: '1237-12-19', S15: '1237-12-19', S17: '1246-01-19', M25: '1204-10-10', M27: '1210-12-02', M39: '1229-12-02', M48: '1240-11-01' };
/* 食分 0.3 以上で、記事の見つからない日食（Q-2867。吾妻鏡に記事の無い 10 年を除く） */
const NAI = ['1189-02-17', '1195-04-12', '1199-07-25', '1203-05-13', '1212-05-03', '1217-08-04', '1218-07-24', '1221-05-23', '1222-05-13', '1243-03-22', '1260-04-12'];
/* 空の絵に大きく書く字。原文の中の並び（読点と割注のかっこは飛ばす） */
const DAI = { S1: '日蝕不見', S2: '日蝕正見', S3: '日蝕不正見', S4: '日蝕正現', S5: '日蝕不正現', S6: '日輪無虧', S7: '可有日蝕', S8: '日蝕正見', S9: '日蝕不正現', S10: '日蝕不現', S11: '蝕御祈', S12: '可有日蝕', S13: '日蝕不正現', S14: '蝕御祈', S15: '日月蝕', S16: '日蝕現', S17: '日蝕事', S18: '蝕不正現', S19: '日蝕不正見', S20: '日蝕不正見', S21: '蝕不見', S22: '日蝕不正見', S追: '日三分正現',
  M23: '月蝕', M24: '月蝕', M25: '月蝕', M26: '月蝕十分正見', M27: '月蝕正見', M28: '七分正見', M29: '月蝕正見', M30: '皆既正見', M31: '月蝕不見', M32: '月蝕不正見', M33: '月蝕不正現', M34: '月蝕正現', M35: '月蝕不正見', M36: '正見皆虧', M37: '月蝕正現', M38: '月蝕正現', M39: '月蝕皆既', M40: '不現', M41: '月蝕不正現', M42: '月蝕', M43: '月蝕不正現', M45: '月蝕不現', M46: '月蝕不正現', M47: '皆虧正現', M48: '月蝕正現', M49: '月蝕正現', M51: '細雨頻降', M52: '月蝕正現', M53: '月蝕正見', M54: '月蝕正見', M56: '月蝕不現', M57: '度度出現', M58: '月蝕不正見', M59: '月蝕正見', M60: '月蝕不正見', M61: '月蝕不現', M62: '月蝕正見' };
const HAN = ['S3', 'S4', 'S5', 'S7', 'S20', 'S追', 'M29', 'M30', 'M32', 'M51'];     // 版で字が違う 9 件と、吉川本の引用が途中までの月食 51。国史大系の字も並べる
const out = rows(TSV, '\t').map((r) => {
  const id = r['番号'], sun = id[0] === 'S', iso = r['ユリウス暦'], e = SHOKU[id] || iso, yoshi = !['M23', 'M24'].includes(id), text = yoshi ? r['原文_吉川本（国書刊行会1915）'] : r['原文_国史大系（経済雑誌社）'], url = Object.entries(r).filter(([k, v]) => /^https:\/\/dl\.ndl\.go\.jp\/pid\//.test(v)).map(([, v]) => v), koma = url[url.length - 1];
  if (!text.replace(/[、。〈〉]/g, '').includes(DAI[id])) throw new Error('字が無い ' + id); if (!koma || koma.includes('/9911') === yoshi) throw new Error('コマ ' + id + koma);
  return [id, r['和暦'], r['干支（本文）'].replace(/^（.*/, ''), iso, r['天気'], r['区分'], text, HAN.includes(id) ? r['原文_国史大系（経済雑誌社）'] : '', koma.replace('https://dl.ndl.go.jp/pid/', ''), DAI[id], r['記録と計算'], sun ? (id === 'S20' ? null : elem(e)) : null, e === iso ? '' : e];
});
if (out.length !== 60) throw new Error(out.length + ' 件'); const S = JSON.stringify;
fs.writeFileSync(OUT, `'use strict';
/* 生成物: tools/build-azumakagami.mjs。番号（S 日食・M 月食。湯浅 2007・2010 の番号。S追 は建長 4 年 2 月 1 日で、数に入れない）・和暦・干支・西暦（ユリウス暦）・天気の字・見えたかの区分・原文・国史大系の原文（版で字が違う 9 件と、月食 51 だけ）・画像のコマ（国立国会図書館デジタルコレクションの pid/巻/コマ）・絵に書く字・記録と計算・日食のベッセル要素・食の日（記事の日と違う時だけ）。
   原文は『吾妻鏡 吉川本』（国書刊行会、1915 年）の画像と照らした。月食 23・24 だけ『国史大系』第 4 巻。
   要素は、NASA の日食の表の t0（TD。1970 年からの時間）・ΔT（秒）・x4 y4 d3 mu2 l1:3 l2:3 f1 f2。月食は計算で出すので、要素を持たない
   Eclipse Predictions by Fred Espenak and Jean Meeus (NASA's GSFC). https://eclipse.gsfc.nasa.gov/SEcat5/SEcatalog.html */
const KIJI = [
${out.map((r) => S(r)).join(',\n')},
];
/* 食分 0.3 以上で、記事の見つからない日食 */
const NAI = [
${NAI.map((d) => S([d, elem(d)])).join(',\n')},
];
if (typeof module !== 'undefined') module.exports = { KIJI, NAI };
`);
console.log(out.length, '件と、記事の無い', NAI.length, '件');
