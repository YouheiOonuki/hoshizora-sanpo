/* 一覧と「ほかの句と記録の空」の絵（anohi/e/*.webp、1000×500）と、共有の絵（anohi/og/*.jpg、1200×630）を、各ページの絵から作る。
   共有の絵は、各ページは開いた時の日のシェアの画像、一覧は蕪村・道長・明月記の絵を横に並べた物。
   使い方: node tools/anohi-thumbs.mjs <playwright の在る node_modules のフォルダ> [ページの名前 …]（名前を書くと、そのページの分だけ作る）
   絵の描き方を変えた時に回す。道長の絵は、縁の拡大図を外して月と歌だけにする */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(path.join(path.resolve(process.argv[2]), 'x.js'))('playwright'), ROOT = path.join(import.meta.dirname, '..');
const T = { js: 'text/javascript', html: 'text/html; charset=utf-8', css: 'text/css' };
const ONLY = process.argv.slice(3), want = ([n]) => !ONLY.length || ONLY.includes(n);
let plain = true;                                                        // 道長の縁の拡大図を外すか
const srv = http.createServer((q, r) => {
  let u = q.url.split('?')[0]; if (u.endsWith('/')) u += 'index.html';
  try {
    let b = fs.readFileSync(path.join(ROOT, u)); if (plain && u === '/anohi/mochizuki/app.js') { const s = b.toString(), t = s.replace('if (show > 0) {', 'if (false) {'); if (s === t) throw new Error('拡大図の行が見つからない'); b = t; }
    r.setHeader('content-type', T[u.split('.').pop()] || 'application/octet-stream'); r.end(b);
  } catch (e) { if (e.code !== 'ENOENT') console.error(e); r.statusCode = 404; r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => srv.once('listening', ok));
const b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage({ viewport: { width: 1000, height: 1200 } });
for (const [name, query, h, y] of [['nanohana', '?d=1774-04-25', 500, 0], ['mochizuki', '', 954, 12], ['meigetsuki', '', 500, 0], ['saigyo', '', 500, 0], ['sekiheki', '', 500, 0], ['tosa', '?d=20&p=shirahama', 500, 0], ['honnoji', '', 500, 0], ['nihonshoki', '', 500, 0], ['araumi', '', 500, 0], ['shokunihongi', '', 500, 0], ['rikkokushi', '', 500, 0], ['azumakagami', '', 500, 0], ['mizushima', '', 500, 0], ['halley', '', 500, 0]].filter(want)) {
  await p.goto(`http://127.0.0.1:${srv.address().port}/anohi/${name}/${query}`);
  await p.addStyleTag({ content: `.scene{position:fixed !important;left:0;top:0;width:1000px !important;height:${h}px !important;z-index:9;background:#141d3d;}` });
  if (name === 'tosa' || name === 'araumi') await p.evaluate(() => { const e = document.createElement('div'); e.textContent = document.querySelector('.e figcaption, .moto').textContent; e.style.cssText = 'position:absolute;right:12px;top:8px;font-size:15px;color:#f7f4ea;'; document.getElementById('scene').append(e); });   // 標高タイルの出典は絵の中にも置く
  await p.waitForTimeout(1200);
  const png = await p.screenshot({ clip: { x: 0, y, width: 1000, height: 500 } });
  const web = await p.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = 1000; c.height = 500; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .86).split(',')[1]; }, png.toString('base64'));
  fs.writeFileSync(path.join(ROOT, 'anohi/e', name + '.webp'), Buffer.from(web, 'base64'));
}
// 共有の絵
fs.mkdirSync(path.join(ROOT, 'anohi/og'), { recursive: true });
const jpg = (name, url) => fs.writeFileSync(path.join(ROOT, 'anohi/og', name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
const cols = [];
for (const [name, query, h, y] of [['nanohana', '?d=1774-04-25', 500, 0], ['mochizuki', '', 1000, 187], ['meigetsuki', '', 500, 0], ['saigyo'], ['sekiheki'], ['tosa'], ['honnoji'], ['araumi'], ['mizushima']].filter(want)) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }), q = await c.newPage();
  await q.addInitScript(() => { delete Navigator.prototype.canShare; });
  plain = false; await q.goto(`http://127.0.0.1:${srv.address().port}/anohi/${name}/`); await q.waitForTimeout(800); await q.click('#share'); await q.waitForSelector('#card:not([hidden])');
  jpg(name, await q.getAttribute('#card-img', 'src')); await c.close(); plain = true; if (!query && query !== '') continue;
  await p.setViewportSize({ width: 396, height: 1200 }); await p.goto(`http://127.0.0.1:${srv.address().port}/anohi/${name}/${query}`);
  await p.addStyleTag({ content: `.scene{position:fixed !important;left:0;top:0;width:396px !important;height:${h}px !important;z-index:9;background:#141d3d;}` }); await p.waitForTimeout(1200);
  cols.push((await p.screenshot({ clip: { x: 0, y, width: 396, height: 500 } })).toString('base64'));
}
for (const name of ['nihonshoki', 'shokunihongi', 'rikkokushi', 'azumakagami', 'halley'].filter((n) => want([n]))) {   // 日本書紀・続日本紀・日本後紀〜三代実録・吾妻鏡・ハレー彗星のページはシェアの画像を持たないので、開いた時の空に題を付ける
  await p.setViewportSize({ width: 1200, height: 900 }); await p.goto(`http://127.0.0.1:${srv.address().port}/anohi/${name}/`);
  await p.addStyleTag({ content: '.scene{position:fixed !important;left:0;top:0;width:1200px !important;height:530px !important;z-index:9;}' }); await p.waitForTimeout(1200);
  jpg(name, await p.evaluate(async (s) => {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const x = c.getContext('2d'), f = '"BIZ UDPGothic",Meiryo,sans-serif', m = new Image(); m.src = 'data:image/png;base64,' + s; await m.decode();
    x.fillStyle = '#edf1ea'; x.fillRect(0, 0, 1200, 630); x.drawImage(m, 0, 0); x.fillStyle = '#1b2a24'; x.font = `700 42px ${f}`; x.fillText(document.querySelector('h1').textContent, 40, 595); x.textAlign = 'right'; x.font = `400 26px ${f}`; x.fillText('ほしぞらさんぽ', 1160, 593); return c.toDataURL('image/jpeg', .9);
  }, (await p.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 530 } })).toString('base64')));
}
if (!ONLY.length) jpg('ichiran', await p.evaluate(async (L) => {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const x = c.getContext('2d'), f = '"BIZ UDPGothic",Meiryo,sans-serif'; x.fillStyle = '#f4ead3'; x.fillRect(0, 0, 1200, 630);
  for (let i = 0; i < 3; i++) { const m = new Image(); m.src = 'data:image/png;base64,' + L[i]; await m.decode(); x.drawImage(m, i * 402, 0); }
  x.fillStyle = '#2b2723'; x.font = `700 46px ${f}`; x.fillText('古典に書かれた空の再現', 40, 584); x.textAlign = 'right'; x.font = `400 26px ${f}`; x.fillText('ほしぞらさんぽ', 1160, 582); return c.toDataURL('image/jpeg', .9);
}, cols));
await b.close(); srv.close();
