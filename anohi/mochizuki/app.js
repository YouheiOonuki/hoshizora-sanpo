'use strict';
/* 画面。計算は sora.js、歌の字は ku.js。保存は、歌の夜と前の夜の両方を見た事だけ（localStorage）。日付は URL の ?d=（ユリウス暦） */
(function () {
  const S = window.AnohiMochizuki, DAYS = S.days(), N = S.SPAN, NS = 'http://www.w3.org/2000/svg', RAD = Math.PI / 180;
  const $ = (id) => document.getElementById(id);
  const scene = $('scene'), cells = $('cells'), range = $('day');
  const el = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const at = (k) => DAYS[k + N];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const KON = '#141d3d', KAGE = '#26335f', KIN = '#e6c069', GIN = '#c3cbe0', JI = '#f3ecd9', SHU = '#ff7a5c';
  const FONT = '"BIZ UDPGothic","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP",Meiryo,sans-serif';
  const BEST = DAYS.reduce((a, b) => (b.illum > a.illum ? b : a)).k;

  let k = S.parse(new URLSearchParams(location.search).get('d')); if (k == null) k = 0;
  let raf = 0;

  /* ---- 見た夜。歌の夜と前の夜の両方を見た時に残る（開いただけでは残らない） ---- */
  const KEY = 'hoshizora-sanpo_anohi-mochizuki', TWO = [-1, 0], seen = new Set([k]);
  function rest() {
    seen.add(k); if (!TWO.every((j) => seen.has(j))) return;
    try { localStorage.setItem(KEY, JSON.stringify(TWO.map((j) => at(j).iso))); } catch (e) { /* 保存できない時は残さない */ }
  }

  /* ---- 金の絵の具で塗った月の面（北が上）。模様は、月の海のおおよその位置と大きさ ---- */
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  const UMI = [[-17, 34, 20, 15], [17, 27, 12, 10], [31, 9, 14, 11], [24, 17, 7, 7], [59, 17, 9, 7], [50, -5, 9, 12], [42, 0, 8, 7], [34, -15, 7, 7], [-15, -19, 13, 10], [-39, -24, 8, 7],
    [-58, 26, 12, 20], [-50, 4, 16, 16], [-38, 26, 14, 12], [-28, -7, 13, 9], [-37, 12, 9, 10], [-22, 57, 14, 3], [12, 56, 16, 3], [2, 13, 7, 5], [-3, 6, 7, 4]];
  const FACE = 900;
  const face = (() => {
    const c = document.createElement('canvas'); c.width = c.height = FACE; const x = c.getContext('2d'), r = rnd(1018), R = FACE / 2;
    x.translate(R, R); x.fillStyle = KIN; x.fillRect(-R, -R, FACE, FACE);
    const g = x.createRadialGradient(0, 0, R * .1, 0, 0, R); g.addColorStop(0, 'rgba(255,238,180,.5)'); g.addColorStop(.7, 'rgba(255,232,165,.22)'); g.addColorStop(1, 'rgba(190,140,60,.12)'); x.fillStyle = g; x.fillRect(-R, -R, FACE, FACE);
    // 海は小さい canvas に濃さだけを塗ってから引き伸ばす（輪郭がにじむ）
    const m = document.createElement('canvas'), q = 150; m.width = m.height = q; const y = m.getContext('2d'); y.translate(q / 2, q / 2); y.fillStyle = '#8a5c22';
    for (const [lo, la, a, b] of UMI) for (let i = 0; i < 40; i++) {
      const w = r() * 7, u = Math.sqrt(r()) * .72, l = (lo + Math.cos(w) * u * a) * RAD, f = (la + Math.sin(w) * u * b) * RAD, z = .2 + r() * .3;
      y.globalAlpha = .22; y.beginPath(); y.ellipse(Math.cos(f) * Math.sin(l) * q / 2, -Math.sin(f) * q / 2, Math.max(1, a * RAD * q / 2 * Math.cos(l) * z), Math.max(1, b * RAD * q / 2 * Math.cos(f) * z), 0, 0, 7); y.fill();
    }
    x.globalAlpha = .5; x.imageSmoothingQuality = 'high'; x.drawImage(m, -R, -R, FACE, FACE); x.globalAlpha = 1;
    for (const [lo, la, s] of [[-11, -43, 1], [-20, 10, .6], [-38, 8, .4]]) {   // 明るい 3 つのクレーター
      const px = Math.cos(la * RAD) * Math.sin(lo * RAD) * R, py = -Math.sin(la * RAD) * R, q = R * .34 * s, h = x.createRadialGradient(px, py, 0, px, py, q);
      h.addColorStop(0, 'rgba(255,248,214,.85)'); h.addColorStop(.12, 'rgba(255,244,200,.4)'); h.addColorStop(1, 'rgba(255,244,200,0)'); x.fillStyle = h; x.fillRect(px - q, py - q, q * 2, q * 2);
    }
    x.lineCap = 'round';
    for (let i = 0; i < 900; i++) { const a = r() * 7, d = Math.sqrt(r()) * R, px = Math.cos(a) * d, py = Math.sin(a) * d; x.strokeStyle = i % 2 ? 'rgba(255,240,190,.10)' : 'rgba(140,96,36,.08)'; x.lineWidth = 1 + r() * 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 14 + r() * 40, py + r() * 5); x.stroke(); }
    return c;
  })();

  /** 光っている面の形。右が太陽の側 */
  function litPath(x, r, f) { const t = r * (1 - 2 * f); x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); x.ellipse(0, 0, Math.abs(t), r, 0, Math.PI / 2, -Math.PI / 2, t > 0); x.closePath(); }
  function moon(x, cx, cy, r, o, line) {
    x.save(); x.translate(cx, cy);
    x.fillStyle = KAGE; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    x.save(); x.rotate(o.sunward * RAD); litPath(x, r, o.illum); x.clip(); x.rotate((o.pole + 90 - o.sunward) * RAD); x.drawImage(face, -r, -r, r * 2, r * 2); x.restore();
    if (line) { x.strokeStyle = GIN; x.lineWidth = line; x.beginPath(); x.arc(0, 0, r + line / 2, 0, 7); x.stroke(); }
    x.restore();
  }

  /* ---- 大きな絵。390×372 の中の置き場所を、枠に合わせて大きくする ---- */
  const ZOOM = 12;
  function picture(x, w, h, o) {
    const z = Math.min(w / 390, h / 372); x.save(); x.translate((w - 390 * z) / 2, (h - 372 * z) / 2); x.scale(z, z);
    const mx = 124, my = 126, R = 108, lx = 306, ly = 280, L = 72, fs = Math.max(13, Math.min(14, 20 / z)), px = 1 / z;
    const GR = my - 1, glow = x.createRadialGradient(mx, my, R * .96, mx, my, GR); glow.addColorStop(0, `rgba(230,192,105,${(.5 * o.illum).toFixed(3)})`); glow.addColorStop(1, 'rgba(230,192,105,0)'); x.fillStyle = glow; x.fillRect(mx - GR, my - GR, GR * 2, GR * 2);
    moon(x, mx, my, R, o, Math.max(px, .7));
    // 歌（右の列から）
    const ch = 20.5, step = 24, q = ch / 106; x.fillStyle = KIN;
    KU.forEach((c, i) => { const last = i === 5, s = last ? q * .62 : q; x.save(); x.translate(last ? 238 : 376 - ch - i * step, last ? 14 : 16 + (i % 2) * 8); x.scale(s, s); x.fill(new Path2D(c.d)); x.restore(); });
    // 縁の拡大図
    const gap = o.gap * 2 * R * ZOOM, eye = o.eye * 2 * R * ZOOM, show = Math.max(0, Math.min(1, (104 - gap) / 8));
    if (show > 0) {
      const d = (o.sunward + 180) * RAD, dx = Math.cos(d), dy = Math.sin(d), ex = mx + dx * R, ey = my + dy * R, off = 38, small = L / ZOOM;
      x.globalAlpha = show;
      const a = Math.atan2(ly - ey, lx - ex); x.strokeStyle = GIN; x.lineWidth = Math.max(px, .8);
      x.beginPath(); x.arc(ex, ey, small, 0, 7); x.stroke();
      x.beginPath(); x.moveTo(ex + Math.cos(a) * small, ey + Math.sin(a) * small); x.lineTo(lx - Math.cos(a) * L, ly - Math.sin(a) * L); x.stroke();
      x.save(); x.beginPath(); x.arc(lx, ly, L, 0, 7); x.fillStyle = KON; x.fill(); x.clip();
      x.translate(lx, ly); x.rotate(d); x.translate(off - R * ZOOM, 0);          // ここから右が、欠けた縁の外側
      const B = R * ZOOM; x.fillStyle = SHU; x.beginPath(); x.arc(0, 0, B, 0, 7); x.fill();
      x.save(); x.rotate(Math.PI); litPath(x, B, o.illum); x.fillStyle = KIN; x.fill(); x.restore();
      x.strokeStyle = KON; x.lineWidth = 2; x.beginPath(); x.moveTo(B, 0); x.lineTo(B - eye, 0); x.moveTo(B, -6); x.lineTo(B, 6); x.moveTo(B - eye, -6); x.lineTo(B - eye, 6); x.stroke();
      x.strokeStyle = JI; x.lineWidth = 1.2; x.setLineDash([4, 3]); x.beginPath(); x.arc(0, 0, B, -.12, .12); x.stroke(); x.setLineDash([]);
      x.restore();
      x.lineWidth = 1.6; x.beginPath(); x.arc(lx, ly, L, 0, 7); x.stroke();
      // 拡大図の読み方
      x.textBaseline = 'middle'; const put = (t, y, b) => { x.font = `${b ? 700 : 400} ${fs}px ${FONT}`; x.fillStyle = JI; x.fillText(t, 38, y); };
      const ty = 276; x.font = `700 ${fs}px ${FONT}`; x.fillStyle = JI; x.fillText(`月の縁を${ZOOM}倍に拡大`, 16, ty);
      x.fillStyle = SHU; x.fillRect(16, ty + 17, 14, 14); put('欠けた幅', ty + 24.5);
      x.strokeStyle = KIN; x.lineWidth = 2; x.beginPath(); x.moveTo(16, ty + 49); x.lineTo(30, ty + 49); x.moveTo(16, ty + 44); x.lineTo(16, ty + 54); x.moveTo(30, ty + 44); x.lineTo(30, ty + 54); x.stroke(); put('視力1.0の視角1分', ty + 49.5);
      x.globalAlpha = 1;
    }
    x.restore();
  }

  /* ---- 描き直し ---- */
  const mix = (a, b, t) => a + (b - a) * t, turn = (a, b, t) => a + (((b - a + 540) % 360 + 360) % 360 - 180) * t;
  function draw(v) {
    const a = Math.floor(v), b = Math.min(N, a + 1), t = v - a, p = at(a), q = at(b), c = $('paint'), d = Math.min(2, devicePixelRatio || 1), w = scene.clientWidth, h = scene.clientHeight;
    const o = t ? { illum: mix(p.illum, q.illum, t), gap: mix(p.gap, q.gap, t), eye: mix(p.eye, q.eye, t), sunward: turn(p.sunward, q.sunward, t), pole: turn(p.pole, q.pole, t) } : p;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); picture(x, w, h, o);
    const cur = $('cur'); if (cur) cur.setAttribute('transform', `translate(${cellX(v).toFixed(1)} 0)`);
  }

  /* ---- 前後 5 夜の月 ---- */
  const btn = [-2, -1, 0, 1, 2].map((j) => {
    const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'), p = document.createElement('span'); b.type = 'button'; b.append(c, s, p); $('nights').appendChild(b);
    if (!j) b.setAttribute('aria-current', 'date'); b.addEventListener('click', () => go(k + j)); return { j, b, c, s, p };
  });
  function nights() {
    for (const { j, b, c, s, p } of btn) {
      const n = k + j; b.disabled = Math.abs(n) > N; if (b.disabled) continue;
      const o = at(n); b.setAttribute('aria-label', `${o.m}月${o.d}日、${S.pct(o)}`);
      const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth; c.width = c.height = Math.round(w * d);
      const x = c.getContext('2d'); x.scale(d, d); moon(x, w / 2, w / 2, w / 2 - 1, o, 0);
      s.textContent = `${o.m}/${o.d}`; p.textContent = S.pct(o);
    }
  }

  /* ---- 121 夜の帯。高さは光っている面の割合 ---- */
  let cw = 1;
  const cellX = (v) => (v + N + .5) * cw;
  function strip() {
    const w = cells.clientWidth, y0 = 60, H = 36; cw = w / (2 * N + 1); cells.textContent = ''; cells.setAttribute('viewBox', `0 0 ${w} 84`);
    for (const o of DAYS) {
      const x = cellX(o.k), g = Math.max(1.6, cw * .68), h = Math.max(1, H * o.illum);
      if (o.lunar.d === 1) { el('rect', { x: (x - cw / 2).toFixed(2), y: 4, width: 1, height: y0 - 4, fill: '#46527c' }, cells); if (x + 58 < w + 8) el('text', { x: x - cw / 2 + 5, y: 10 }, cells, '旧暦' + o.lunar.m + '月'); }
      el('rect', { x: (x - g / 2).toFixed(2), y: (y0 - h).toFixed(2), width: g.toFixed(2), height: h.toFixed(2), fill: o.near ? KIN : '#56639a' }, cells);
    }
    el('rect', { x: 0, y: y0, width: w, height: 1.5, fill: GIN }, cells);
    const c = cellX(0); el('path', { d: `M${c} ${y0 + 3}l5 8h-10z`, fill: JI }, cells); el('text', { class: 'mk', x: c + 9, y: y0 + 16 }, cells, '歌の夜');
    const cur = el('g', { id: 'cur' }, cells); el('rect', { x: -1.5, y: 22, width: 3, height: y0 - 22, fill: JI }, cur); el('circle', { cx: 0, cy: 25, r: 11, fill: JI }, cur); el('path', { d: 'M-3.5 20.5l-4 4.5l4 4.5M3.5 20.5l4 4.5l-4 4.5', fill: 'none', stroke: KON, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, cur);
  }

  const share = (o) => `${(o.gap * 100).toFixed(o.gap <= .0005 ? 2 : 1)}%`;
  function gapText(o) {
    const r = o.gap / o.eye, a = `欠けた幅は月の直径の${share(o)}。`;
    if (r < .05) return a + '目で見分けるのは難しい。';
    return a + (r < .75 ? `視力1.0の視角1分の約${Math.round(1 / r)}分の1${r < .6 ? 'で、目で見分けるのは難しい' : ''}。` : r < 1.5 ? '視力1.0の視角1分とほぼ同じ。' : r < 5 ? `視力1.0の視角1分の約${Math.round(r)}倍。` : '');
  }
  const day = (o) => `${o.y}年${o.m}月${o.d}日`, old = (o) => `旧暦${o.lunar.m}月${o.lunar.d}日`;
  function text() {
    const o = at(k), down = o.alt < -.6;
    $('date').textContent = day(o); $('lunar').textContent = old(o); $('lit').textContent = S.pct(o);
    $('eye').textContent = down ? '午後7時、月は地平線の下' : S.eyeText(o); $('gap').textContent = gapText(o);
    $('paint').setAttribute('aria-label', `${day(o)}午後7時の月。光っている面は${S.pct(o)}。${gapText(o)}`);
    range.value = k; range.setAttribute('aria-valuetext', `${o.m}月${o.d}日、${S.pct(o)}`); SoraLink.set('mochizuki', '?d=' + o.iso, S, o);
  }

  function go(to, slide) {
    to = Math.max(-N, Math.min(N, to)); if (to === k) return;
    const from = k; k = to; $('msg').textContent = ''; $('card').hidden = true; text(); nights();
    try { history.replaceState(null, '', location.pathname + '?d=' + at(k).iso); } catch (e) { /* 枠の中で開いた時 */ }
    cancelAnimationFrame(raf);
    if (still.matches || slide) draw(k); else {
      const t0 = performance.now(), T = Math.min(1100, 320 + Math.abs(k - from) * 26);
      (function f(now) { const u = Math.min(1, Math.max(0, (now - t0) / T)); draw(u >= 1 ? k : from + (k - from) * u * u * (3 - 2 * u)); if (u < 1) raf = requestAnimationFrame(f); })(t0);
    }
    if (!slide) rest();
    if (window.yzUsed) window.yzUsed();
  }
  /* 帯を動かしている間は、つまみの読み上げだけにする（下の文と二重に読まない） */
  for (const r of [range]) { r.addEventListener('focus', () => $('live').setAttribute('aria-live', 'off')); r.addEventListener('blur', () => $('live').setAttribute('aria-live', 'polite')); }
  range.addEventListener('input', () => go(+range.value, true));
  range.addEventListener('change', rest);                               // 指を離した夜だけ
  $('uta').addEventListener('click', () => go(0));
  $('best').addEventListener('click', () => go(BEST));

  /* ---- シェアの画像（1200×630）。画面と同じ絵を、この端末の canvas で描く ---- */
  const words = (o) => `${day(o)}（${old(o)}）午後7時、京都の月は${S.pct(o)}が光っていた。${S.eyeText(o)}。\nこの世をば我が世とぞ思ふ望月の欠けたることもなしと思へば（藤原道長）`;
  function shareImage(o) {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const x = c.getContext('2d');
    x.fillStyle = KON; x.fillRect(0, 0, 1200, 630); x.save(); x.translate(24, 12); picture(x, 640, 606, o); x.restore();
    const put = (t, y, s, col, b) => { x.font = `${b ? 700 : 400} ${s}px ${FONT}`; x.fillStyle = col; x.fillText(t, 700, y, 470); };
    put('藤原道長『望月の歌』の夜の月', 80, 30, JI, 1); put(day(o), 176, 50, JI, 1); put(old(o) + (o.k ? '' : '・歌の夜') + '　午後7時、京都', 222, 25, JI);
    put(S.pct(o), 348, 104, KIN, 1); put('が光っている', 396, 28, JI);
    put(o.alt < -.6 ? '午後7時、月は地平線の下' : S.eyeText(o), 474, 29, JI, 1); put(`欠けた幅は月の直径の${share(o)}`, 516, 25, JI); put('ほしぞらさんぽ', 594, 22, GIN);
    return c;
  }
  const link = () => location.origin + location.pathname + '?d=' + at(k).iso;
  $('share').addEventListener('click', async () => {
    const o = at(k), c = shareImage(o), name = `mochizuki-${o.iso}.jpg`;
    if (navigator.canShare && matchMedia('(pointer: coarse)').matches) {
      const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92)), data = { files: [new File([b], name, { type: 'image/jpeg' })], text: words(o) + '\n' + link() };
      if (navigator.canShare(data)) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
    }
    const u = c.toDataURL('image/jpeg', .92); $('card-img').src = u; $('card-img').alt = words(o); $('card-save').href = u; $('card-save').download = name;
    $('card').hidden = false; $('card').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  });
  $('card-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(words(at(k)) + '\n' + link()); $('msg').textContent = 'リンクをコピーしました'; } catch (e) { $('msg').textContent = link(); }
  });

  /* ---- 下の段 ---- */
  $('count').textContent = `前後${DAYS.length}夜のうち${DAYS.filter((o) => o.near).length}夜`;
  { const b = document.createElement('b'); b.textContent = `満月の瞬間は、歌の日の朝${S.hm(S.full())}ごろ`;
    $('when').append(b, `京都では月が沈んだ（${S.hm(S.set())}ごろ）すぐ後で、夜の宴はその約半日後になる。前日の夜との差は約0.15ポイントで、どちらがより丸いかは目では分からない。`); }
  for (const [n, nao, jpl] of [[-1, '99.6%', '99.64%'], [0, '99.5%', '99.49%']]) {
    const o = at(n), tr = document.createElement('tr');
    for (const v of [`${o.m}月${o.d}日`, (o.illum * 100).toFixed(2) + '%', nao, jpl]) { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); } $('kurabe').appendChild(tr);
  }
  text();
  let last = 0; new ResizeObserver(() => { const w = scene.clientWidth * 10000 + scene.clientHeight; if (w !== last) { last = w; strip(); nights(); draw(k); } }).observe(scene);
})();
