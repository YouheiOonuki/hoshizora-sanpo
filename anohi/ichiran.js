'use strict';
/* 一覧の印。3 枚のページが端末に残した記録を読むだけで、書かない・送らない */
(function () {
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem('hoshizora-sanpo_anohi-' + k)); return Array.isArray(v) ? v.length : 0; } catch (e) { return 0; } };
  const put = (k, t) => { const e = document.querySelector(`[data-mark="${k}"]`); e.textContent = t; e.hidden = false; };
  const a = Math.min(12, read('nanohana')), b = Math.min(78, read('meigetsuki'));
  if (a) put('nanohana', `見つけた日 ${a}／12日`); if (b) put('meigetsuki', `調べた日 ${b}日`);
})();
