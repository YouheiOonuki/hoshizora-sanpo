'use strict';
/* 天の川と空の絵。中心の線の場所だけが計算で、幅・濃淡・暗い筋は絵（銀河の中心・たて座・はくちょう座のあたりを濃く、いて座からはくちょう座まで暗い筋を入れる）。
   空の色は 1 点ずつ塗る。画面より粗い絵に描いて、なめらかに引き伸ばす */
(function (root) {
  const W = 1080, H = 240, BMAX = 40, RAD = Math.PI / 180;
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function noise(x, y, z) {
    const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), f = x - a, g = y - b, h = z - c, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), m = (p, q, t) => p + (q - p) * t;
    const e = (k) => m(m(hash(a, b, k), hash(a + 1, b, k), u), m(hash(a, b + 1, k), hash(a + 1, b + 1, k), u), v); return m(e(c), e(c + 1), w);
  }
  const fbm = (x, y, z, n) => { let s = 0, a = .5, q = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); q += a; a *= .55; x = x * 2.07 + 5.3; y = y * 2.07 + 1.7; z = z * 2.07 + 9.1; } return s / q; };
  const bell = (l, c, w) => { const d = ((l - c + 540) % 360) - 180; return Math.exp(-d * d / (w * w)); }, smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let tex = null, warm = null;
  function make() {
    tex = new Float32Array(W * H); warm = new Float32Array(W);
    for (let i = 0; i < W; i++) {
      const l = i / W * 360, a = l * RAD, core = bell(l, 0, 34), amp = .62 + .62 * core + .3 * bell(l, 27, 11) + .4 * bell(l, 78, 20) + .14 * bell(l, 120, 26) + .25 * bell(l, 285, 24), w = 5.4 + 5 * bell(l, 0, 26) + 1.6 * bell(l, 78, 18); warm[i] = .75 * core + .25 * bell(l, 27, 16);
      const lane = smooth(-22, 2, l > 180 ? l - 360 : l) * (1 - smooth(82, 104, l > 180 ? l - 360 : l)), mid = 1.2 + 2.4 * Math.sin(a * 3.1 + .6) + 1.4 * bell(l, 30, 18);
      for (let j = 0; j < H; j++) {
        const b = (j / (H - 1) * 2 - 1) * BMAX, c = Math.cos(b * RAD), x = c * Math.cos(a), y = c * Math.sin(a), z = Math.sin(b * RAD);
        const n = fbm(x * 9, y * 9, z * 13, 5), f = fbm(x * 34 + 7, y * 34, z * 40, 3), q = (b + (n - .5) * 5) / w; let v = amp * (.7 * Math.exp(-q * q) + .3 * Math.exp(-Math.abs(b) / (w * 1.7)));
        v *= .5 + .75 * n + .42 * (f - .42);
        const d = (b - mid - (n - .5) * 9) / (2 + 2.2 * n), k = lane * 1.7 * Math.exp(-d * d) + 2.6 * Math.max(0, fbm(x * 15 + 3, y * 15 + 8, z * 24, 4) - .56) * Math.exp(-b * b / 60) * 2; v *= Math.exp(-k);
        tex[j * W + i] = Math.max(0, v) * (1 - smooth(BMAX - 14, BMAX, Math.abs(b)));
      }
    }
  }
  /** 空の色。u = 高さの sin（0〜1）、s = 太陽の高さ */
  const NIGHT = [[44, 84, 112], [22, 48, 84], [10, 24, 54], [5, 12, 32]], AT = [0, .16, .48, 1];
  function heaven(s) {
    const lut = new Float32Array(257 * 3), t = Math.max(0, Math.min(1, (s + 18) / 18)), g = t * t;
    for (let i = 0; i <= 256; i++) { const u = i / 256; let k = 0; while (k < 2 && u > AT[k + 1]) k++; const f = (u - AT[k]) / (AT[k + 1] - AT[k]); for (let c = 0; c < 3; c++) lut[i * 3 + c] = NIGHT[k][c] + (NIGHT[k + 1][c] - NIGHT[k][c]) * f + g * [58, 88, 116][c] * (1 - .35 * u); }
    return lut;
  }
  let G = null;                                                          // 画面の大きさが変わった時だけ、1 点ずつの向きを作り直す
  function grid(w, h, unit, hy, k) {
    if (G && G.w === w && G.h === h && G.unit === unit && G.hy === hy && G.k === k) return G;
    const cw = Math.ceil(w / k), ch = Math.ceil(hy / k) + 1, dir = new Float32Array(cw * ch * 3), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const x = cv.getContext('2d'), im = x.createImageData(cw, ch), dust = new Float32Array(cw * ch);
    for (let j = 0, n = 0; j < ch; j++) for (let i = 0; i < cw; i++, n++) { const X = ((i + .5) * k - w / 2) / unit, Y = Math.max(0, (hy - (j + .5) * k) / unit), q = X * X + Y * Y, z = 4 / (4 + q); dir[n * 3] = (4 - q) / (4 + q); dir[n * 3 + 1] = X * z; dir[n * 3 + 2] = Y * z; dust[n] = (hash(i, j, 7) + hash(i, j, 11) - 1) * 2.6; }
    return G = { w, h, unit, hy, k, cw, ch, dir, cv, x, im, dust };
  }
  /** M = 銀河座標の 3 つの軸を、画面の向き（奥・右・上）で表した物。sun moon = 同じ向きの単位ベクトル */
  function paint(w, h, unit, hy, k, M, sun, sunAlt, moon, moonAlt, illum) {
    if (!tex) make(); const g = grid(w, h, unit, hy, k), { dir, dust, im } = g, d = im.data, L = heaven(sunAlt), [A, B, C] = M, lim = Math.sin(BMAX * RAD);
    const dusk = Math.pow(Math.max(0, Math.min(1, (sunAlt + 17) / 17)), 1.6), ml = moonAlt > 0 ? illum * smooth(0, 25, moonAlt) : 0, glow = moonAlt > -1 ? .35 + illum * .65 : 0, vis = (1 - smooth(-14, -7, sunAlt)) * (1 - .45 * ml), sh = Math.hypot(sun[0], sun[1]) || 1;
    for (let n = 0, e = g.cw * g.ch; n < e; n++) {
      const f = dir[n * 3], r = dir[n * 3 + 1], u = dir[n * 3 + 2], q = Math.min(255, u * 256), i = q | 0, t = q - i, a = i * 3; let R = L[a] + (L[a + 3] - L[a]) * t, Gn = L[a + 1] + (L[a + 4] - L[a + 1]) * t, Bl = L[a + 2] + (L[a + 5] - L[a + 2]) * t;
      if (dusk > 0) { const c = (f * sun[0] + r * sun[1]) / sh, v = dusk * Math.exp(-u * 5.5) * (.32 + .68 * Math.pow(Math.max(0, .5 + .5 * c), 3)); R += 196 * v; Gn += 96 * v; Bl += 34 * v; }
      if (glow) { const c = 1 - (f * moon[0] + r * moon[1] + u * moon[2]), v = glow * (58 * Math.exp(-c * 60) + 26 * Math.exp(-c * 9)) + 12 * ml; R += v; Gn += v * .98; Bl += v * .86; }
      if (vis > .01) {
        const z = C[0] * f + C[1] * r + C[2] * u; if (z < lim && z > -lim) {
          const x = A[0] * f + A[1] * r + A[2] * u, y = B[0] * f + B[1] * r + B[2] * u; let l = Math.atan2(y, x) / 6.283185307 * W; if (l < 0) l += W; const b = (Math.asin(z) / RAD / BMAX + 1) / 2 * (H - 1), i0 = l | 0, j0 = b | 0, fx = l - i0, fy = b - j0, ii = i0 % W, i1 = (i0 + 1) % W, j1 = Math.min(H - 1, j0 + 1);
          const v = ((tex[j0 * W + ii] * (1 - fx) + tex[j0 * W + i1] * fx) * (1 - fy) + (tex[j1 * W + ii] * (1 - fx) + tex[j1 * W + i1] * fx) * fy) * vis * (.86 + .14 * Math.min(1, u * 5)), h2 = warm[ii];
          R += v * (158 + 62 * h2); Gn += v * (178 + 16 * h2); Bl += v * (208 - 40 * h2);
        }
      }
      const s = dust[n], o = n * 4; d[o] = R + s; d[o + 1] = Gn + s; d[o + 2] = Bl + s; d[o + 3] = 255;
    }
    g.x.putImageData(im, 0, 0); return g;
  }
  root.AnohiGinga = { paint, smooth };
})(window);
