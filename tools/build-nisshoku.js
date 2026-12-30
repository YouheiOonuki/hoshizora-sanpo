'use strict';
/* 六国史の日食の記事 172 件の表（data/nisshoku.json、CC0）を、anohi/ の 3 ページ（日本書紀・続日本紀・日本後紀〜三代実録）の計算から書き出す
 *   node tools/build-nisshoku.js          書き出す
 *   node tools/build-nisshoku.js --check  書き出した結果とファイルが違えば終了コード 1（テストと同じ確認）
 * 頭の形と、生成日（中身が変わった時だけその日にする）の決まりは build-ics.js と同じ */
const fs = require('fs'), path = require('path');
const { stamp } = require('./build-ics.js'), O = require('../old-sky.js');
const N = require('../anohi/nihonshoki/sora.js'), Z = require('../anohi/shokunihongi/sora.js'), R = require('../anohi/rikkokushi/sora.js');
const BASE = 'https://yorozu-craft.com/hoshizora-sanpo/', URL = BASE + 'data/nisshoku.json', FILE = path.join(__dirname, '../data/nisshoku.json');
const RESULT = { mieru: '都で欠けた', kaketa: '都で欠けた', yama: '山に隠れるころ', yoru: '都は夜', hiru: '昼だが欠けない', nashi: '日食がない' };
const f = (v, n) => +v.toFixed(n), iso4 = (s) => s.padStart(10, '0');
/** 都の地方平均時（ユリウス暦）。分が 0 より小さいか 1440 以上なら、前の日・次の日になる */
const local = (iso, min) => O.write(O.read(`${iso4(iso)}T00:00Z`, 0) + Math.round(min) * 60000, 0);

function row(page, r, j, o, book, volume, wareki, kanshi, place) {
  const seen = RESULT[j.kind] === '都で欠けた', none = j.kind === 'nashi';
  return {
    date: iso4(r.iso), book, volume: volume || null, ...(volume ? {} : { lost_volume: true, from: '日本紀略' }), wareki, kanshi: kanshi || null, ...(r.honbun ? { text: r.honbun } : {}),
    capital: place.name, lat: f(place.lat, 4), lon: f(place.lon, 4), result: RESULT[j.kind],
    time: none ? null : local(r.iso, j.at), time_of: none ? null : seen || j.tochi || j.kind === 'yama' ? '都で最大' : '地球の全体で最大',
    magnitude: seen ? f(j.mag, 3) : null, sun_altitude: none ? null : f(o.alt, 1), url: `${BASE}anohi/${page}/?d=${r.iso}`,
  };
}
const rows = () => [
  ...N.L.map((r) => { const j = N.judge(r); return row('nihonshoki', r, j, N.sky(r, j.at), '日本書紀', r.maki, `${r.era}${r.lunar[0]}年${r.lunar[1]}月${r.lunar[2]}日`, null, { name: '飛鳥', ...N.ASUKA }); }),
  ...Z.L.filter((r) => r.maki).map((r) => row('shokunihongi', r, r.j, Z.sky(r, r.j.at), '続日本紀', r.maki, r.wareki, r.kan, r.m0)),
  ...R.L.filter((r) => r.kiji).map((r) => row('rikkokushi', r, r.j, R.sky(r, r.j.at), r.s0.name, r.maki, r.wareki, r.kan, r.m0)),
];
function buildJson(generated) {
  return JSON.stringify({
    title: '六国史の日食の記事172件と、都での見え方',
    license: 'CC0-1.0',
    license_url: 'https://creativecommons.org/publicdomain/zero/1.0/deed.ja',
    publisher: 'yorozu-craft（Youhei Oonuki）',
    credit: "日食の計算: NASA「Five Millennium Catalog of Solar Eclipses」のベッセル要素。Eclipse Predictions by Fred Espenak and Jean Meeus (NASA's GSFC)",
    homepage: BASE + 'anohi/rikkokushi/',
    data_url: URL,
    repository: 'https://github.com/YouheiOonuki/hoshizora-sanpo',
    generated_from: 'anohi/nihonshoki・anohi/shokunihongi・anohi/rikkokushi の計算（tools/build-nisshoku.js で書き出し）',
    checked: '2026-12-30',
    generated,
    source: ['https://eclipse.gsfc.nasa.gov/SEcat5/SEcatalog.html', 'https://www.nao.ac.jp/contents/about/reports/report-naoj/11-34-1.pdf', ...[991092, 991093, 991094, 991095].map((n) => 'https://dl.ndl.go.jp/pid/' + n), 'https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/caldb.cgi'],
    coverage: { from: '0628', to: '0887' },
    note: 'date と time はユリウス暦。time は都の地方平均時。山を計算に入れたのは日本書紀の 693 年 10 月 5 日だけで、ほかは平らな地平線での値。天気は分からない。',
    items: rows(),
  }, null, 2) + '\n';
}
const read = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n') : null), output = () => stamp(buildJson, read());
module.exports = { FILE, rows, read, output };
if (require.main === module) {
  const s = output(), same = s === read();
  if (process.argv.includes('--check')) process.exitCode = same ? 0 : 1; else if (!same) fs.writeFileSync(FILE, s);
  console.log(same ? '同じ' : process.argv.includes('--check') ? '違う' : '書き出した', 'data/nisshoku.json');
}
