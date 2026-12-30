'use strict';
/* 画面。計算は sora.js、空と天の川の絵は ginga.js、海と町の絵は umi.js、陸の稜線は riku.js、句の字は ku.js。保存はしない。場所・日・時刻は URL の ?p=&d=&t= */
(function () {
  const S = window.AnohiAraumi, { paint, smooth } = window.AnohiGinga, { front } = window.AnohiUmi, muki = window.AnohiMuki, $ = (id) => document.getElementById(id), RAD = Math.PI / 180;
  const scene = $('scene'), cv = $('paint'), still = matchMedia('(prefers-reduced-motion: reduce)'), FONT = getComputedStyle(document.body).fontFamily;
  const JI = '#f2f3ec', KIN = '#f0cd86', AO = '#b9d9f7', BACK = 'rgba(5,13,26,.82)', CREDIT = '地理院タイル（標高タイル（基盤地図情報数値標高モデル））を加工して作成';
  let { p, d, t } = S.parse(new URLSearchParams(location.search)), want = t, raf = 0, movie = 0;
  const HOME = { izumozaki: 343, naoetsu: 5, takada: 5 }; let c = HOME[p.id];      // c = 絵の真ん中の方位

  /* ---- 陸。佐渡は形をそのままに高さを大きく、ほかの陸は低い所ほど大きく描く ---- */
  const TALL = { izumozaki: 8, naoetsu: 20, takada: 20 }, open = (v) => v.flatMap((n) => (Array.isArray(n) ? Array(n[0]).fill(0) : [n / 100])), LAND = {};
  /** 稜線を、左右 n 個の値でならす（標高のマスの段を消す）。陸の無い所は 0 のまま */
  const soft = (v, n) => v.map((h, i) => { if (!h) return 0; let a = 0, b = 0; for (let k = -n; k <= n; k++) { const q = v[(i + k + v.length) % v.length], g = n + 1 - Math.abs(k); if (q) { a += q * g; b += g; } } return a / b; });
  /** 陸の端の切り立ちを、n 個ぶんでなだらかにする */
  const taper = (v, n) => v.map((h, i) => { let k = 1; while (k < n && v[(i + k) % v.length] && v[(i - k + v.length) % v.length]) k++; return h * Math.sqrt(k / n); });
  for (const k in RIKU) { const o = LAND[k] = { sado: soft(open(RIKU[k].sado), k === 'izumozaki' ? 1 : 4).map((h) => h * TALL[k]) }; for (const [n, z] of [['far', 1], ['near', 7]]) o[n] = taper(soft(open(RIKU[k][n]).map((h) => (h <= .7 ? h * 8 : 5.6 * (1 + .5 * Math.log(h / .7)))), z), z * 2); }
  const SEA = { izumozaki: [308, 86], naoetsu: [345, 82] };             // 手前に海を描く向きと、左右の幅。その外は浜

  const STARS = []; for (let i = 0; i < CATALOG.length; i += 4) STARS.push({ v: S.star(CATALOG[i] / 1000, CATALOG[i + 1] / 100), mag: CATALOG[i + 2] / 100, bv: CATALOG[i + 3] / 100 });
  const GRAIN = []; { let a = 20260 >>> 0; const r = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; for (let i = 0; i < 2600; i++) { const l = r() * 6.2832, b = (r() + r() + r() - 1.5) * .2, z = Math.cos(b); GRAIN.push([z * Math.cos(l), z * Math.sin(l), Math.sin(b), r()]); } }      // 帯の中の細かい星。絵
  const LINES = [['uma', '北斗七星', 4], ['cas', 'カシオペヤ座', 2]].map(([id, name, at]) => { const q = CONS.find((o) => o.id === id); return { name, at, v: q.ss.map((s) => S.star(s[0], s[1])), ln: q.ln }; });
  const NAMES = [['北極星', 2.530, 89.264], ['織姫（ベガ）', 18.616, 38.784], ['彦星（アルタイル）', 19.846, 8.868]].map(([n, h, e]) => ({ n, v: S.star(h, e) }));
  const tint = (bv) => (bv < .1 ? '#cfe0ff' : bv < .5 ? '#f3f6ff' : bv < 1 ? '#fff3dc' : '#ffdcb4');

  function size(w, h) { const sea = Math.round(h * (w < 560 ? .3 : .27)), hy = h - sea; return { w, h, sea, hy, small: w < 560, unit: Math.min(hy / 1.95, w / 3.7) }; }
  /** 立体射影。地平線がまっすぐで、星の並びの形が変わらない。v = 北・東・上 */
  function eye(G, c) {
    const C = Math.cos(c * RAD), Q = Math.sin(c * RAD), cam = (v) => [v[0] * C + v[1] * Q, v[1] * C - v[0] * Q, v[2]];
    const put = (v) => { const [f, r, u] = cam(v); if (f < -.93) return null; const k = 2 / (1 + f) * G.unit; return { x: G.w / 2 + r * k, y: G.hy - u * k, u }; }; return { cam, put, at: (alt, az) => put(S.vec(alt, az)) };
  }
  function say(x, s, px, py, sz, al, col, w) { x.font = `${w || 700} ${sz}px ${FONT}`; x.textAlign = al; x.strokeStyle = BACK; x.lineWidth = 3.5; x.lineJoin = 'round'; x.strokeText(s, px, py); x.fillStyle = col; x.fillText(s, px, py); }

  function draw(x, w, h, dpr, c) {
    const G = size(w, h), E = eye(G, c), s = S.sky(p, d, t), F = s.F, { hy, unit, small } = G, SZ = small ? 13 : 15, box = [], M = F.map(E.cam), sun = E.cam(S.vec(s.sun.alt, s.sun.az)), moon = E.cam(S.vec(s.moon.alt, s.moon.az));
    const wide = (q, z) => { x.font = `700 ${z}px ${FONT}`; return x.measureText(q).width; }, free = (b) => b.x > 4 && b.x + b.w < w - 4 && b.y > 4 && (b.y > hy || b.y + b.h < hy - 8) && !box.some((o) => o.x < b.x + b.w && b.x < o.x + o.w && o.y < b.y + b.h && b.y < o.y + o.h);
    /** 字を、重ならない所が在る時だけ置く。at = 候補の [左, 下の線] */
    const lay = (q, z, col, at) => { const W = wide(q, z); for (const [a, b] of at) { const o = { x: a, y: b - z, w: W, h: z * 1.3 }; if (free({ x: a - 5, y: o.y, w: W + 10, h: o.h })) { box.push(o); say(x, q, a, b, z, 'left', col); return o; } } return null; };
    x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip();
    const k = small ? 1.5 : 2, sky = paint(w, h, unit, hy, k, M, sun, s.sun.alt, moon, s.moon.alt, s.moon.illum); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(sky.cv, 0, 0, sky.cw * k, sky.ch * k);

    // 句。左の上
    const z = Math.min(hy * .82 / 742, small ? .26 : .5), cols = [KU[0], KU[1], KU[2], KU[3]], x0 = small ? 14 : 30, y0 = small ? 16 : 28; box.push({ x: 0, y: 0, w: x0 + 466 * z + 8, h: y0 + 742 * z + 4 });
    // 星
    const vis = 1 - smooth(-11, -3, s.sun.alt), faint = 1 - smooth(-15, -8, s.sun.alt) * .9, to = (v) => E.put([0, 1, 2].map((i) => v[0] * F[0][i] + v[1] * F[1][i] + v[2] * F[2][i]));
    if (vis > .02) {
      x.strokeStyle = `rgba(205,224,240,${.3 * vis})`; x.lineWidth = 1; const L = LINES.map((o) => o.v.map(to)); LINES.forEach((o, i) => { for (const [a, b] of o.ln) { const A = L[i][a], B = L[i][b]; if (A && B && A.u > 0 && B.u > 0 && Math.abs(A.x - B.x) < w) { x.beginPath(); x.moveTo(A.x, A.y); x.lineTo(B.x, B.y); x.stroke(); } } });
      if (faint > .2) { x.fillStyle = '#dce8fa'; for (const v of GRAIN) { const q = to(v); if (!q || q.u < .03 || q.x < 0 || q.x > w || q.y < 0) continue; x.globalAlpha = faint * (.14 + .42 * v[3] * v[3]); const e = small ? .8 : .95 + .4 * v[3]; x.fillRect(q.x, q.y, e, e); } x.globalAlpha = 1; }
      for (const o of STARS) { const q = to(o.v); if (!q || q.u < 0 || q.x < -4 || q.x > w + 4 || q.y < -4) continue; const m = o.mag, low = Math.min(1, .3 + q.u * 5), r = Math.max(.42, (small ? 1.75 : 2.2) - m * .36), a = Math.min(1, (m > 3.5 ? .85 - (m - 3.5) * .24 : 1)) * low * (m > 2.5 ? vis * faint : vis); x.globalAlpha = a; x.fillStyle = tint(o.bv);
        if (m < 1.6) { const g = x.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 5); g.addColorStop(0, 'rgba(220,234,255,.5)'); g.addColorStop(1, 'rgba(220,234,255,0)'); x.fillStyle = g; x.fillRect(q.x - r * 5, q.y - r * 5, r * 10, r * 10); x.fillStyle = tint(o.bv); } x.beginPath(); x.arc(q.x, q.y, r, 0, 7); x.fill(); }
      x.globalAlpha = 1;
    }
    // 中心の線
    const line = []; for (let l = 0; l <= 360; l += 1.5) { const o = S.band(F, l), q = E.at(o.alt, o.az); line.push(q && o.alt > 0 ? Object.assign(q, { alt: o.alt }) : null); }
    x.setLineDash([1.5, 6]); x.lineCap = 'round'; x.strokeStyle = 'rgba(214,234,252,.8)'; x.lineWidth = 1.6; x.beginPath(); let pen = false; for (const q of line) { if (!q) { pen = false; continue; } if (pen) x.lineTo(q.x, q.y); else x.moveTo(q.x, q.y); pen = true; } x.stroke(); x.setLineDash([]);
    // 月。大きさは実際より大きい
    const mr = small ? 8 : 11, mp = s.moon.alt > -1.5 ? E.at(s.moon.alt, s.moon.az) : null;
    if (mp && mp.x > -20 && mp.x < w + 20) { x.save(); x.translate(mp.x, mp.y); x.fillStyle = 'rgba(70,86,104,.9)'; x.beginPath(); x.arc(0, 0, mr, 0, 7); x.fill(); x.rotate(muki(s.moon, s.sun) * RAD); const e = mr * (1 - 2 * s.moon.illum); x.beginPath(); x.arc(0, 0, mr, -Math.PI / 2, Math.PI / 2); x.ellipse(0, 0, Math.abs(e), mr, 0, Math.PI / 2, -Math.PI / 2, e > 0); x.closePath(); x.fillStyle = '#fff6dc'; x.fill(); x.restore(); box.push({ x: mp.x - mr - 2, y: mp.y - mr - 2, w: mr * 2 + 4, h: mr * 2 + 4 }); }

    // 手前
    const isSea = p.id !== 'takada', pic = front(isSea ? 'umi' : 'takada', w, h, hy, dpr); x.drawImage(pic, 0, hy, w, h - hy);
    const f0 = E.at(0, s.north), dusk = Math.pow(Math.max(0, Math.min(1, (s.sun.alt + 16) / 16)), 1.5);
    if (isSea) {
      if (mp && s.moon.alt > 0 && Math.abs(S.turn(s.moon.az - c)) < 85) { const g = x.createLinearGradient(0, hy, 0, h); g.addColorStop(0, `rgba(255,244,214,${.3 + .3 * s.moon.illum})`); g.addColorStop(1, 'rgba(255,244,214,0)'); x.fillStyle = g; let a = 1; for (let n = 0; n < 90; n++) { a = (a * 1664525 + 1013904223) >>> 0; const q = (a % 997) / 997, u = ((a >>> 10) % 991) / 991 - .5; x.fillRect(mp.x + u * (10 + 60 * q) - 6, hy + 2 + q * G.sea * .8, 6 + 12 * q, 1 + q); } }
      if (f0) { const g = x.createRadialGradient(f0.x, hy, 0, f0.x, hy, unit * .5); const a = .2 * (1 - smooth(-14, -7, s.sun.alt)); g.addColorStop(0, `rgba(170,205,235,${a})`); g.addColorStop(1, 'rgba(170,205,235,0)'); x.fillStyle = g; x.fillRect(f0.x - unit * .5, hy, unit, Math.min(G.sea, unit * .5)); }
    }
    if (dusk > .01) { const q = E.at(0, s.sun.az), g = x.createLinearGradient(0, hy, 0, h); g.addColorStop(0, `rgba(160,140,150,${.42 * dusk})`); g.addColorStop(1, `rgba(90,110,140,${.22 * dusk})`); x.fillStyle = g; x.fillRect(0, hy, w, h - hy); if (q) { const e = x.createRadialGradient(q.x, hy, 0, q.x, hy, unit * 1.4); e.addColorStop(0, `rgba(255,170,100,${.4 * dusk})`); e.addColorStop(1, 'rgba(255,170,100,0)'); x.fillStyle = e; x.fillRect(0, hy, w, h - hy); } }

    // 陸
    const R = LAND[p.id], ridge = (v, col, edge) => {
      let on = null; const flush = () => { if (!on || on.length < 2) { on = null; return; } x.beginPath(); x.moveTo(on[0].x, hy + 1); for (const q of on) x.lineTo(q.x, q.y); x.lineTo(on[on.length - 1].x, hy + 1); x.closePath(); x.fillStyle = col; x.fill(); x.beginPath(); on.forEach((q, i) => (i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y))); x.strokeStyle = edge; x.lineWidth = 1; x.stroke(); on = null; };
      for (let a = -150; a <= 150; a += .5) { const az = Math.round((c + a) * 2) / 2, i = ((az * 2) % 720 + 720) % 720, q = v[i] > 0 ? E.at(v[i], az) : null; if (q) { if (!on) on = [Object.assign({}, q, { y: hy + 1 })]; on.push(q); } else flush(); } flush();
    };
    ridge(R.far, '#28495f', 'rgba(170,205,225,.2)'); const top = Math.max(...R.sado), gy = x.createLinearGradient(0, hy - top * RAD * unit, 0, hy); gy.addColorStop(0, '#0a1929'); gy.addColorStop(1, '#17324a'); ridge(R.sado, gy, 'rgba(240,205,134,.75)'); ridge(R.near, '#0a1622', 'rgba(150,190,210,.22)');
    if (isSea) {                                                         // 浜。海の幅の外で、手前へ広がる
      const [m, half] = SEA[p.id]; for (const sg of [-1, 1]) {
        const pts = []; for (let a = half - 4; a < half + 60; a += .5) { const q = Math.abs(S.turn(m + sg * a - c)) < 140 ? E.at(0, m + sg * a) : null, e = Math.max(0, a - half); if (q) pts.push({ x: q.x, y: hy + 1 + G.sea * (Math.pow(Math.min(1.3, e / 34), 1.25) + .012 * Math.sin(a * 2.1) + .02 * Math.sin(a * .73)) }); }
        if (pts.length < 2) continue; const go = (dy) => { x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q.x, Math.max(hy, q.y + dy)) : x.moveTo(q.x, Math.max(hy, q.y + dy)))); }, X = pts[pts.length - 1].x + (pts[pts.length - 1].x > pts[0].x ? w : -w);
        for (const [dy, a, lw] of [[7, .16, 9], [3, .5, 2.5]]) { go(dy); x.strokeStyle = `rgba(222,236,239,${a})`; x.lineWidth = small ? lw * .6 : lw; x.lineJoin = 'round'; x.stroke(); }
        go(0); x.lineTo(X, h * 1.4); x.lineTo(X, hy - 1); x.lineTo(pts[0].x, hy - 1); x.closePath(); const g = x.createLinearGradient(0, hy, 0, h); g.addColorStop(0, '#0d1c2a'); g.addColorStop(1, '#0a1420'); x.fillStyle = g; x.fill();
      }
    }
    x.fillStyle = 'rgba(196,220,232,.35)'; x.fillRect(0, hy - .5, w, 1);

    // 地平線の下の字。佐渡の方位の幅、天の川が地平線と交わる所、方角
    const [a0, a1] = p.sado, A = E.at(0, a0), B = E.at(0, a1), row = hy + (small ? 25 : 30), row2 = row + SZ + (small ? 8 : 10);
    for (const az of [s.north, s.south]) { const q = E.at(0, az); if (!q || q.x < 8 || q.x > w - 8) continue; x.fillStyle = AO; x.strokeStyle = BACK; x.lineWidth = 2; x.beginPath(); x.moveTo(q.x, hy + 1); x.lineTo(q.x + 6, hy + 12); x.lineTo(q.x - 6, hy + 12); x.closePath(); x.stroke(); x.fill(); const n = `天の川 ${Math.round(az) % 360}°`, W = wide(n, SZ); lay(n, SZ, AO, [[q.x - 6, row], [Math.min(w - W - 6, q.x - W / 2), row], [q.x - W + 6, row]]); }
    if (A && B && B.x > 0 && A.x < w) { x.strokeStyle = BACK; x.lineWidth = 6; const u = () => { x.beginPath(); x.moveTo(A.x, hy + 3); x.lineTo(A.x, hy + 9); x.lineTo(B.x, hy + 9); x.lineTo(B.x, hy + 3); x.stroke(); }; u(); x.strokeStyle = KIN; x.lineWidth = 2.4; u(); const n = `佐渡 ${S.mod(Math.round(a0))}〜${S.mod(Math.round(a1))}°`, W = wide(n, SZ + 1), m = Math.max(6, Math.min(w - W - 6, (A.x + B.x) / 2 - W / 2)); lay(n, SZ + 1, KIN, [[m, row], [m, row2], [m, row2 + SZ + 6]]); }
    for (let az = 0; az < 360; az += 45) { const q = E.at(0, az), n = S.dir(az), W = wide(n, SZ); if (!q || Math.abs(S.turn(az - c)) > 125) continue; x.fillStyle = 'rgba(242,243,236,.8)'; x.fillRect(q.x - .5, hy, 1, 5); lay(n, SZ, JI, [[q.x - W / 2, row], [q.x - W / 2, row2]]); }

    // 空の字
    const tn = '天の川', tw = wide(tn, SZ + 3), pt = line.filter((q) => q && q.alt > 9 && q.x > 10 && q.x < w - 10 && q.y > 30).sort((a, b) => Math.abs(a.y - hy * .52) - Math.abs(b.y - hy * .52)), gap = unit * .2; lay(tn, SZ + 3, AO, pt.flatMap((q) => [[q.x + gap, q.y], [q.x - gap - tw, q.y], [q.x - tw / 2, q.y - gap]]));
    if (mp) lay('月', SZ, '#ffeec2', [[mp.x + mr + 5, mp.y + 5], [mp.x - mr - 5 - SZ, mp.y + 5], [mp.x - SZ / 2, mp.y - mr - 6]]);
    if (vis > .4) { for (const o of NAMES) { const q = to(o.v); if (q && q.u > .03) { const W = wide(o.n, SZ); lay(o.n, SZ, JI, [[q.x + 7, q.y + 5], [q.x - 7 - W, q.y + 5]]); } } for (const o of LINES) { const q = to(o.v[o.at]); if (q && q.u > .05) { const W = wide(o.name, SZ - (small ? 0 : 1)); lay(o.name, SZ - (small ? 0 : 1), 'rgba(214,228,240,.92)', [[q.x + 12, q.y - 8], [q.x + 14, q.y + 20], [q.x - W - 12, q.y - 8], [q.x - W - 12, q.y + 22], [q.x - W / 2, q.y + 34]]); } } }
    cols.forEach((q, n) => { const e = n === 3 ? .72 : 1; x.save(); x.translate(x0 + (3 - n) * 122 * z + (n === 3 ? 14 * z : 0), y0 + (n === 3 ? 742 * z - 212 * z * e : 0)); x.scale(z * e, z * e); x.shadowColor = 'rgba(4,10,22,.9)'; x.shadowBlur = 7 * dpr; x.fillStyle = JI; x.fill(new Path2D(q.d)); x.restore(); });
    x.restore(); return s;
  }

  /* ---- 空全体の図。中心が頭の上、外の円が地平線。向きは地図と同じ（上が北、右が東） ---- */
  const disc = $('zen'), NS = 'http://www.w3.org/2000/svg', el = (tag, at, text) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); if (text != null) e.textContent = text; disc.append(e); return e; };
  function zen(s) {
    const R = 82, at = (alt, az, r = R) => { const q = r * Math.tan((90 - alt) / 2 * RAD); return [(q * Math.sin(az * RAD)).toFixed(1), (-q * Math.cos(az * RAD)).toFixed(1)]; }, on = (r, az) => [(r * Math.sin(az * RAD)).toFixed(1), (-r * Math.cos(az * RAD)).toFixed(1)]; disc.textContent = '';
    el('circle', { r: R, class: 'ten' }); el('circle', { r: R * Math.tan(30 * RAD), class: 'taka' }); el('circle', { r: R * Math.tan(15 * RAD), class: 'taka' });
    const [a, b] = p.sado; el('path', { d: `M0 0L${on(R, a)}A${R} ${R} 0 0 1 ${on(R, b)}Z`, class: 'ougi' }); el('path', { d: `M${on(R + 3, a)}A${R + 3} ${R + 3} 0 0 1 ${on(R + 3, b)}`, class: 'sado' });
    const L = []; for (let l = 0; l <= 720; l += 3) { const o = S.band(s.F, l); if (o.alt >= -.5) L.push(at(Math.max(0, o.alt), o.az)); else if (L.length > 30) break; else L.length = 0; }
    const w = 'M' + L.join('L'); el('path', { d: w, class: 'obi' }); el('path', { d: w, class: 'sen' });
    if (s.moon.alt > 0) { const [cx, cy] = at(s.moon.alt, s.moon.az); el('circle', { cx, cy, r: 4.5, class: 'tsuki' }); el('text', { x: +cx + 7, y: +cy + 5 }, '月'); }
    for (const [n, az] of [['北', 0], ['東', 90], ['南', 180], ['西', 270]]) { const [x, y] = on(R + 14, az); el('text', { x, y: +y + 5, 'text-anchor': 'middle', class: 'hou' }, n); } const mid = (a + b) / 2, [sx, sy] = on(R * .66, mid); el('text', { x: sx, y: +sy + 5, 'text-anchor': 'middle', class: 'ji' }, '佐渡');
    disc.setAttribute('aria-label', `真上から見た空。天の川は方向${Math.round(s.north) % 360}°から${Math.round(s.south) % 360}°へ`);
  }

  /* ---- 画面 ---- */
  let ctx = null, dpr = 1, W = 0, H = 0;
  function fit() { const w = scene.clientWidth, h = scene.clientHeight; if (!w || (w === W && h === H)) return; W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr; ctx = cv.getContext('2d'); ctx.scale(dpr, dpr); show(); }
  const time = $('time'), day = $('day');
  /** 日付のつまみの印。場所か時刻が替わった時だけ計算する（日を動かしても、計算も描き直しもしない） */
  const lows = $('low'), lowT = $('low-t'); let lowKey = '', lowNow = [], lowW = 0;
  function marks(at) {
    const k = p.id + at; if (k === lowKey) return; lowKey = k; lowNow = S.lowDays(p, at); lows.style.visibility = lowNow.length ? '' : 'hidden'; for (const i of lows.querySelectorAll('i')) i.remove(); if (!lowNow.length) return;
    const x = (n) => `(13px + (100% - 26px) * ${(Math.max(0, Math.min(S.N - 1, n)) / (S.N - 1)).toFixed(5)})`;
    for (const [a, b] of lowNow) { const i = document.createElement('i'); i.style.left = `calc${x(a - .5)}`; i.style.width = `calc((100% - 26px) * ${((Math.min(S.N - 1, b + .5) - Math.max(0, a - .5)) / (S.N - 1)).toFixed(5)})`; lows.append(i); }
    const [a, b] = lowNow.reduce((m, q) => (q[1] - q[0] > m[1] - m[0] ? q : m)), w = lowW || (lowW = lowT.offsetWidth); lowT.style.left = `clamp(0px, calc(${x((a + b) / 2)} - ${w / 2}px), calc(100% - ${w}px))`;
  }
  const isLow = (n) => lowNow.some(([a, b]) => n >= a && n <= b);
  lowT.textContent = '天の川が佐渡の方向の低い空を通る日';
  /** 曾良の旅日記の、その泊まりの日の天気 */
  const TENKI = { izumozaki: '快晴。夜中、雨強降', naoetsu: '雨不止。昼、少之内、雨止。夜中、風雨甚', takada: '雨止' };
  function text() {
    const w = S.words(p, d, t), [a, b] = S.range(p, d), pre = d === p.day; $('date').textContent = `${p.name}　${w.time}`; $('west').textContent = w.day + (w.lunar ? `（${w.lunar}）` : ''); $('ans').textContent = w.ans; $('sado').textContent = w.sado; $('tsuki').textContent = w.moon; $('foot').textContent = w.foot; $('top').textContent = w.top;
    $('nikki').textContent = pre ? `曾良の旅日記、この日の天気: 「${TENKI[p.id]}」` : ''; cv.setAttribute('aria-label', `${p.name}、${w.day}、${w.time}。${w.ans}${w.sado}`);
    time.min = a; time.max = b; time.value = t; time.setAttribute('aria-valuetext', w.time); marks(want); day.value = d; day.setAttribute('aria-valuetext', w.day + (isLow(d) ? '、' + lowT.textContent : '')); $('v-time').textContent = w.time; $('v-day').textContent = w.day.slice(5); $('sun0').textContent = `日の入り ${S.clock(a).slice(2)}`; $('sun1').textContent = `日の出 ${S.clock(b).slice(2)}`;
    const at = (m) => (m - a) / (b - a) * 100, hrs = $('hours'); hrs.textContent = ''; for (let h = Math.ceil(a / 60); h * 60 <= b; h++) { const i = document.createElement('i'), n = h % 24, l = at(h * 60); i.style.left = `calc(13px + (100% - 26px) * ${l / 100})`; if (h % 3 === 0 && l > 3 && l < 97) i.textContent = n + '時'; hrs.append(i); }
    time.style.setProperty('--dusk', at(a + 80) + '%'); time.style.setProperty('--dawn', at(b - 80) + '%');
    for (const q of document.querySelectorAll('[data-place]')) q.setAttribute('aria-pressed', String(q.dataset.place === p.id && pre)); $('prev').disabled = d <= 0; $('next').disabled = d >= S.N - 1; SoraLink.set('araumi', S.query(p, d, t), S, p, d, t);
  }
  function show() { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (ctx) zen(draw(ctx, W, H, dpr, c)); }); }
  function go(o) {
    const u = c; if (o.p) { p = o.p; } if (o.d != null) d = Math.max(0, Math.min(S.N - 1, o.d)); if (o.t != null) want = o.t; const [a, b] = S.range(p, d); t = Math.max(a, Math.min(b, want)); $('msg').textContent = ''; $('card').hidden = true; text();
    try { history.replaceState(null, '', location.pathname + S.query(p, d, t)); } catch (e) { /* 枠の中で開いた時 */ } if (o.p) turnTo(u, HOME[p.id]); else show(); if (window.yzUsed) window.yzUsed();
  }
  /** 絵の向きを、なめらかに回す */
  let spin = 0;
  function turnTo(a, b) { cancelAnimationFrame(spin); const D = S.turn(b - a), t0 = performance.now(); if (still.matches || Math.abs(D) < .5) { c = b; show(); return; } (function f(now) { const u = Math.min(1, Math.max(0, (now - t0) / 700)), e = u * u * (3 - 2 * u); c = a + D * e; show(); if (u < 1) spin = requestAnimationFrame(f); else c = b; })(t0); }
  function stop() { if (!movie) return; cancelAnimationFrame(movie); movie = 0; $('play').textContent = '一晩を再生'; go({ t: Math.round(t) }); }
  $('play').addEventListener('click', () => {
    if (movie) { stop(); return; } const [a, b] = S.range(p, d), from = t >= b - 5 ? a : t, t0 = performance.now(), T = 14000 * (b - from) / (b - a); $('play').textContent = '止める';
    movie = requestAnimationFrame(function f(now) { const u = Math.min(1, Math.max(0, (now - t0) / T)); t = from + (b - from) * u; draw(ctx, W, H, dpr, c); const n = Math.round(t); marks(n); zen(S.sky(p, d, t)); time.value = n; $('v-time').textContent = S.clock(n); if (u < 1) movie = requestAnimationFrame(f); else { t = b; stop(); } if (movie === 0) t = Math.round(t); });
  });
  time.addEventListener('input', () => { const v = +time.value; stop(); go({ t: v }); }); day.addEventListener('input', () => { const v = +day.value; stop(); go({ d: v }); });
  for (const r of [time, day]) { r.addEventListener('focus', () => $('live').setAttribute('aria-live', 'off')); r.addEventListener('blur', () => $('live').setAttribute('aria-live', 'polite')); }      // つまみを動かしている間は、読み上げを二重にしない
  $('prev').addEventListener('click', () => { stop(); go({ d: d - 1 }); }); $('next').addEventListener('click', () => { stop(); go({ d: d + 1 }); });
  for (const b of document.querySelectorAll('[data-place]')) b.addEventListener('click', () => { stop(); const q = S.PLACES[b.dataset.place]; go({ p: q, d: q.day, t: want }); });
  // 絵を横になぞると、見る向きが変わる
  let hold = null; scene.addEventListener('pointerdown', (e) => { if (e.button) return; cancelAnimationFrame(spin); hold = { x: e.clientX, c }; scene.setPointerCapture(e.pointerId); }); scene.addEventListener('pointermove', (e) => { if (!hold) return; c = S.mod(hold.c - (e.clientX - hold.x) / size(W, H).unit / RAD); show(); }); for (const n of ['pointerup', 'pointercancel']) scene.addEventListener(n, () => { hold = null; });

  /* ---- シェアの画像（1200×630）。画面と同じ絵を、この端末の canvas で描く ---- */
  const says = () => { const w = S.words(p, d, t); return `芭蕉『荒海や』の句の夜の天の川。${p.name}、${w.day}${w.lunar ? `（${w.lunar}）` : ''}、${w.time}。${w.ans}${w.sado}`; };
  function picture() {
    const o = document.createElement('canvas'), WD = 1200, TALL = 630, SH = 492, x = o.getContext('2d'), w = S.words(p, d, t); o.width = WD; o.height = TALL; draw(x, WD, SH, 1, c); W = H = 0; fit();
    x.fillStyle = '#0b1626'; x.fillRect(0, SH, WD, TALL - SH); x.textAlign = 'left'; const put = (s, a, b, z, col, al = 'left', wt = 700) => { x.font = `${wt} ${z}px ${FONT}`; x.textAlign = al; x.fillStyle = col; x.fillText(s, a, b); };
    put(w.ans.replace('この場所・この時刻の計算では、', ''), 36, SH + 44, 28, JI); put(`${p.name}　${w.day}${w.lunar ? `（${w.lunar}）` : ''}　${w.time}　計算した空`, 36, SH + 80, 20, JI); put(CREDIT, 36, SH + 114, 16, '#a9b7c4', 'left', 400); put('芭蕉『荒海や』の句の夜の天の川', WD - 36, SH + 80, 20, JI, 'right'); put('ほしぞらさんぽ', WD - 36, SH + 114, 17, '#a9b7c4', 'right', 400); return o;
  }
  const link = () => location.origin + location.pathname + S.query(p, d, t);
  $('share').addEventListener('click', async () => {
    stop(); const o = picture(), name = `araumi-${p.id}-${S.date(d).iso}.jpg`;
    if (navigator.canShare && matchMedia('(pointer: coarse)').matches) { const b = await new Promise((ok) => o.toBlob(ok, 'image/jpeg', .92)), q = { files: [new File([b], name, { type: 'image/jpeg' })], text: says() + '\n' + link() }; if (navigator.canShare(q)) { try { await navigator.share(q); return; } catch (e) { if (e.name === 'AbortError') return; } } }
    const u = o.toDataURL('image/jpeg', .92); $('card-img').src = u; $('card-img').alt = says(); $('card-save').href = u; $('card-save').download = name; $('card').hidden = false; $('card').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  });
  $('card-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(says() + '\n' + link()); $('msg').textContent = 'リンクをコピーしました'; } catch (e) { $('msg').textContent = 'コピーできませんでした。リンク: ' + link(); } });

  const MON = $('months'); for (let m = 0; m < 12; m++) { const i = document.createElement('i'); i.style.left = `calc(13px + (100% - 26px) * ${(Date.UTC(1689, m, 1) - Date.UTC(1689, 0, 1)) / 86400000 / (S.N - 1)})`; if (m % 2 === 0) i.textContent = m + 1 + '月'; MON.append(i); }
  text(); fit(); new ResizeObserver(fit).observe(scene);
})();
