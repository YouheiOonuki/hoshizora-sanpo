'use strict';
/* 三大流星群のページの「年ごとの月明かりと見ごろ」（tools/meteor-year.js）を確かめる。
   - 極大のときの月齢を、国立天文台の暦要項の新月の時刻（tools/official-events.js の MOON_PHASES）から数え直して突き合わせる
   - 国立天文台が発表した「月の条件」の文と、計算した月の位置が食い違わないこと
   - ページ（calendar/*.html、コミットされているもの）に計算どおりの数字が入っていること
   実行: node --test tests/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Y = require('../tools/meteor-year.js');
const O = require('../tools/official-events.js');
const C = require('../tools/calendar-pages.js');

const ROOT = path.join(__dirname, '..');
const big = O.METEOR_PEAKS.filter(m => C.SHOWERS[m.shower].big);
const cond = m => Y.yearCondition(m, C.SHOWERS[m.shower].radiant);

test('三大流星群の予報が 4 件ある（2026 ふたご座・2027 しぶんぎ座・ペルセウス座・ふたご座）', () => {
  assert.deepEqual(big.map(m => m.shower + m.peak.slice(0, 4)), ['geminids2026', 'quadrantids2027', 'perseids2027', 'geminids2027']);
});

for (const m of big) {
  test(`月齢を暦要項の新月から数え直す: ${m.shower} ${m.peak}`, () => {
    const y = cond(m);
    const news = O.MOON_PHASES.filter(p => p.type === 'new').map(p => Date.parse(p.at)).filter(t => t <= y.peakMs);
    const age = (y.peakMs - Math.max(...news)) / 86400000;
    assert.ok(Math.abs(age - y.age) < 0.1, `暦要項から ${age.toFixed(2)} / 計算 ${y.age.toFixed(2)}`);
  });
}

test('国立天文台の「月の条件」と計算が食い違わない', () => {
  const by = (s, yr) => cond(big.find(m => m.shower === s && m.peak.startsWith(yr)));
  // 2026 ふたご座「月明かりがなく」: 見ごろの時刻に月は地平線の下で、暗い時間の大半は月が無い
  const g26 = by('geminids', '2026');
  assert.ok(g26.viewMoonAlt < 0 && g26.moonlessHours > g26.darkHours / 2);
  // 2027 ふたご座「月がたいへん明るく悪条件」: 満月に近く、暗い時間ずっと月が出ている
  const g27 = by('geminids', '2027');
  assert.ok(g27.illum > 0.9 && g27.moonlessHours === 0);
  // 2027 ペルセウス座「未明に月が沈んだ後は条件が良い」: 夜半すぎに月が沈み、見ごろ（3 時）には地平線の下
  const p27 = by('perseids', '2027');
  const set = p27.moonEvents.find(e => e.type === 'set');
  assert.ok(set && Y.jst(set.ms).h < 3 && p27.viewMoonAlt < 0);
  // 2027 しぶんぎ座「月の条件は良い」: 細い月（光っている部分 20% 未満）
  assert.ok(by('quadrantids', '2027').illum < 0.2);
});

test('放射点: ペルセウス座流星群は東京で沈まず、しぶんぎ座流星群は 21 時に地平線の下', () => {
  assert.ok(C.SHOWERS.perseids.radiant[1] > 90 - Y.TOKYO.lat);
  assert.ok(cond(big.find(m => m.shower === 'quadrantids')).radiantAt21 < 0);
});

test('ページに計算どおりの月齢と放射点の高さが入っている（生成し直し忘れの検出）', () => {
  for (const m of big) {
    const y = cond(m), html = fs.readFileSync(path.join(ROOT, `calendar/${C.SHOWERS[m.shower].page}.html`), 'utf8');
    assert.ok(html.includes(`月齢は${y.age.toFixed(1)}`), `${m.shower} ${m.peak} 月齢`);
    assert.ok(html.includes(`高さ約${Math.round(y.radiant.alt)}°`), `${m.shower} ${m.peak} 放射点`);
  }
});

test('英語版の流星群ページは変えていない（日本語だけ足した）', () => {
  for (const id of ['perseids', 'geminids', 'quadrantids']) {
    const html = fs.readFileSync(path.join(ROOT, `en/calendar/${id}.html`), 'utf8');
    assert.ok(!html.includes('月齢'), id);
  }
});

/* ---- 各地の夜の帯（Q-2697） ---- */
const near = (ms, iso, min, m) => assert.ok(Math.abs(ms - Date.parse(iso)) <= min * 60000, `${m}: ${new Date(ms).toISOString()} / ${iso}`);
const bandsOf = (m, id) => Y.nightBands(m, C.SHOWERS[m.shower].radiant, Y.PLACES.find(p => p.id === id));
const q27 = big.find(m => m.shower === 'quadrantids');

