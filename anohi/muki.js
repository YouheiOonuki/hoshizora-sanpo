'use strict';
/* 月の光っている側の向き（ブラウザでも Node でも読める）。「古典に書かれた空の再現」のページが使う。
   月から太陽へ、空の球の上をまっすぐ向かう向き。方位と高さの差を平らな図の上で取ると、月と太陽が離れている時に合わない */
(function (root) {
  const RAD = Math.PI / 180;
  /** 月と太陽の高さ alt と方位 az（度）→ 画面で光っている側の向き（度。右が 0、下が正。canvas と SVG の rotate にそのまま使える） */
  function muki(moon, sun) {
    const m = moon.alt * RAD, s = sun.alt * RAD, d = (sun.az - moon.az) * RAD;
    return -Math.atan2(Math.sin(s) * Math.cos(m) - Math.cos(s) * Math.sin(m) * Math.cos(d), Math.cos(s) * Math.sin(d)) / RAD;
  }
  if (typeof module !== 'undefined') module.exports = { muki }; else root.AnohiMuki = muki;
})(typeof window !== 'undefined' ? window : globalThis);
