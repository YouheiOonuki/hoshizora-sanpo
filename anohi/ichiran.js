'use strict';
/* 一覧の印と、見た日。各ページが端末に残した記録を読むだけで、書かない・送らない。
   印が付くのは、蕪村は合う日に止めた時、道長は歌の夜と前の夜の両方を見た時、明月記は 2 つの記録の印を両方押した時、
   西行は 15 日と 16 日の両方を見た時、赤壁賦は月が斗と牛の間に在る日に止めた時、土佐日記は 1 月 20 日に山から出る点と海から出る点の両方を見た時、
   本能寺の変の前日の日食は 6 月 1 日の欠けた太陽と食のない日の両方を見た時 */
(function (root) {
  const LAST = { mochizuki: ['11月25日 99.6%', '11月26日 99.5%'], meigetsuki: ['旧暦4月15日 地平線の下21°', '旧暦5月26日 高さ6°'], saigyo: ['旧暦2月15日 98.7%', '旧暦2月16日 99.8%'], sekiheki: { '1082-08-07': '旧暦7月11日', '1082-08-08': '旧暦7月12日' }, tosa: ['旧暦1月20日 山から出る場所', '海から出る場所'], honnoji: ['旧暦6月1日 京都で最大59%', '日食のない日'] };   // 値は各ページの計算と同じ（tests/anohi-ichiran.test.js で突き合わせる）
  /** 端末に残っている値（読めない時は null）→ 見た日の一覧。条件に足りない時は空 */
  function seen(name, v) {
    if (name === 'nanohana') return (Array.isArray(v) ? v : []).map((s) => /^1774-(\d{2})-(\d{2})$/.exec(s)).filter(Boolean).slice(0, 12).map((m) => `${+m[1]}月${+m[2]}日`);
    if (name === 'mochizuki') return Array.isArray(v) && ['1018-11-25', '1018-11-26'].every((s) => v.includes(s)) ? LAST.mochizuki : [];
    if (name === 'saigyo') return Array.isArray(v) && ['1190-03-22', '1190-03-23'].every((s) => v.includes(s)) ? LAST.saigyo : [];
    if (name === 'sekiheki') return Object.keys(LAST.sekiheki).filter((s) => Array.isArray(v) && v.includes(s)).map((s) => LAST.sekiheki[s]);
    if (name === 'tosa') return Array.isArray(v) && ['yama', 'umi'].every((s) => v.includes(s)) ? LAST.tosa : [];
    if (name === 'honnoji') return Array.isArray(v) && ['shoku', 'nashi'].every((s) => v.includes(s)) ? LAST.honnoji : [];
    return v && Array.isArray(v.m) && ['rec', 'song'].every((s) => v.m.includes(s)) ? LAST.meigetsuki : [];
  }
  if (typeof module !== 'undefined') { module.exports = { seen }; return; }
  for (const e of root.document.querySelectorAll('[data-mark]')) {
    let v = null; try { v = JSON.parse(localStorage.getItem('hoshizora-sanpo_anohi-' + e.dataset.mark)); } catch (x) { /* 読めない時は印なし */ }
    const t = seen(e.dataset.mark, v); if (!t.length) continue;
    const b = document.createElement('i'); b.textContent = '見た日'; e.append(b, ' '); e.hidden = false;
    t.forEach((s, i) => { const x = document.createElement('span'); x.className = 'nw'; x.textContent = s + (i < t.length - 1 ? '・' : ''); e.append(x); });
  }
})(typeof window !== 'undefined' ? window : globalThis);