test('場所を渡さない yearCondition は東京で、場所を渡すと変わる', () => {
  const r = C.SHOWERS.quadrantids.radiant;
  assert.deepEqual(Y.yearCondition(q27, r), Y.yearCondition(q27, r, Y.TOKYO));
  assert.ok(Y.yearCondition(q27, r, Y.PLACES.find(p => p.id === 'naha')).radiant.alt < Y.yearCondition(q27, r).radiant.alt - 3);
});

test('帯の東京の値が、頁の字（10 分に丸めた時刻）と 10 分以内で合う', () => {
  const b = bandsOf(q27, 'tokyo');
  near(b.radiant[0].from, '2027-01-03T22:30+09:00', 10, '放射点が昇る');
  near(b.dark[0].from, '2027-01-03T18:20+09:00', 10, '暗くなる');
  near(b.dark[0].to, '2027-01-04T05:20+09:00', 10, '明るくなる');
  near(b.moon[0].from, '2027-01-04T03:50+09:00', 10, '月が昇る');
});

test('帯の各地: 福岡・那覇の放射点が昇る時刻、札幌は沈まない（radiant.test.js と同じ値）', () => {
  near(bandsOf(q27, 'fukuoka').radiant.at(-1).from, '2027-01-03T23:28+09:00', 5, '福岡');
  near(bandsOf(q27, 'naha').radiant.at(-1).from, '2027-01-04T00:40+09:00', 5, '那覇');
  const s = bandsOf(q27, 'sapporo');
  assert.deepEqual(s.radiant, [{ from: s.from, to: s.to }]);
});

test('帯の端は、条件の変わる時刻か、18 時・翌 6 時', () => {
  let n = 0;
  for (const m of big) for (const p of Y.PLACES) {
    const b = Y.nightBands(m, C.SHOWERS[m.shower].radiant, p);
    assert.equal(b.to - b.from, 12 * 3600000);
    const up = t => Y.radiantAltAz(C.SHOWERS[m.shower].radiant, t, p).alt > 0;
    for (const x of b.radiant) {
      if (x.from > b.from) { assert.ok(up(x.from + 60000) && !up(x.from - 60000), `${m.peak} ${p.name}`); n++; }
      if (x.to < b.to) { assert.ok(!up(x.to + 60000) && up(x.to - 60000), `${m.peak} ${p.name}`); n++; }
    }
    // 1 分ごとに数えた暗い時間と同じ長さ
    const E = require('../tools/events.js');
    let min = 0; for (let t = b.from; t < b.to; t += 60000) if (E.sunAlt(t, p) < -18) min++;
    assert.ok(Math.abs(b.dark.reduce((s, x) => s + x.to - x.from, 0) / 60000 - min) <= 2, `${m.peak} ${p.name} 暗い時間`);
  }
  assert.ok(n >= 8, `${n}`);
});

test('頁の帯: 過ぎていない年ごとに 6 か所が並び、見ごろの日を持つ', () => {
  for (const id of ['perseids', 'geminids', 'quadrantids']) {
    const html = fs.readFileSync(path.join(ROOT, `calendar/${id}.html`), 'utf8');
    const charts = html.split('<div class="nb">').slice(1).map(x => x.split('</ul>')[0]);
    const modified = html.match(/"dateModified": "([0-9-]+)"/)[1];
    const all = big.filter(m => m.shower === id), ahead = all.filter(m => m.view.slice(0, 10) >= modified), rows = ahead.length ? ahead : all.slice(-1);
    assert.equal(charts.length, rows.length, id);
    for (const c of charts) assert.deepEqual([...c.matchAll(/<li><a [^>]*>([^<]+)</g)].map(x => x[1]), ['札幌', '仙台', '東京', '大阪', '福岡', '那覇']);
    for (const m of rows) assert.match(html, new RegExp(`<div data-date="${m.view.slice(0, 10)}"(?: data-end="[^"]+")?${m === rows.at(-1) ? ' data-last' : ''}><h3>`), m.view);
  }
});

