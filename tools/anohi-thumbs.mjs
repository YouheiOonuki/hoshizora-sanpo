/* 一覧と「ほかの句と記録の空」の絵（anohi/e/*.webp、1000×500）を、3 枚のページの絵から作る。
   使い方: node tools/anohi-thumbs.mjs <playwright の在る node_modules のフォルダ>
   絵の描き方を変えた時に回す。道長の絵は、縁の拡大図を外して月と歌だけにする */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(path.join(path.resolve(process.argv[2]), 'x.js'))('playwright'), ROOT = path.join(import.meta.dirname, '..');
const T = { js: 'text/javascript', html: 'text/html; charset=utf-8', css: 'text/css' };
const srv = http.createServer((q, r) => {
  let u = q.url.split('?')[0]; if (u.endsWith('/')) u += 'index.html';
  try {
    let b = fs.readFileSync(path.join(ROOT, u)); if (u === '/anohi/mochizuki/app.js') { const s = b.toString(), t = s.replace('if (show > 0) {', 'if (false) {'); if (s === t) throw new Error('拡大図の行が見つからない'); b = t; }
    r.setHeader('content-type', T[u.split('.').pop()] || 'application/octet-stream'); r.end(b);
  } catch (e) { if (e.code !== 'ENOENT') console.error(e); r.statusCode = 404; r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => srv.once('listening', ok));
const b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage({ viewport: { width: 1000, height: 1200 } });
for (const [name, query, h, y] of [['nanohana', '?d=1774-04-25', 500, 0], ['mochizuki', '', 954, 12], ['meigetsuki', '', 500, 0]]) {
  await p.goto(`http://127.0.0.1:${srv.address().port}/anohi/${name}/${query}`);
  await p.addStyleTag({ content: `.scene{position:fixed !important;left:0;top:0;width:1000px !important;height:${h}px !important;z-index:9;background:#141d3d;}` });
  await p.waitForTimeout(1200);
  const png = await p.screenshot({ clip: { x: 0, y, width: 1000, height: 500 } });
  const web = await p.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = 1000; c.height = 500; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .86).split(',')[1]; }, png.toString('base64'));
  fs.writeFileSync(path.join(ROOT, 'anohi/e', name + '.webp'), Buffer.from(web, 'base64'));
}
await b.close(); srv.close();
