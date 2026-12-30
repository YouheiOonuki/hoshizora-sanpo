'use strict';
/* =================================================================
   古典の空の頁の「この夜の空を開く」（ブラウザでも Node でも読める。old-sky.js の後に読む）
   ・頁の場面 → 空の頁（ほしぞらさんぽ）の URL。?lt=<地方平均時>&loc=<場所>&look=at:<方位>,<高さ>[;…]&from=<頁の名前と ?d= など>
   ・look には、話に出る太陽・月・星の向きを入れる。地平線の下の物は、ほかに出ている物が在れば外し、無ければその方角の地平線を向く
   ・from の頁の名前は main.js の BACK に在る物だけが、空の頁の「戻る」になる
   ================================================================= */
(function (root) {
  const node = typeof module !== 'undefined', O = node ? require('../old-sky.js') : root.OldSky, MIN = 60000;
  /** 頁の日付の字と、0 時からの分（前の日・次の日にかかる物も）→ lt */
  const lt = (iso, min) => O.write(O.read(`${iso.padStart(10, '0')}T00:00Z`, 0) + Math.round(min) * MIN, 0);
  const of = (o, alt = o.alt) => ({ az: o.az, alt });
  /** 頁ごとの場面。S はその頁の sora.js。sun は太陽の高さで、-6° より下なら夜 */
  const SCENE = {
    araumi(S, p, d, t) { const o = S.sky(p, d, t), [a, b] = p.sado, sado = S.mod(a + S.turn(b - a) / 2), kawa = Math.abs(S.turn(o.north - sado)) < 90 ? o.north : o.south; return { lt: lt(S.date(d).iso, t), loc: p.id, see: [{ az: kawa, alt: 15 }, { az: sado, alt: 5 }], sun: o.sun.alt }; },   // 天の川の、佐渡に近いほうの裾と、佐渡の方角
    azumakagami(S, r) { const o = S.sky(r, r.j.at); return { lt: lt(r.base, r.j.at), loc: S.P.id, see: [of(o)], sun: o.hi }; },
    halley(S, N, i, t) { const o = S.sky(N, i, t); return { lt: lt(S.date(N, i).iso, t), loc: N.loc, see: [of(o.comet)], sun: o.sun.alt, note: '（彗星は出ません）' }; },   // 空の頁は彗星を描かない
    honnoji(S, p, i, t) { const o = S.sky(p, i, t); return { lt: lt(S.date(i).iso, t), loc: p.id, see: [of(o)], sun: o.alt }; },
    meigetsuki(S, k, h) { const o = S.sky(k, h); return { lt: lt(S.date(k).iso, h * 60), loc: 'kyoto', see: [of(o.guest)], sun: o.sun.alt }; },
    mizushima(S, t) { const o = S.sky(t); return { lt: lt('1183-11-17', t), loc: 'mizushima', see: [of(o)], sun: o.alt }; },
    mochizuki(S, o) { return { lt: lt(o.iso, 1143), loc: 'kyoto', see: 'moon', sun: -90 }; },                    // 日本標準時の午後 7 時は、京都の地方時で午後 7 時 3 分
    nanohana(S, o) { return { lt: O.write(o.ms, S.PLACE.lon), loc: 'maya', see: [of(o.moon.alt > 0 ? o.moon : o.sun)], sun: 0 }; },   // 月と日は反対の方角。月が出ていれば月を向く
    nihonshoki(S, r, t) { const o = S.sky(r, t); return { lt: lt(r.iso, t), loc: 'asuka', see: [of(o)], sun: o.alt }; },
    rikkokushi(S, r) { const o = S.sky(r, r.j.at); return { lt: lt(r.iso, r.j.at), loc: r.m0.id === 'nagaoka' ? 'nagaoka' : 'kyoto', see: [of(o)], sun: o.alt }; },
    saigyo(S, k) { const o = S.look(k, S.AT); return { lt: lt(S.date(k).iso, S.AT * 60), loc: 'hirokawa', see: [of(o)], sun: -90 }; },
    sekiheki(S, k, h) { const o = S.sky(k, h), star = (q) => of(o.at(q.stars[q.key])); return { lt: lt(S.date(k).iso, h * 60), loc: 'huangzhou', see: [of(o.moon), ...(o.tou < o.gyu ? [S.TOU, S.GYU] : [S.GYU, S.TOU]).map(star)], sun: o.sun.alt }; },
    shokunihongi(S, r) { const o = S.sky(r, r.j.at); return { lt: lt(r.iso, r.j.at), loc: r.m0.id === 'heijo' ? 'nara' : r.m0.id, see: [of(o)], sun: o.alt }; },
    tosa(S, d, i) { const o = S.cross(d, i), p = S.PTS[d][i]; return { lt: lt(d === 8 ? '0935-02-13' : '0935-02-25', o.t), loc: ['maehama', 'murotsu'].includes(p.id) ? p.id : `${p.la.toFixed(2)},${p.lo.toFixed(2)}`, see: [of(o.moon)], sun: -90 }; },
  };
  /** 場面の URL と字。query は、いまの頁の ?d= など（戻る時に同じ場面を開く） */
  function make(name, query, ...a) {
    const q = SCENE[name](...a), up = q.see === 'moon' ? null : q.see.filter((o) => o.alt > 0);
    const look = up ? 'at:' + (up.length ? up : q.see.slice(0, 1)).map((o) => `${((Math.round(o.az) % 360) + 360) % 360},${Math.max(0, Math.round(o.alt))}`).join(';') : q.see;
    return { url: `../../?lt=${q.lt}&loc=${q.loc}&look=${look}&from=${encodeURIComponent(name + query)}`, text: (q.sun < -6 ? 'この夜の空を開く' : 'この時の空を開く') + (q.note || '') };
  }
  /** 場面の図のそばの 1 つ。初めに呼んだ時に作り、あとは行き先を替える */
  let el = null;
  function set(...a) {
    const o = make(...a);
    if (!el) {
      const s = document.getElementById('scene'), p = document.createElement('p'), read = document.querySelector('.panel>[aria-live],.panel>.read');
      el = document.createElement('a'); p.className = 'sora-l'; p.append(el); (read || s).after(p);
    }
    el.href = o.url; if (el.textContent !== o.text) el.textContent = o.text;
  }
  /** 一覧の 1 行の中の 1 つ */
  function row(label, ...a) { const o = make(...a), e = document.createElement('a'); e.className = 'sora-r'; e.href = o.url; e.textContent = '空を開く'; e.setAttribute('aria-label', `${label}、${o.text}`); return e; }
  const api = { SCENE, make, set, row };
  if (node) module.exports = api; else root.SoraLink = api;
})(typeof window !== 'undefined' ? window : globalThis);