/* ---- 帯の見やすい時間と、その場所の空へのリンク（Q-2704） ---- */
const chartsOf = html => html.split('<div class="nb">').slice(1).map(x => x.split('</ul>')[0].split('<li>').slice(1).map(li => ({
  name: li.match(/<a [^>]*>([^<]+)</)[1], href: li.match(/href="([^"]+)"/)[1].replace(/&amp;/g, '&'),
  said: li.match(/見やすい時間 ([^<]+)</)[1], shown: li.match(/class="nb-b[^>]*>(?:<i [^>]*><\/i>)*(?:<span [^>]*>)?([^<]+)</)[1] })));

test('見やすい時間: 東京の帯の値が、東京の文の「放射点が30°より高く、空も暗いのは」と同じ', () => {
  for (const id of ['perseids', 'geminids', 'quadrantids']) {
    const p = build('2026-12-01')(id), charts = chartsOf(p.body);
    const text = [...p.body.matchAll(/空も暗いのは([^<]*?)です。/g)].map(m => m[1].replace(/\d+日/g, '').replace(/(\d+)時(?:(\d+)分)?/g, (_, h, m) => `${h}:${m || '00'}`));
    assert.ok(charts.length > 0 && text.length === charts.length, id);
    charts.forEach((c, i) => { const t = c.find(x => x.name === '東京'); assert.equal(t.said, text[i], id); });
    for (const x of charts.flat()) assert.equal(x.shown, x.said, `${id} ${x.name}`);
  }
});

test('見やすい時間: 各地の両端で、空の暗さか放射点の高さ 30° が切り替わる。しぶんぎ座は東京より福岡、福岡より那覇が遅い', () => {
  const E = require('../tools/events.js');
  for (const m of big) for (const p of Y.PLACES) {
    const r = C.SHOWERS[m.shower].radiant, ok = t => E.sunAlt(t, p) < -18 && Y.radiantAltAz(r, t, p).alt >= 30, xs = Y.yearCondition(m, r, p).radHigh;
    assert.ok(xs.length > 0, `${m.peak} ${p.name}`);
    for (const x of xs) assert.ok(ok(x.from) && ok(x.to) && !ok(x.from - 300000) && !ok(x.to + 300000), `${m.peak} ${p.name}`);
  }
  const from = id => Y.yearCondition(q27, C.SHOWERS.quadrantids.radiant, Y.PLACES.find(p => p.id === id)).radHigh[0].from;
  assert.ok(from('tokyo') < from('fukuoka') && from('fukuoka') < from('naha'));
});

test('場所の名前の先は、その場所・その場所の見やすい時間の中・放射点の向き', () => {
  const { LOCS } = require('../data.js');
  for (const m of big) {
    const c = chartsOf(build(m.view.slice(0, 10))(m.shower).body)[0];
    assert.equal(c.length, Y.PLACES.length);
    for (const x of c) {
      const q = new URL(x.href, 'https://example.test/calendar/').searchParams, p = LOCS.find(l => l.id === q.get('loc')), t = Date.parse(q.get('t'));
      assert.equal(p && p.name, x.name);
      assert.equal(q.get('look'), `radiant:${C.SHOWERS[m.shower].radiant.join(',')}`);
      assert.ok(Y.yearCondition(m, C.SHOWERS[m.shower].radiant, p).radHigh.some(s => t >= s.from && t <= s.to), `${m.peak} ${x.name} ${q.get('t')}`);
      assert.ok(Math.abs(t - Date.parse(m.view)) <= 3600000, `${m.peak} ${x.name}`);
    }
  }
});

test('見やすい時間が無い場所は「なし」と出て、リンクは見ごろの時刻のまま', () => {
  const syd = require('../data.js').LOCS.find(l => l.id === 'sydney');
  Y.PLACES.push(syd);
  try {
    const x = chartsOf(build('2026-12-29')('quadrantids').body)[0].at(-1);
    assert.deepEqual([x.name, x.said, x.shown], ['シドニー', 'なし', '見やすい時間なし']);
    assert.ok(x.href.includes(encodeURIComponent(q27.view)));
  } finally { Y.PLACES.pop(); }
});

/* ---- 見ごろの夜が過ぎた年（Q-2701） ---- */
const build = BUILT => {
  const got = {};
  const { files } = C({ page: o => { got[o.file] = o; return ''; }, esc: String, BASE: '', UPDATED: O.CHECKED, BUILT });
  assert.ok(files.length > 0);
  return id => got[`calendar/${id}.html`];
};
/** 年を書いてある所ごとの年（「年ごとの月明かりと見ごろ」の表と出典を除く） */
function years(p) {
  const all = re => [...p.body.matchAll(re)].map(m => +m[1]);
  return {
    title: +p.title.match(/(\d{4})は/)[1], description: +p.description.match(/(\d{4})年/)[1],
    極大: all(/<b>(\d{4})年[^<]*<\/b> に極大/g), 送り: all(/>(\d{4})年の見ごろの星空をプラネタリウムで見る/g), 送りの先: all(/class="cta"[^>]*href="[^"]*?(\d{4})-/g),
    方角: all(/>(\d{4})年の見ごろには/g), 帯: all(/<h3>(\d{4})年\d+月\d+日の夜/g), 東京の表: all(/東京で (\d{4})年/g),
  };
}
const same = y => ({ title: y, description: y, 極大: [y], 送り: [y], 送りの先: [y], 方角: [y], 帯: [y], 東京の表: [y] });
const tipsOf = p => p.body.split('<h2>観察のこつ</h2>')[1].split('<h2>')[0];

test('作る日が 2026-12-29: ふたご座の頁は 2027 年、過ぎた 2026 年は年ごとの表にだけ残る', () => {
  const at = build('2026-12-29');
  for (const id of ['geminids', 'quadrantids', 'perseids']) assert.deepEqual(years(at(id)), same(2027), id);
  const g = at('geminids');
  assert.equal((tipsOf(g).match(/<ul>/g) || []).length, 1);
  assert.ok(tipsOf(g).includes('見ごろの時刻にも月が'), '2027 年は月明かりの注意が付く');
  assert.ok(g.body.includes('<h3>2026年（12月14日') && g.body.includes('<h3>2027年（12月15日'));
  assert.ok(!g.body.replace(/<h3>2026年（[\s\S]*?<\/p>/, '').replace(/<h2>出典<\/h2>[\s\S]*/, '').includes('2026年'));
});

test('作る日が 2027-01-05: 次の値がまだ無いしぶんぎ座の頁は、どこも 2027 年のまま', () => {
  const q = build('2027-01-05')('quadrantids');
  assert.deepEqual(years(q), same(2027));
  // 6 か所すべてが data-last（過ぎても隠れない）
  assert.equal((q.body.match(/data-date="2027-01-04" data-end="2027-01-04T05:56[^"]*" data-last/g) || []).length, 6);
});

test('過ぎたかどうかの境目は見ごろの夜の日: 当日は残り、翌日に次の年へ', () => {
  assert.deepEqual(years(build('2026-12-15')('geminids')).東京の表, [2026, 2027]);
  assert.equal(years(build('2026-12-15')('geminids')).title, 2026);
  assert.deepEqual(years(build('2026-12-16')('geminids')), same(2027));
});

test('一覧の頁も同じ夜を境目にする（「次の流星群」と、隠す日）', () => {
  for (const id of ['index', 'meteor-showers']) {
    const next = d => build(d)(id).body.match(/data-next="meteor">([^<]*)</)[1];
    assert.match(next('2026-12-15'), /ふたご座流星群/, id);
    assert.match(next('2026-12-29'), /しぶんぎ座流星群.*2027年1月3日の夜〜4日の明け方/, id);
    assert.match(build('2026-12-29')(id).body, /data-date="2026-12-15" data-end="2026-12-15T05:47[^"]*" data-kind="meteor"/, id);
  }
});

test('日本で見る夜: 見ごろの字から夜と終わりの時刻が決まり、天文カレンダーと tenmon.json（星空の入口が読む）で同じ', () => {
  const night = (s, y) => Y.watchNight(O.METEOR_PEAKS.find(m => m.shower === s && m.peak.startsWith(String(y))));
  assert.deepEqual([night('quadrantids', 2027).from, night('quadrantids', 2027).label], ['2027-01-03', '1月3日の夜〜4日の明け方']);
  assert.equal(night('geminids', 2026).label, '12月14日の夜〜15日の明け方');      // 「14日深夜」は 14 日の夜から
  assert.equal(night('eta-aquariids', 2027).label, '5月5日の夜〜8日の明け方');
  assert.equal(night('leonids', 2027).label, '11月17日の夜〜19日の明け方');
  assert.equal(night('orionids', 2026).label, null);                              // 日にちの無い見ごろ
  const j = require('../data/tenmon.json').events.filter(e => e.watch);
  assert.equal(j.length, O.METEOR_PEAKS.length);
  for (const m of O.METEOR_PEAKS) {
    const n = Y.watchNight(m), h = new Date(n.end + 9 * 3600e3).getUTCHours();
    assert.ok(n.end > Date.parse(m.view) && h >= 4 && h < 6, m.shower + m.view);
    assert.ok(j.some(e => e.watch.from === n.from && Date.parse(e.watch.end) === n.end && (e.watch.label || null) === n.label), m.shower);
  }
});

/* ---- 英語版の三大流星群のページも同じ夜（Q-2701） ---- */
const buildE = BUILT => {
  const { files } = require('../tools/calendar-pages-en.js')({ esc: String, BASE: '', UPDATED: O.CHECKED, BUILT, adFor: () => '', BEACON: '', mark: () => '' });
  return id => files.find(f => f.file === `en/calendar/${id}.html`).html;
};
function yearsEn(html) {
  const all = re => [...html.matchAll(re)].map(m => +m[1]);
  return {
    title: all(/<title>[^<]*?(\d{4})/g), og: all(/og:title" content="[^"]*?(\d{4})/g), description: all(/name="description" content="[^"]*?(\d{4})/g),
    ogDescription: all(/og:description" content="[^"]*?(\d{4})/g), peak: all(/peak <b>[^<]*?(\d{4})/g), cta: all(/>See the (\d{4}) peak-night sky/g),
    ctaTo: all(/class="cta"[^>]*href="[^"]*?lt=(\d{4})/g), table: all(/on the night of [^,]*, (\d{4})/g),
  };
}
const sameEn = y => Object.fromEntries(['title', 'og', 'description', 'ogDescription', 'peak', 'cta', 'ctaTo', 'table'].map(k => [k, [y]]));

test('英語版、作る日が 2026-12-29: 三大流星群はどこも 2027 年で、ふたご座に 2026 年が残らない', () => {
  const at = buildE('2026-12-29');
  for (const id of ['geminids', 'quadrantids', 'perseids']) assert.deepEqual(yearsEn(at(id)), sameEn(2027), id);
  assert.deepEqual([...at('geminids').matchAll(/.{0,40}2026.{0,20}/g)].map(m => m[0]).filter(x => !/dateModified|checked on|&copy;/.test(x)), []);
});

test('英語版、作る日が 2027-01-05: 次の値がまだ無いしぶんぎ座は、どこも 2027 年のまま', () => {
  const q = buildE('2027-01-05')('quadrantids');
  assert.deepEqual(yearsEn(q), sameEn(2027));
  assert.equal((q.match(/data-date="2027-01-04" data-last/g) || []).length, 3);   // 極大・送り・放射点の表
});

test('英語版の境目と一覧も日本語版と同じ夜', () => {
  assert.deepEqual(yearsEn(buildE('2026-12-15')('geminids')).table, [2026, 2027]);
  assert.deepEqual(yearsEn(buildE('2026-12-16')('geminids')), sameEn(2027));
  for (const id of ['index', 'meteor-showers']) {
    const next = d => buildE(d)(id).match(/data-next="meteor">([^<]*)</)[1];
    assert.match(next('2026-12-15'), /Geminids/, id);
    assert.match(next('2026-12-29'), /Jan 4, 2027.*Quadrantids/, id);
    const nights = h => [...h.matchAll(/data-date="([0-9-]+)"(?: data-end="[^"]+")? data-kind="meteor"/g)].map(m => m[1]).sort();
    assert.deepEqual(nights(buildE('2026-12-29')(id)), nights(build('2026-12-29')(id).body), id);
  }
});
