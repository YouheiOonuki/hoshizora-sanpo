'use strict';
/* 天文カレンダーのページ（calendar/）を作る。tools/build-pages.js から呼ばれる
 * - 日付の入ったデータは tools/official-events.js（国立天文台の発表）と、tools/computed-events.js（計算。接近・星の食・お月見・七夕・半影月食）から取る
 * - 本文は年によらない書き方にし、年ごとの日付は表として差しこむ
 * - 「この日の星空を見る」の時刻（見やすい時間帯）と放射点の高さは tools/events.js で計算する
 * - 過ぎた日付はページ内のスクリプトで隠す（検索エンジンにはすべて見えるよう HTML に書いておく） */
const A = require('../astro.js');
const O = require('./official-events.js');
const E = require('./events.js');
const { CONS, METEOR_SHOWERS: MS } = require('../data.js');
const Y = require('./meteor-year.js');
const R = require('../tsuki/moonrise.js');
const K = require('./computed-events.js');

const DEG = A.DEG, HOUR = 3600000, DAY = 86400000, JST = 9 * HOUR;
const YOBI = '日月火水木金土';
const PLANET_JP = { mercury: '水星', venus: '金星', mars: '火星', jupiter: '木星', saturn: '土星' };

/* ---------------- 流星群の年によらない情報 ----------------
 * radiant: 放射点のおおよその位置（data.js の METEOR_SHOWERS。名前も同じ所から）。放射点の高さの計算とプラネタリウムの向きに使う
 * parent: 母天体（国立天文台の解説ページで確認できたものだけ） */
const SHOWERS = {
  perseids: { name: MS.perseids.name, page: 'perseids', cons: ['per'], radiant: MS.perseids.radiant, season: '例年8月中旬（お盆のころ）',
    parent: 'スイフト・タットル彗星（109P/Swift-Tuttle）', naoj: 'https://www.nao.ac.jp/astro/basic/perseid.html', big: true,
    care: '夏の夜なので、虫よけと水分が要ります。',
    feature: '夏休みの時期で夜も寒くなく、毎年安定して多くの流星が見られます。放射点は夕方にはすでに地平線の上にあり、明け方に向かって高くなるので、夜半すぎから空が白み始めるまでが観察しやすい時間帯です。' },
  geminids: { name: MS.geminids.name, page: 'geminids', cons: ['gem'], radiant: MS.geminids.radiant, season: '例年12月中旬',
    parent: '小惑星フェートン（3200 Phaethon）。過去に彗星活動をしたことのある小惑星と考えられています', naoj: 'https://www.nao.ac.jp/astro/basic/geminid.html', big: true,
    feature: '年間で最も多くの流星が見られる流星群のひとつです。放射点はほぼ一晩中空にあるので、夕方から明け方まで流れ星を見るチャンスがあります。一年で最も寒い時期なので、防寒が要ります。' },
  quadrantids: { name: MS.quadrantids.name, page: 'quadrantids', cons: ['boo', 'dra'], radiant: MS.quadrantids.radiant, season: '例年1月上旬（年明けすぐ）',
    parent: '諸説あり、まだ確定していません。近年は小惑星 2003 EH1 が有力視されています', naoj: 'https://www.nao.ac.jp/astro/basic/quadrantid.html', big: true,
    care: '明け方は冷えこむので、手袋・帽子・ひざ掛けなどで防寒をしっかりと。',
    feature: '三大流星群のひとつですが、活動が活発な期間が短く、年によって流星数が大きく変わります。名前の「しぶんぎ座」はいまは使われていない星座の名前で、放射点はうしかい座とりゅう座の境界付近にあります。放射点は夜半すぎに高くなり、夜明け前が見ごろです。' },
  orionids: { name: 'オリオン座流星群', cons: ['ori'], season: '例年10月下旬' },
  leonids: { name: 'しし座流星群', cons: ['leo'], season: '例年11月中旬' },
  lyrids: { name: '4月こと座流星群', cons: ['lyr'], season: '例年4月下旬' },
  'eta-aquariids': { name: 'みずがめ座η（エータ）流星群', cons: ['aqr'], season: '例年5月上旬' },
  'delta-aquariids-s': { name: 'みずがめ座δ（デルタ）南流星群', cons: ['aqr'], season: '例年7月末〜8月はじめ' },
  'taurids-s': { name: 'おうし座南流星群', cons: ['tau'], season: '例年11月上旬' },
  'taurids-n': { name: 'おうし座北流星群', cons: ['tau'], season: '例年11月中旬' },
};
const conName = id => (CONS.find(c => c.id === id) || {}).jp || id;

/* ---------------- 日付・リンクの小道具 ---------------- */
/** ISO（+09:00 付き）または 'YYYY-MM-DD' → 日本時間の各部分 */
function parts(iso) {
  const ms = iso.length <= 10 ? Date.parse(iso + 'T00:00:00+09:00') : Date.parse(iso);
  const d = new Date(ms + JST);
  return { ms, y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: YOBI[d.getUTCDay()],
    hh: d.getUTCHours(), mm: String(d.getUTCMinutes()).padStart(2, '0'), date: d.toISOString().slice(0, 10), hasTime: iso.length > 10 };
}
const dayLabel = (iso, withYear = true) => { const p = parts(iso); return `${withYear ? p.y + '年' : ''}${p.m}月${p.d}日（${p.w}）`; };
const timeLabel = iso => { const p = parts(iso); return p.hasTime ? `${p.hh}時${p.mm === '00' ? '' : p.mm + '分'}` : ''; };
const isoJst = ms => new Date(ms + JST).toISOString().slice(0, 16) + '+09:00';
const midnightJst = date => Date.parse(date + 'T00:00:00+09:00');
/** プラネタリウムへのリンク（calendar/ から見た相対パス） */
const skyLink = (t, look, loc = 'tokyo') => `../?t=${encodeURIComponent(t)}&amp;loc=${loc}${look ? '&amp;look=' + encodeURIComponent(look) : ''}`;
const srcOf = key => O.SRC[key];

/** 満月を見るのによい時刻: 満月の瞬間が夜ならその時刻、昼なら近いほうの夜21時 */
function fullMoonView(at) {
  const p = parts(at);
  if (p.hh >= 18 || p.hh < 5) return at;
  return isoJst(midnightJst(p.date) + (p.hh >= 12 ? 21 : -3) * HOUR);
}
/** 惑星の現象を見るのによい時刻 */
function planetView(ev) {
  const mid = midnightJst(ev.date);
  if (ev.kind === 'opposition') return isoJst(mid + 23 * HOUR);
  let evening = ev.kind === 'elong-east';
  if (ev.kind === 'brightest') {                                   // 最大光度は、太陽の東にいれば夕方、西なら明け方
    const P = A.precessor(mid), p = A.planet(ev.planet, mid, P), s = A.sun(mid);
    evening = ((p.ra - s.ra + 3 * Math.PI) % (2 * Math.PI)) - Math.PI > 0;
  }
  return isoJst(Math.round(E.twilight(mid, evening) / 60000) * 60000);
}

/* ---------------- 計算で出す行（tools/computed-events.js）の字 ---------------- */
/** 10 分単位に丸めた時刻。基準の日の前の夜なら「前日」を付ける */
const about = (ms, date) => { const iso = isoJst(Math.round(ms / 600000) * 600000), p = parts(iso); return `${p.date < date ? '前日' : ''}${timeLabel(iso)}`; };
const minute = ms => { const p = parts(isoJst(Math.round(ms / 60000) * 60000)); return `${p.hh}時${+p.mm}分`; };
const magLabel = m => { const v = Math.round(m * 10) / 10; return `${v < 0 ? 'マイナス' : ''}${Math.abs(v).toFixed(1)}等`; };
const moonriseText = date => { const r = K.moonriseOn(date); return r ? `月の出 ${minute(r.ms)}（東京）` : ''; };
/** 惑星の行の、見る時刻の高さと明るさ（東京）。最大離角・最大光度は日の入り 30 分後か日の出 30 分前、衝は 23 時 */
function planetSight(ev) {
  if (ev.kind === 'opposition') { const ms = midnightJst(ev.date) + 23 * HOUR; return { ms, when: '23時', ...K.planetAt(ev.planet, ms) }; }
  const evening = parts(planetView(ev)).hh >= 12;
  return { when: evening ? '日の入り30分後' : '日の出30分前', ...K.dusk(ev.planet, ev.date, evening) };
}
const STAR_JP = { aldebaran: 'アルデバラン', regulus: 'レグルス', spica: 'スピカ', antares: 'アンタレス', pleiades: 'すばる' };
/** 出典: 国立天文台がその年の話題の頁を出していれば、それ */
const topic = (date, name) => [`sky${date.slice(0, 7)}-${name}`].filter(k => O.SRC[k]);
let computed = null;
/** tokyo: 東京での見え方だけを書いた行（英語版には出さない） */
function computedEvents() {
  if (computed) return computed;
  const { from, to } = O.COVERAGE, ev = [];
  for (const f of K.moonFestivals(from, to)) {
    const moon = f.id !== 'tanabata', rec = O.MOON_VIEWING.find(v => v.date === f.date), at21 = midnightJst(f.date) + 21 * HOUR;
    ev.push({ date: f.date, kind: 'moonview', chip: moon ? 'お月見' : '七夕', title: f.name, id: f.id, rec,
      sub: moon ? [moonriseText(f.date), rec && rec.note].filter(Boolean).join('。') : `東京では21時に、${['織姫星（ベガ）', '彦星（アルタイル）'].map((n, i) => {
        const s = K.starAt([[279.2347, 38.7837], [297.6958, 8.8683]][i], at21); return `${n}が${s.alt >= 75 ? '頭の真上近く' : R.dir16(s.az) + 'の空'}、高さ${Math.round(s.alt)}°`; }).join('。')}`,
      view: isoJst(at21), look: moon ? 'moon' : 'con:lyr', more: moon ? 'full-moon.html#otsukimi' : '', src: rec ? [rec.src] : topic(f.date, moon ? 'meigetsu' : 'tanabata') });
  }
  for (const m of K.meets(from, to)) {
    const names = m.planets.map(p => PLANET_JP[p.id]), dir = R.dir16(m.planets[0].az);
    const sub = m.moon ? `${dir}の空（東京）。${m.planets.map(p => `${PLANET_JP[p.id]}は高さ${Math.round(p.alt)}°で、月から${p.sep.toFixed(1)}°`).join('。')}`
      : `${dir}の空（東京）。高さ${Math.round(m.planets[0].alt)}°で、${names.join('と')}の間は${m.planets[0].sep.toFixed(1)}°`;
    ev.push({ date: m.date, at: isoJst(m.ms), kind: 'meet', chip: '接近', title: m.moon ? `月と${names.join('・')}が接近` : `${names.join('と')}が接近`,
      sub, view: isoJst(m.ms), look: m.planets[0].id, src: [], rec: m, tokyo: true });
  }
  for (const o of K.occultations(from, to)) {
    const v = o.view, late = v.ms > o.end;
    ev.push({ date: o.date, at: isoJst(Math.round(v.ms / 600000) * 600000), kind: 'occult', chip: '星の食', title: `${STAR_JP[o.star]}食`,
      sub: `東京では${about(o.start, o.date)}ごろ〜${about(o.end, o.date)}ごろ、月が${o.star === 'pleiades' ? 'すばるの明るい星' : STAR_JP[o.star]}をかくす。${late
        ? `月が低い時刻で（高さ${Math.round(o.endAlt)}°以下）、${about(v.ms, o.date)}には${R.dir16(v.az)}の空、高さ${Math.round(v.alt)}°で月のすぐそばに見える`
        : `${about(v.ms, o.date)}の月は${R.dir16(v.az)}の空、高さ${Math.round(v.alt)}°`}`,
      view: isoJst(Math.round(v.ms / 600000) * 600000), look: 'moon', src: o.star === 'pleiades' ? topic(o.date, 'subaru') : [], rec: o, tokyo: true });
  }
  for (const p of K.penumbral(from, to).filter(p => p.visible)) {
    const at = isoJst(Math.round(p.max / 60000) * 60000);
    ev.push({ date: p.date, at, kind: 'eclipse', chip: '月食', title: '半影月食',
      sub: `この時刻に最大。月は${R.dir16(p.az)}の空、高さ${Math.round(p.alt)}°（東京）。${p.magnitude < 0.7 ? '見た目では暗くなったと分からない' : '月のはしがわずかに暗くなる'}`,
      view: at, look: 'moon', more: 'lunar-eclipse.html', src: ['eclipsedb'], rec: { body: 'moon', type: '半影月食', japan: 'visible', ...p }, tokyo: true });
  }
  return computed = ev;
}


/** 食の、日本での見え方の言い方。lab の site/common/data.js の JAPAN_LABEL と、購読用の予定（tools/build-ics.js）も同じ字 */
const JAPAN_LABEL = { visible: '日本で見られる', partial: '日本では欠けたまま沈む', central: '日本付近で中心食', none: '日本では見られない' };

/* ---------------- 全イベントを1本の日付順リストに ---------------- */
function allEvents() {
  const ev = [];
  const noteOf = date => O.MOON_NOTES.find(n => n.date === date);
  for (const r of O.MOON_PHASES) {
    const p = parts(r.at), full = r.type === 'full', note = full && noteOf(p.date);
    ev.push({ date: p.date, at: r.at, kind: full ? 'full' : 'new', chip: full ? '満月' : '新月',
      title: full ? '満月' : '新月', sub: full ? [moonriseText(p.date), note && note.note].filter(Boolean).join('。') : '',   // 新月はどの行も同じ文になるので、副題を持たない（D879）
      view: full ? fullMoonView(r.at) : isoJst(midnightJst(p.date) + 21 * HOUR), look: full ? 'moon' : 'az:180',
      more: full ? 'full-moon.html' : 'new-moon.html', src: note ? [r.src, note.src] : [r.src] });
  }
  ev.push(...computedEvents());
  for (const m of O.METEOR_PEAKS) {
    const s = SHOWERS[m.shower];
    ev.push({ date: parts(m.peak).date, until: parts(isoJst(Y.watchNight(m).end)).date, at: m.peak.length > 10 ? m.peak : null, kind: 'meteor', chip: '流星群', shower: m.shower,
      title: `${s.name}が極大`, sub: `見ごろは${m.best}。${m.rate}。${m.moon}`,
      view: m.view, look: s.radiant ? `radiant:${s.radiant.join(',')}` : `con:${s.cons[0]}`,
      more: s.page ? `${s.page}.html` : `meteor-showers.html#${m.shower}`, src: [m.src], rec: m });
  }
  for (const e of O.ECLIPSES) {
    const vis = JAPAN_LABEL[e.japan];
    ev.push({ date: e.date, dateLabel: e.dateLabel, kind: 'eclipse', chip: e.body === 'sun' ? '日食' : '月食', title: `${e.type}（${vis}）`,
      sub: e.note || '', more: e.body === 'sun' ? 'solar-eclipse.html' : 'lunar-eclipse.html', src: [e.src], rec: e });
  }
  for (const pe of O.PLANET_EVENTS) {
    const jp = PLANET_JP[pe.planet], sight = planetSight(pe);
    const title = pe.kind === 'opposition' ? `${jp}が衝（見ごろ）` : pe.kind === 'brightest' ? `${jp}が最大光度`
      : pe.kind === 'elong-east' ? `${jp}が東方最大離角` : `${jp}が西方最大離角`;
    const sub = pe.kind === 'opposition' ? '一晩中見え、一年でいちばん明るく大きく見えるころ'
      : pe.kind === 'brightest' ? `いちばん明るく輝くころ${pe.note ? '（' + pe.note + '）' : ''}`
      : `${pe.kind === 'elong-east' ? '夕方の西の空' : '明け方の東の空'}${sight.alt >= K.LOW ? 'で太陽から最も離れ、見つけやすいころ' : '。低くて見つけにくい'}（東京では${sight.when}に高さ${sight.alt.toFixed(1)}°）`;
    ev.push({ date: pe.date, kind: 'planet', chip: '惑星', title, sub: sub + (pe.note && pe.kind !== 'brightest' ? `。${pe.note}` : ''),
      view: planetView(pe), look: pe.planet, more: 'planets.html', src: [pe.src], rec: pe, sight });
  }
  return ev.filter(e => e.date >= O.COVERAGE.from && e.date <= O.COVERAGE.to || e.kind === 'eclipse')
    .sort((a, b) => (a.date + (a.at || '')).localeCompare(b.date + (b.at || '')));
}

/* ---------------- 部品 ---------------- */
/** 過ぎたかどうかを見る日（data-date）。流星群は見ごろの夜が明ける日（極大が夕方の年は、見ごろが翌日の未明になる）。この日が今日より前なら過ぎた */
const endOf = e => e.until || e.date;
/** 流星群は、日にちだけでなく見ごろの終わりの時刻でも隠す（data-end。日本語のページだけ） */
const whenOf = e => ` data-date="${endOf(e)}"${e.kind === 'meteor' ? ` data-end="${isoJst(Y.watchNight(e.rec).end)}"` : ''}`;
/** 過ぎた日付を隠し、「次の〜」を入れるスクリプトの中身（英語版と共用）。now: 今日とみなす時刻の式。この日（UTC の日付）より前を隠す */
const pastJs = now => `var t=new Date(${now}).toISOString().slice(0,10);
document.querySelectorAll('[data-date]').forEach(function(e){var x=e.getAttribute('data-end');if(e.getAttribute('data-date')<t||x&&Date.parse(x)<=Date.now())e.classList.add('past');});
document.querySelectorAll('[data-empty]').forEach(function(b){if(b.querySelector('[data-date]:not(.past)'))return;var m=b.getAttribute('data-empty');
if(!m){b.classList.add('past');return;}var p=document.createElement('p');p.className='lead';p.textContent=m;b.appendChild(p);});
document.querySelectorAll('[data-next]').forEach(function(s){var k=s.getAttribute('data-next'),e=document.querySelector('[data-kind="'+k+'"]:not(.past)');if(e)s.textContent=e.getAttribute('data-summary');});`;
const PAST_SCRIPT = `<script>
/* 過ぎた日付を隠す（日本時間の今日より前）。すべて隠れた表には data-empty の案内を出し、案内が空なら（月の見出しなど）まるごと隠す */
(function(){${pastJs('Date.now()+324e5')}
})();
</script>`;
/* 三大流星群のページに、これからの年が 2 つ以上並ぶときだけ付ける: 前の年が隠れたら、題の年も次の年にする */
const TITLE_SCRIPT = `<script>
(function(){var c=document.querySelector('.mcard:not(.past),.mcard[data-last]');if(c)document.title=document.title.replace(/\\d{4}/,c.getAttribute('data-date').slice(0,4));})();
</script>`;

function sourceList(keys, esc) {
  const uniq = [...new Set(keys)].filter(Boolean);
  return `<h2>出典</h2><ul class="src">${uniq.map(k => { const [n, u] = srcOf(k); return `<li><a href="${u}">${esc(n)}</a></li>`; }).join('')}</ul>
<p class="lead">クレジット：国立天文台。日時はすべて日本時間です（${O.CHECKED} に確認）。流星群の極大日時は、国立天文台が国際流星機構（IMO）の予報をもとに掲載しているものです。プラネタリウムの星空と「見やすい時刻」、月の出、惑星の高さと明るさ、接近、星の食、半影月食、伝統的七夕と十三夜の日付は、ほしぞらさんぽの計算によるめやすです。</p>`;
}
/** 頭の「次の流星群」の字: 極大の時刻は昼のことがあるので、空を見る夜（watchNight）と見ごろを出す。三大流星群は東京の見やすい時間（放射点が 30° より高く、空も暗い）も */
function meteorSummary(e) {
  const p = parts(e.rec.view), s = SHOWERS[e.shower], b = e.rec.best;
  const night = Y.watchNight(e.rec).label, best = night ? b : `${dayLabel(e.rec.peak)}ごろ（${b}）`;
  const spans = s.big ? Y.yearCondition(e.rec, s.radiant).radHigh : [];
  const at = (ms, day) => { const t = parts(isoJst(Math.round(ms / 600000) * 600000)); return `${day ? t.d + '日' : ''}${t.hh}時${t.mm === '00' ? '' : t.mm + '分'}`; };
  const tokyo = spans.map(x => { const two = Y.jst(x.from).d !== Y.jst(x.to).d; return `${at(x.from, two)}〜${at(x.to, two)}`; }).join('と');
  return `${s.name}　${night ? `${p.y}年${night}。` : ''}見ごろは${best}${tokyo ? `。東京では${tokyo}が見やすい` : ''}`;
}
function eventItem(e, esc, { withYear = false } = {}) {
  const summary = e.kind === 'meteor' ? meteorSummary(e) : `${dayLabel(e.at || e.date, true)}${e.at ? ' ' + timeLabel(e.at) : ''}　${e.title}`;
  return `<li class="ev ev-${e.kind}"${whenOf(e)} data-kind="${e.kind}" data-summary="${esc(summary)}">
  <div class="ev-date">${e.dateLabel ? esc(e.dateLabel.replace(/^\d+年/, '')) : dayLabel(e.date, withYear)}${e.at ? `<small>${timeLabel(e.at)}${['meteor', 'meet', 'occult'].includes(e.kind) ? 'ごろ' : ''}</small>` : ''}</div>
  <div class="ev-body"><span class="chip">${e.chip}</span> ${e.kind === 'meet' ? esc(e.title) : `<b>${esc(e.title)}</b>`}${e.kind === 'meet' ? `<span class="ev-links"><a href="${skyLink(e.view, e.look)}">星空を見る →</a></span>` : ''}${e.sub ? `<span class="ev-sub">${esc(e.sub)}</span>` : ''}
    ${e.kind === 'meet' ? '' : `<span class="ev-links">${e.view ? `<a href="${skyLink(e.view, e.look)}">この日の星空を見る →</a>` : ''}${e.more ? `<a href="./${e.more}">くわしく</a>` : ''}</span>`}</div>
</li>`;
}
const monthKey = d => d.slice(0, 7);

/** 「カレンダーに登録」（yorozu-plans ROADMAP 7.14 の 2、K129）。購読用の data/tenmon.ics（tools/build-ics.js）と共通の手順ページ /calendar-help.html */
const ICS_PATH = 'yorozu-craft.com/hoshizora-sanpo/data/tenmon.ics';
function subscribeBox() {
  return `<section class="box cal-sub no-print" id="calendar-subscribe" aria-labelledby="h-cal-sub">
<p><b id="h-cal-sub">カレンダーに登録</b></p>
<p>新月・上弦・満月・下弦、流星群の極大、日食・月食、星の食、中秋の名月、十三夜、伝統的七夕を、スマホやパソコンのカレンダーで購読できます。国立天文台の発表を見て予定を足すと、登録したカレンダーにも入ります。</p>
<p><a class="btn" href="webcal://${ICS_PATH}">カレンダーに登録する</a></p>
<p><label for="ics-url">URL（Google カレンダーの「URL で追加」に貼る）</label><br><input id="ics-url" type="text" readonly value="https://${ICS_PATH}" onfocus="this.select()"></p>
<p class="lead"><a href="../../calendar-help.html">Google カレンダー・iPhone・Outlook での登録のしかた。</a>データは CC0 で、各予定の説明に出典があります。</p>
</section>`;
}

/** 次の食の、主な町での見え方（月食・日食のページの頭。英語版と共用）。食ごとに入れておき、過ぎると次の食が出る（pages.css の .one） */
const TOWN_WORDS = {
  ja: { head: ['', '見え方', '最大の時の高さ'], sun: ['', '始め', '最大', '終わり', '食分'], begin: '始め', total: '皆既', max: '最大', end: '終わり', mag: '食分', sep: '　', all: '始めから終わりまで見える', after: t => `終わりまで見える（${t} に月の入り）`,
    cut: t => `欠けたまま ${t} に沈む`, dark: t => `皆既になって ${t} に沈む`, none: '沈んだ後', ring: (a, b) => `金環 ${a}〜${b}`, town: n => n },
  en: { head: ['', 'What you see', 'Moon’s height at maximum'], sun: ['', 'Begins', 'Maximum', 'Ends', 'Mag.'], begin: 'Begins', total: 'Total', max: 'Maximum', end: 'Ends', mag: 'magnitude', sep: ', ', all: 'Visible from start to finish', after: t => `Visible to the end (Moon sets ${t})`,
    cut: t => `Moon sets partly eclipsed at ${t}`, dark: t => `Moon sets at ${t}, just after totality begins`, none: 'Already set', ring: (a, b) => `Annular ${a}–${b}`,
    town: n => ({ 札幌: 'Sapporo', 東京: 'Tokyo', 福岡: 'Fukuoka', 那覇: 'Naha', 石垣島: 'Ishigaki' })[n] },
};
function townTables(body, lang) {
  const w = TOWN_WORDS[lang], min = v => +v.split(':')[0] * 60 + +v.split(':')[1], dash = lang === 'ja' ? '〜' : '–';
  const table = (head, rows) => `<div class="scroll" tabindex="0"><table class="evtable"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  const moon = s => {
    const see = p => !p.set ? w.all : s.end && min(p.set) >= min(s.end) ? w.after(p.set) : s.totalStart && min(p.set) > min(s.totalStart) ? w.dark(p.set) : w.cut(p.set);
    const line = [`${w.begin} ${s.start}`, s.totalStart ? `${w.total} ${s.totalStart}${dash}${s.totalEnd || ''}` : '', s.max ? `${w.max} ${s.max}${lang === 'ja' ? `（${w.mag} ${s.mag}）` : ` (${w.mag} ${s.mag})`}` : '', s.end ? `${w.end} ${s.end}` : ''].filter(Boolean).join(w.sep);
    return `<p class="num">${line}</p>` + table(w.head, Object.entries(s.towns).map(([n, p]) => `<tr><th>${w.town(n)}</th><td>${see(p)}</td><td class="num">${p.alt === null ? w.none : Math.round(p.alt) + '°'}</td></tr>`));
  };
  const sun = s => table(w.sun, Object.entries(s).map(([n, p]) => `<tr><th>${w.town(n)}</th><td class="num">${p.start}</td><td class="num">${p.max}${p.ring ? `<br><small>${w.ring(...p.ring)}</small>` : ''}</td><td class="num">${p.end}</td><td class="num">${p.mag.toFixed(2)}</td></tr>`));
  return `<div class="one towns">${Object.entries(body === 'moon' ? O.LUNAR_STAGES : O.SOLAR_STAGES).map(([d, s]) => `<div data-date="${d}">${body === 'moon' ? moon(s) : sun(s)}</div>`).join('')}</div>`;
}
/** 日本で見られる次の皆既月食（日付の字は言語ごと） */
const totalMoons = (label, partial) => `<span class="one">${O.ECLIPSES.filter(e => e.type === '皆既月食' && O.LUNAR_STAGES[e.date]).map(e => `<span data-date="${e.date}">${label(e.date)}${e.japan === 'partial' ? partial : ''}</span>`).join('')}</span>`;

/** 流星群のページを最後に作り直した日。確認日（UPDATED）と遅いほうを、「次の〜」を選ぶ基準と三大流星群の dateModified に使う */
const MODIFIED_SHOWERS = '2026-12-30';
/** 作る日から見た「これから」（英語版と共用） */
function ahead(UPDATED, BUILT = MODIFIED_SHOWERS) {
  const today = [UPDATED, BUILT].sort().at(-1), upcoming = e => endOf(e) >= today;
  /** 三大流星群のページに載せる年。見ごろの夜がまだ過ぎていない年（全部過ぎていれば直近の年）。
   * 開いた日に過ぎた年は pastJs が data-date で隠し、最後の年（data-last）は次の予報が入るまで残す（pages.css の .past） */
  function showing(rows, attr = whenOf) {
    const next = rows.filter(upcoming), live = next.length ? next : rows.slice(-1);
    const when = e => `${attr(e)}${e === live.at(-1) ? ' data-last' : ''}`;
    /** 次の 1 つの夜だけを出す所（プラネタリウムへの送り・方角・放射点の表・こつ）。年ごとに入れておき、前の年が過ぎると次の年が出る（pages.css の .one） */
    const one = (tag, f) => `<${tag} class="one">${live.map(f).join('')}</${tag}>`;
    return { live, when, one, script: live.length > 1 ? TITLE_SCRIPT : '' };
  }
  return { today, upcoming, showing };
}

/* ---------------- ページ ---------------- */
module.exports = function buildCalendar({ page, esc, BASE, UPDATED, BUILT }) {
  const { today, upcoming, showing } = ahead(UPDATED, BUILT);
  const events = allEvents();
  const files = [];
  // 天文カレンダーは全ページに英語版（en/calendar/、tools/calendar-pages-en.js）がある
  const add = (file, title, description, body, jsonld, { paper, script = '' } = {}) => files.push({ file, html: page({ rel: '../', file, title, description, current: 'calendar/', body: body + PAST_SCRIPT + script, jsonld, alt: 'en/' + file, paper, src: 'tools/calendar-pages.js' }) });
  const crumbs = (label) => `<div class="crumbs"><a href="../">ほしぞらさんぽ</a> ／ <a href="./">天文カレンダー</a> ／ ${esc(label)}</div>`;
  const breadcrumb = (name, file) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'ほしぞらさんぽ', item: BASE },
    { '@type': 'ListItem', position: 2, name: '天文カレンダー', item: BASE + 'calendar/' },
    { '@type': 'ListItem', position: 3, name, item: BASE + file }] });
  const nextOf = kind => events.find(e => e.kind === kind && upcoming(e));
  const summaryOf = e => e ? e.kind === 'meteor' ? meteorSummary(e) : `${dayLabel(e.at || e.date)}${e.at ? ' ' + timeLabel(e.at) : ''}　${e.title}` : '';
  const yFrom = O.COVERAGE.from.slice(0, 4), yTo = O.COVERAGE.to.slice(0, 4);

  /* ---- 一覧 ---- */
  {
    const inRange = events.filter(e => e.date >= O.COVERAGE.from && e.date <= O.COVERAGE.to);
    const months = [...new Set(inRange.map(e => monthKey(e.date)))];
    const list = months.map(mk => {
      const [y, m] = mk.split('-');
      return `<section class="month" data-empty=""><h2>${+y}年${+m}月</h2><ul class="evlist">${inRange.filter(e => monthKey(e.date) === mk).map(e => eventItem(e, esc)).join('')}</ul></section>`;
    }).join('\n');
    const nf = nextOf('full'), nn = nextOf('new'), nm = nextOf('meteor');
    const body = `<div class="crumbs no-print"><a href="../">ほしぞらさんぽ</a> ／ 天文カレンダー</div>
<h1>天文カレンダー ${yFrom}–${yTo}<small>流星群・満月・新月・日食・月食・惑星の見ごろ</small></h1>
<p class="lead">これから見られる主な天文現象を日付順にまとめました。「この日の星空を見る」を押すと、プラネタリウムがその日時・その方角の空（東京）でひらきます。満月・新月・日食・月食・流星群・惑星の日付は国立天文台の発表、接近・星の食・月の出は計算です。</p>
<div class="box next">
  <div><span class="chip">次の満月</span> <span data-next="full">${esc(summaryOf(nf))}</span></div>
  <div><span class="chip">次の新月</span> <span data-next="new">${esc(summaryOf(nn))}</span></div>
  <div><span class="chip">次の流星群</span> <span data-next="meteor">${esc(summaryOf(nm))}</span></div>
</div>
<nav class="toc no-print" aria-label="解説ページ"><a href="./full-moon.html">満月カレンダー</a><a href="./new-moon.html">新月カレンダー</a><a href="./meteor-showers.html">流星群カレンダー</a><a href="./perseids.html">ペルセウス座流星群</a><a href="./geminids.html">ふたご座流星群</a><a href="./quadrantids.html">しぶんぎ座流星群</a><a href="./lunar-eclipse.html">月食</a><a href="./solar-eclipse.html">日食</a><a href="./planets.html">惑星の見ごろ</a><a href="../tsuki/">月の出・月の入り</a></nav>
${list}
${subscribeBox()}
<p class="lead">${yTo}年12月より先の現象は、国立天文台が暦要項（毎年2月に翌年分を発表）や「ほしぞら情報」で発表したあとに追加します。</p>
${sourceList(inRange.flatMap(e => e.src), esc)}`;
    add('calendar/index.html', `天文カレンダー${yFrom}-${yTo}｜流星群・満月・日食月食・惑星の見ごろ｜ほしぞらさんぽ`,
      `${yFrom}〜${yTo}年の主な天文現象を日付順に。流星群の極大、満月・新月、日食・月食、惑星の見ごろを国立天文台の発表にもとづいて掲載。その日時の星空をプラネタリウムで見られます。`, body,
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '天文カレンダー', url: BASE + 'calendar/', inLanguage: 'ja' }, { paper: true });
  }

  /* ---- 満月・新月 ---- */
  // メモの列は満月だけ（行ごとに違う注記が入る）。新月は全部の行が同じ文になるので列を持たず、表の前に 1 文（ROADMAP 7.269 Q-1094）
  const moonTable = (kind) => {
    const rows = events.filter(e => e.kind === kind), memo = kind === 'full';
    return `<div class="scroll" tabindex="0" data-empty="次の予定は、国立天文台の発表を確認してから掲載します。"><table class="evtable"><thead><tr><th>日付</th><th>時刻</th>${memo ? '<th>月の出（東京）</th>' : ''}<th><span class="visually-hidden">プラネタリウム</span></th>${memo ? '<th>メモ</th>' : ''}</tr></thead><tbody>${rows.map(e =>
      `<tr data-date="${e.date}" data-kind="${kind}" data-summary="${esc(summaryOf(e))}"><td>${dayLabel(e.date)}</td><td class="num">${timeLabel(e.at)}</td>${memo ? `<td class="num">${minute(K.moonriseOn(e.date).ms)}</td>` : ''}<td><a href="${skyLink(e.view, e.look)}">星空を見る →</a></td>${memo ? `<td class="memo">${esc((O.MOON_NOTES.find(n => n.date === e.date) || { note: '' }).note)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
  };
  {
    const nf = nextOf('full');
    const viewings = events.filter(e => e.kind === 'moonview' && e.look === 'moon');
    const views = viewings.map(e => `<tr data-date="${e.date}"><td>${dayLabel(e.date)}</td><td>${esc(e.title)}</td><td class="num" data-th="月の出（東京）">${minute(K.moonriseOn(e.date).ms)}</td><td>${esc(e.rec && e.rec.note || '')}</td><td><a href="${skyLink(e.view, e.look)}">星空を見る →</a></td></tr>`).join('');
    const body = `${crumbs('満月カレンダー')}
<h1>満月カレンダー<small>次の満月はいつ？ ${yFrom}–${yTo}年の満月の日時</small></h1>
<div class="box next"><div><span class="chip">次の満月</span> <span data-next="full">${esc(summaryOf(nf))}</span></div></div>
${moonTable('full')}
<h2>満月とは</h2>
<p>月は太陽の光を反射して光っています。地球から見て月が太陽とちょうど反対の方向にきた瞬間が「満月（望）」です。上の表の時刻はその瞬間で、満月の日とは、この瞬間をふくむ日のことです。時刻が昼間でも、その前後の夜の月はほとんど満月の形に見えます。</p>
<p>満月は、日の入りのころに東の空から昇り、真夜中に南の空高くを通って、日の出のころ西の空に沈みます。一晩中見えるので、お子さんと月を見るならいちばん見つけやすい時期です。</p>
<h2>地球に近い満月・遠い満月</h2>
<p>月の通り道（軌道）は少しだけ楕円なので、地球との距離は満月ごとに変わります。地球に近いときの満月は少し大きく明るく見え、「スーパームーン」と呼ばれることもあります。表のメモ欄に、その年でいちばん近い・遠い満月を書いています。</p>
<h2 id="otsukimi">お月見（中秋の名月・十三夜）</h2>
<p>「中秋の名月」は、明治5年まで使われていた暦（太陰太陽暦）の8月15日の夜の月です。この日は新月の日を1日目として数えるため、天文学でいう満月の日と1〜2日ずれることがよくあります。「十三夜」は同じ暦の9月13日の夜の月で、日本独自のお月見の風習です。</p>
<div class="scroll" tabindex="0" data-empty="次のお月見の日付は、国立天文台の発表を確認してから掲載します。"><table class="evtable stack"><thead><tr><th>日付</th><th>名前</th><th>月の出（東京）</th><th>メモ</th><th><span class="visually-hidden">プラネタリウム</span></th></tr></thead><tbody>${views}</tbody></table></div>
<h2>月を観察するときは</h2>
<p>月は道具がなくても楽しめますが、双眼鏡を使うとクレーターや「うさぎのもちつき」の模様がよく見えます。満月より、半月のころのほうが、影のおかげでクレーターの凹凸がくっきり見えます。<a href="./new-moon.html">新月カレンダー</a>もあわせてどうぞ。</p>
${sourceList([...O.MOON_PHASES.map(r => r.src), ...O.MOON_NOTES.map(n => n.src), ...viewings.flatMap(e => e.src)], esc)}`;
    add('calendar/full-moon.html', `満月カレンダー${yFrom}-${yTo}｜次の満月はいつ？中秋の名月も｜ほしぞらさんぽ`,
      `次の満月はいつ？${yFrom}〜${yTo}年の満月の日時を国立天文台の暦要項にもとづいて一覧に。地球に近い満月、中秋の名月・十三夜の日付も。その夜の月をプラネタリウムで見られます。`, body,
      breadcrumb('満月カレンダー', 'calendar/full-moon.html'));
  }
  {
    const nn = nextOf('new');
    const body = `${crumbs('新月カレンダー')}
<h1>新月カレンダー<small>星がいちばんよく見える夜はいつ？ ${yFrom}–${yTo}年の新月</small></h1>
<div class="box next"><div><span class="chip">次の新月</span> <span data-next="new">${esc(summaryOf(nn))}</span></div></div>
<p>新月の前後は月明かりが無く、暗い星まで見えます。</p>
${moonTable('new')}
<h2>新月とは</h2>
<p>月が太陽と同じ方向にきた瞬間が「新月（朔）」です。月は太陽の光が当たっていない側を地球に向けているうえ、太陽といっしょに昇って沈むので、夜空に月は見えません。</p>
<h2>星空観察は新月の前後がねらい目</h2>
<p>月明かりは想像以上に明るく、満月のころは暗い星や天の川がほとんど見えなくなります。新月をはさんだ前後数日は月明かりがないので、天の川や暗い星座、流れ星を見るのにいちばん向いています。キャンプや星空観察の予定を立てるときの目安にしてください。「星空を見る」を押すと、その夜21時の南の空（東京）がプラネタリウムでひらきます。</p>
${sourceList(O.MOON_PHASES.map(r => r.src), esc)}`;
    add('calendar/new-moon.html', `新月カレンダー${yFrom}-${yTo}｜星空観察に向いた日はいつ？｜ほしぞらさんぽ`,
      `${yFrom}〜${yTo}年の新月の日時を国立天文台の暦要項にもとづいて一覧に。月明かりのない新月前後は、天の川や流れ星を見るのにいちばん向いた時期です。`, body,
      breadcrumb('新月カレンダー', 'calendar/new-moon.html'));
  }

  /* ---- 流星群 ---- */
  const meteorRows = (id) => events.filter(e => e.kind === 'meteor' && (!id || e.shower === id));
  /** 流星群の予報（スマホでも読めるよう、表ではなくカードで並べる） */
  const meteorTable = (rows, withName, when = whenOf) => `<div class="mcards" data-empty="次の極大の予報は、国立天文台の発表を確認してから掲載します。">${rows.map(e => {
    const r = e.rec, s = SHOWERS[e.shower];
    const peak = `${dayLabel(r.peak)}${r.peak.length > 10 ? ' ' + timeLabel(r.peak) + 'ごろ' : 'ごろ'}`;
    return `<div class="box mcard"${when(e)} data-kind="meteor" data-summary="${esc(summaryOf(e))}">
  <div class="mcard-h">${withName ? `<a href="./${s.page ? s.page + '.html' : 'meteor-showers.html#' + e.shower}">${esc(s.name)}</a>　` : ''}<b>${peak}</b> に極大</div>
  <dl class="info"><dt>見ごろ</dt><dd>${esc(r.best)}</dd><dt>流星数のめやす</dt><dd>${esc(r.rate)}</dd><dt>月の条件</dt><dd>${esc(r.moon)}</dd></dl>
  <a href="${skyLink(e.view, e.look)}">見ごろの星空をプラネタリウムで見る →</a>
</div>`;
  }).join('')}</div>`;
  /** 放射点の高さ（東京、その年の極大の夜） */
  function radiantTable(s, rec) {
    const base = midnightJst(parts(rec.view).date);                // 見ごろの日の0時
    const [ra, dec] = A.precessor(base)(s.radiant[0] * DEG, s.radiant[1] * DEG);
    const hours = [-4, -2, 0, 2, 4];
    const cells = hours.map(h => {
      const ms = base + h * HOUR, lst = A.lstRad(ms, E.TOKYO.lon);
      const alt = A.altAz(Math.sin(dec), Math.cos(dec), ra, lst, Math.sin(E.TOKYO.lat * DEG), Math.cos(E.TOKYO.lat * DEG))[0] / DEG;
      const sun = E.sunAlt(ms);
      return `<td class="num">${alt < 0 ? '地平線の下' : Math.round(alt) + '°'}${sun > -12 ? '<br><small>空が明るい</small>' : ''}</td>`;
    });
    const p = parts(rec.view);
    return `<div class="scroll" tabindex="0"><table class="evtable"><thead><tr><th>時刻</th>${hours.map(h => `<th>${(h + 24) % 24}時</th>`).join('')}</tr></thead>
<tbody><tr><th>放射点の高さ</th>${cells.join('')}</tr></tbody></table></div>
<p class="lead">東京で ${p.y}年${p.m}月${p.d}日の0時前後に見たときの計算値（ほしぞらさんぽの計算によるめやす）。放射点が高いほど、たくさんの流星が見えます。</p>`;
  }
  /** 各地の夜の帯（18 時〜翌 6 時。yorozu-plans Q-2697）。過ぎた年の図は when（data-date）で隠れる。
   * 帯の下は見やすい時間（東京の文と同じ yearCondition の radHigh を、同じ 10 分の丸めで）、場所の名前はその場所の空へのリンク（Q-2704） */
  function bandChart(s, e, when) {
    const all = Y.PLACES.map(p => ({ p, b: Y.nightBands(e.rec, s.radiant, p), best: Y.yearCondition(e.rec, s.radiant, p).radHigh })), { from, to } = all[0].b;
    const hm = ms => { const t = Y.jst(Math.ceil(ms / 60000) * 60000);   // 分は切り上げ（プラネタリウムの「昇る」時刻と同じ）
      return `${t.h}:${String(t.min).padStart(2, '0')}`; };
    const pct = ms => +((ms - from) / (to - from) * 100).toFixed(2);
    const bar = (cls, x, label = '') => `<i class="${cls}" style="left:${pct(x.from)}%;width:${+(pct(x.to) - pct(x.from)).toFixed(2)}%">${label}</i>`;
    const say = (name, xs) => xs.length ? `${name} ${xs.map(x => `${hm(x.from)}〜${hm(x.to)}`).join('と')}` : `${name} なし`;
    const hm10 = ms => hm(Math.round(ms / 600000) * 600000);
    const bestText = xs => xs.map(x => `${hm10(x.from)}〜${hm10(x.to)}`).join('と');
    /** 見やすい時間の行: 時刻の字は線の始まりの下（右の端では、はみ出さない所まで左へ） */
    const best = xs => xs.length
      ? `<span class="nb-b" aria-hidden="true">${xs.map(x => bar('nb-best', x)).join('')}<span style="left:min(${pct(xs[0].from)}%,100% - ${xs.length * 6}em)">${bestText(xs)}</span></span>`
      : '<span class="nb-b nb-none" aria-hidden="true">見やすい時間なし</span>';
    /** その場所で見る時刻: 国立天文台の見ごろの時刻。その場所の見やすい時間から外れるときは、いちばん近い端 */
    const viewAt = xs => {
      const t = Date.parse(e.view); if (!xs.length || xs.some(x => t >= x.from && t <= x.to)) return e.view;
      return isoJst(xs.flatMap(x => [x.from, x.to]).sort((p, q) => Math.abs(p - t) - Math.abs(q - t))[0]);
    };
    const a = Y.jst(from), z = Y.jst(to);
    return `<div${when}><h3>${a.y}年${a.m}月${a.d}日の夜〜${z.m === a.m ? '' : z.m + '月'}${z.d}日の明け方</h3>
<div class="nb">
<p class="nb-key"><span><i class="nb-dark"></i>空が暗い</span><span><i class="nb-rad"></i>放射点が出ている</span><span><i class="nb-moon"></i>月が出ている</span><span><i class="nb-best"></i>見やすい時間</span></p>
<ul>${all.map(({ p, b, best: xs }) => `<li><a href="${skyLink(viewAt(xs), e.look, p.id)}">${p.name}<span class="visually-hidden">の星空をプラネタリウムで見る</span></a><span class="visually-hidden">${say('空が暗い', b.dark)}、${say('放射点', b.radiant)}、${say('月', b.moon)}、見やすい時間 ${bestText(xs) || 'なし'}</span><span class="nb-t" aria-hidden="true">${b.dark.map(x => bar('nb-dark', x)).join('')}${b.radiant.map(x => bar('nb-rad', x, x.from > from ? hm(x.from) : '')).join('')}${b.moon.map(x => bar('nb-moon', x)).join('')}</span>${best(xs)}</li>`).join('')}</ul>
<p class="nb-ax" aria-hidden="true">${[18, 20, 22, 0, 2, 4, 6].map(h => `<span>${h}時</span>`).join('')}</p>
</div></div>`;
  }
  /* 年ごとの条件（tools/meteor-year.js の計算。極大の日時と見ごろの時刻は国立天文台の発表） */
  const t10 = ms => { const p = Y.jst(Math.round(ms / 600000) * 600000); return { d: p.d, s: `${p.h}時${p.min ? p.min + '分' : ''}` }; };
  /** 夜の基準の日（夕方の日）から見た時刻の言い方 */
  const nightClock = (ms, eveD) => { const t = t10(ms); return `${t.d === eveD ? '' : t.d + '日'}${t.s}`; };
  /** 「14日1時50分〜3時20分」（終わりが始まりと同じ日なら日を書かない） */
  const range = (a, b, eveD) => `${nightClock(a, eveD)}〜${nightClock(b, t10(a).d)}`;
  function yearBlock(s, rec) {
    const y = Y.yearCondition(rec, s.radiant);
    const p = parts(rec.peak), eveMs = y.dark[0] ? y.dark[0].from : y.viewMs, eveD = Y.jst(eveMs).d;
    const out = [];
    out.push(`極大のときの月齢は${y.age.toFixed(1)}（${y.phase}。光っている部分は約${Math.round(y.illum * 100)}%）。`);
    const ev = y.moonEvents.map(e => `${nightClock(e.ms, eveD)}ごろ${R.dir16(e.az)}に${e.type === 'rise' ? '昇り' : '沈み'}`);
    const night = `${eveD}日の夜`;
    if (!y.moonlessHours) out.push(`${night}は月が${ev.length ? ev.join('、') : '一晩中空にあり'}${ev.length ? 'ます。空が暗いあいだずっと月が出ていて、月明かりのない時間はありません。' : '、月明かりのない時間はありません。'}`);
    else if (y.moonlessHours >= y.darkHours - 0.1) out.push(`${night}は空が暗いあいだ（${range(y.dark[0].from, y.dark.at(-1).to, eveD)}）月は地平線の下で${ev.length ? `（月は${ev.join('、')}ます）` : ''}、約${y.darkHours.toFixed(0)}時間ずっと月明かりがありません。`);
    else out.push(`${night}は月が${ev.join('、')}ます。空が暗い約${y.darkHours.toFixed(0)}時間のうち、月明かりのない時間は${y.moonless.map(x => range(x.from, x.to, eveD)).join('と')}の約${y.moonlessHours.toFixed(1)}時間です。`);
    out.push(`見ごろの${nightClock(y.viewMs, eveD)}には、放射点は${R.dir16(y.radiant.az)}の空の高さ約${Math.round(y.radiant.alt)}°、月は${y.viewMoonAlt < 0 ? '地平線の下' : `${R.dir16(y.viewMoonAz)}の空の高さ約${Math.round(y.viewMoonAlt)}°`}です。`);
    if (y.radHigh.length) out.push(`放射点が30°より高く、空も暗いのは${y.radHigh.map(x => range(x.from, x.to, eveD)).join('と')}です。`);
    return `<h3>${p.y}年（${dayLabel(rec.peak, false)}${p.hasTime ? timeLabel(rec.peak) + 'ごろ' : ''}に極大）</h3>\n<p>${esc(out.join(''))}</p>`;
  }
  /** 観察のこつ: 放射点の動き（東京、その年の見ごろの夜）と、その季節の注意 */
  function tips(s, rec) {
    const y = Y.yearCondition(rec, s.radiant), eveD = Y.jst(y.dark[0].from).d;
    const d0 = y.dark[0].from, d1 = y.dark.at(-1).to;
    let hi = -Infinity, hiMs = 0, riseMs = null, prev = null;
    for (let t = d0 - 6 * 3600000; t <= d1; t += 5 * 60000) {        // 夕方から空が明るくなり始めるまで
      const a = Y.radiantAltAz(s.radiant, t).alt;
      if (t >= d0 && a > hi) { hi = a; hiMs = t; }
      if (prev !== null && prev < 0 && a >= 0 && riseMs === null) riseMs = t;
      prev = a;
    }
    const endAlt = Math.round(Y.radiantAltAz(s.radiant, d1).alt);
    const items = [];
    const decNow = A.precessor(d0)(s.radiant[0] * DEG, s.radiant[1] * DEG)[1] / DEG, lowest = E.TOKYO.lat - 90 + decNow;
    if (lowest > 0) items.push(`放射点は東京では沈みません（いちばん低いときで約${Math.round(lowest)}°）。21時には高さ約${Math.round(y.radiantAt21)}°と低く、空が明るくなり始める${nightClock(d1, eveD)}には約${endAlt}°まで上がります。`);
    else if (riseMs !== null && y.radiantAt21 < 0) items.push(`放射点は21時にはまだ地平線の下で、${nightClock(riseMs, eveD)}ごろ昇り、空が明るくなり始める${nightClock(d1, eveD)}には約${endAlt}°です。観察は夜明け前に。`);
    else if (riseMs !== null) items.push(`放射点は${nightClock(riseMs, eveD)}ごろ地平線から昇り、21時には高さ約${Math.round(y.radiantAt21)}°、${nightClock(hiMs, eveD)}ごろ最も高く（約${Math.round(hi)}°）なるので、夕方からでも観察できます。`);
    items.push(`空が暗い時間（太陽が地平線の下18°より深い時間）は、この夜で約${y.darkHours.toFixed(0)}時間（${range(d0, d1, eveD)}）。`);
    if (y.viewMoonAlt > 0) items.push(`見ごろの時刻にも月が${R.dir16(y.viewMoonAz)}の空に出ているので、月が視野に入らない向きで見ましょう。`);
    if (s.care) items.push(s.care);
    return `<ul>${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  }
  for (const [id, s] of Object.entries(SHOWERS).filter(([, s]) => s.big)) {
    const rows = meteorRows(id), { live, when, one, script } = showing(rows);   // 過ぎた年は「年ごとの月明かりと見ごろ」にだけ残る
    const year = parts(live[0].rec.peak).y;
    const cons = s.cons.map(c => `<a href="../zukan/${c}.html">${esc(conName(c))}</a>`).join('と');
    const body = `${crumbs(s.name)}
<h1>${s.name}<small>いつ・どの方角・何時ごろ見える？</small></h1>
<p class="lead">${esc(s.name)}は三大流星群のひとつで、${esc(s.season)}に活動が最も活発になります（極大）。${esc(s.feature)}</p>
<h2>いつ見える？（極大の予報）</h2>
${meteorTable(live, false, when)}
<h2>年ごとの月明かりと見ごろ（東京）</h2>
${rows.map(e => yearBlock(s, e.rec)).join('\n')}
<p class="lead">月齢・月の出入り・高さは東京での計算値（国立天文台の月の出入りの表と1分以内で一致）。</p>
${one('div', e => `<a class="cta"${when(e)} href="${skyLink(e.view, e.look)}">${parts(e.rec.peak).y}年の見ごろの星空をプラネタリウムで見る →</a>`)}
<h2>どの方角を見ればいい？</h2>
<p>放射点は${cons}${s.cons.length > 1 ? 'の境界付近' : ''}。${one('span', e => { const { radiant } = Y.yearCondition(e.rec, s.radiant); return `<span${when(e)}>${parts(e.rec.peak).y}年の見ごろには${R.dir16(radiant.az)}の空の高さ約${Math.round(radiant.alt)}°にあります。</span>`; })}流星は放射点から四方へ飛び、空のどこにでも現れるので、放射点だけでなく空を広く見渡します。</p>
<h2>何時ごろが見ごろ？</h2>
${live.map(e => bandChart(s, e, when(e))).join('\n')}
${one('div', e => `<div${when(e)}>${radiantTable(s, e.rec)}</div>`)}
<h2>観察のこつ</h2>
${one('div', e => `<div${when(e)}>${tips(s, e.rec)}</div>`)}
<p>暗い場所の選び方・目の慣らし方・姿勢は<a href="./meteor-showers.html#kansatsu">流星群カレンダー</a>に。夜の外出は安全に気をつけ、お子さんは大人といっしょに。</p>
<h2>流星のもとになる天体（母天体）</h2>
<p>${esc(s.name)}の母天体は、${esc(s.parent)}。</p>
<p>もっと詳しくは、国立天文台の解説ページ「<a href="${s.naoj}">${esc(s.name)}</a>」「<a href="https://www.nao.ac.jp/astro/basic/obs-meteor-shower.html">流星群の観察方法</a>」をご覧ください。</p>
${sourceList(rows.map(e => e.src[0]), esc)}`;
    add(`calendar/${s.page}.html`, `${s.name}${year}はいつ？見える方角・時間・見方｜ほしぞらさんぽ`,
      `${s.name}${year}年の極大はいつ？国立天文台の発表をもとに、極大の日時・見ごろの時間帯・流星数のめやす・月の条件、見る方角と観察のしかたを解説。見ごろの星空をプラネタリウムで確かめられます。`, body,
      [{ '@context': 'https://schema.org', '@type': 'Article', headline: `${s.name}はいつ？見える方角・時間・見方`, inLanguage: 'ja', dateModified: today,
        author: { '@type': 'Organization', name: 'yorozu-craft', url: 'https://yorozu-craft.com/' }, mainEntityOfPage: `${BASE}calendar/${s.page}.html` },
       breadcrumb(s.name, `calendar/${s.page}.html`)], { script });
  }
  {
    const all = meteorRows();
    const others = Object.entries(SHOWERS).filter(([, s]) => !s.big).map(([id, s]) =>
      `<h3 id="${id}">${esc(s.name)}</h3><p>${esc(s.season)}に極大。放射点は${s.cons.map(c => `<a href="../zukan/${c}.html">${esc(conName(c))}</a>`).join('・')}の方向にあります。</p>`).join('');
    const body = `${crumbs('流星群カレンダー')}
<h1>流星群カレンダー ${yFrom}–${yTo}<small>主な流星群の極大・見ごろ・流星数</small></h1>
<div class="box next"><div><span class="chip">次の流星群</span> <span data-next="meteor">${esc(summaryOf(nextOf('meteor')))}</span></div></div>
${meteorTable(all, true)}
<p class="lead">流星数は、見ごろの時間帯に天の川が見えるような暗い空で見たときの、1時間あたりの最大のめやすです。街明かりの中ではその数分の1になります。</p>
<h2>三大流星群</h2>
<ul class="cards">${Object.entries(SHOWERS).filter(([, s]) => s.big).map(([, s]) => `<li><a href="./${s.page}.html"><div><b>${esc(s.name)}</b><span>${esc(s.season)}</span></div></a></li>`).join('')}</ul>
<h2>そのほかの流星群</h2>
${others}
<h2 id="kansatsu">流星群の観察のしかた</h2>
<ul>
<li>街明かりの少ない、空の広く見える場所を選びましょう。</li>
<li>目が暗さに慣れるまで、最低でも15分ほどは見続けましょう。スマホの画面を見ると目が明るさに戻ってしまうので、ほしぞらさんぽの「赤いライト」を使うのがおすすめです。</li>
<li>レジャーシートに寝転んだり、背もたれを倒せるイスに座ったりすると楽な姿勢で見られます。双眼鏡や望遠鏡は視野がせまくなるので使いません。</li>
<li>月が明るい年は流星数が減ります。予報の「月の条件」も確認してください。</li>
<li>夜の外出は、事故や防寒・防虫に気をつけ、お子さんは大人といっしょに。</li>
</ul>
<h2>流星群とは</h2>
<p>彗星などが通り道にまき散らしたチリの粒の集まりに地球が毎年同じ時期に飛び込むため、決まった時期に流星が多く流れます。流星が空の一点（放射点）から飛び出すように見えることから、放射点のある星座の名前で呼ばれます。</p>
${sourceList(all.map(e => e.src[0]), esc)}`;
    add('calendar/meteor-showers.html', `流星群カレンダー${yFrom}-${yTo}｜次の流星群はいつ？極大と見ごろ｜ほしぞらさんぽ`,
      `次の流星群はいつ？ペルセウス座・ふたご座・しぶんぎ座の三大流星群ほか、主な流星群の極大日時・見ごろ・流星数のめやす・月の条件を国立天文台の発表にもとづいて一覧に。`, body,
      breadcrumb('流星群カレンダー', 'calendar/meteor-showers.html'));
  }

  /* ---- 日食・月食 ---- */
  const eclipseTable = (body) => {
    const rows = events.filter(e => e.kind === 'eclipse' && e.rec.body === body);
    return `<div class="scroll" tabindex="0" data-empty="次の予定は、国立天文台の発表を確認してから掲載します。"><table class="evtable stack"><thead><tr><th>日付</th><th>種類</th><th>日本での見え方</th></tr></thead><tbody>${rows.map(e => {
      const r = e.rec, half = r.type === '半影月食', note = r.japan === 'partial' || r.japan === 'central' ? `<br><small>${esc(r.note)}</small>` : '';
      const vis = (half ? '見た目では分からない' : r.japan === 'visible' ? '<b>見られる</b>' : r.japan === 'partial' ? '<b>欠けたまま沈む</b>' : r.japan === 'central' ? '<b>中心食が見られる地域がある</b>' : '見られない') + stagesText(e.date) + note;
      return `<tr data-date="${e.date}" data-kind="${body}-eclipse${r.japan !== 'none' && !half ? '-jp' : ''}" data-summary="${esc(`${e.dateLabel || dayLabel(e.date)}　${r.type}`)}"><td>${esc(e.dateLabel || dayLabel(e.date))}</td><td>${esc(r.type)}</td><td data-th="日本での見え方">${vis}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  };
  /** 月食の時刻（LUNAR_STAGES） */
  function stagesText(date) {
    const s = O.LUNAR_STAGES[date]; if (!s) return '';
    return `<br>${s.start}〜${s.end || ''}${s.totalStart ? `（皆既 ${s.totalStart}〜${s.totalEnd || ''}）` : `（最大 ${s.max}）`}`;
  }
  const nextJp = body => events.find(e => e.kind === 'eclipse' && e.rec.body === body && e.rec.japan !== 'none' && e.rec.type !== '半影月食' && upcoming(e));
  {
    const nx = nextJp('moon');
    const ex = O.ECLIPSES.find(e => e.tokyo);
    const exRow = ex ? `<h2>例：${dayLabel(ex.date)}の${esc(ex.type)}（東京）</h2>
<div class="scroll" tabindex="0"><table class="evtable stack"><thead><tr><th>食の始め</th><th>皆既の始め</th><th>食の最大</th><th>皆既の終り</th><th>食の終り</th></tr></thead>
<tbody><tr>${Object.entries({ start: '食の始め', totalStart: '皆既の始め', max: '食の最大', totalEnd: '皆既の終り', end: '食の終り' }).map(([k, th]) => `<td class="num" data-th="${th}">${ex.tokyo[k].replace(/(\d+):(\d+)\.(\d)/, '$1時$2.$3分')}</td>`).join('')}</tr></tbody></table></div>
<p class="lead">国立天文台の暦要項より（食分 ${ex.tokyo.mag}）。月食の時刻は日本のどこで見てもほぼ同じで、見られるかどうかは、その時刻に月が地平線の上にあるかで決まります。</p>` : '';
    const body = `${crumbs('月食')}
<h1>月食カレンダー<small>次に日本で見られる月食・皆既月食はいつ？</small></h1>
<div class="box next"><div><span class="chip">日本で見られる次の月食</span> <span data-next="moon-eclipse-jp">${esc(nx ? `${dayLabel(nx.date)}　${nx.rec.type}` : '')}</span></div>
<div data-empty=""><span class="chip">次の皆既月食</span> ${totalMoons(dayLabel, '（日本の大半では、皆既の前に沈む）')}</div></div>
${townTables('moon', 'ja')}
${eclipseTable('moon')}
<p>${O.ECLIPSES[0].date.slice(0, 4)}〜2030年の月食です。${'2027'}年までは国立天文台の暦要項、それより先は国立天文台の日月食等データベース（日付と日本付近での見え方）によります。2028年からの時刻と町ごとの見え方は国立天文台の「<a href="https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/eclipsex_l.cgi">月食各地予報</a>」によります（${O.STAGES_CHECKED} に確認）。ほかの町も、同じページで調べられます。月がわずかに暗くなるだけの「半影月食」は、${yTo}年までの、東京で見える時刻に起こるものを計算でのせています。</p>
<h2>月食とは</h2>
<p>太陽・地球・月がこの順に一直線に並び、地球の影に月が入って欠けて見える現象です。満月のときにだけ起こります。月の一部が影に入るのが「部分月食」、月全体が影に入るのが「皆既月食」です。皆既月食のあいだ、月は真っ暗にはならず、赤銅色（しゃくどういろ）と呼ばれる赤黒い色に見えます。地球の大気を通った赤い光が、わずかに月まで届くためです。</p>
${exRow}
<h2>観察のしかた</h2>
<p>月食は、月が見えていれば特別な道具なしで、肉眼で安全に観察できます。双眼鏡があると、欠けていく様子や月の色の変化がよりよく分かります。</p>
<p><a href="https://lab.yorozu-craft.com/eclipse/">日食と月食の 3D →</a></p>
${sourceList(O.ECLIPSES.filter(e => e.body === 'moon').map(e => e.src), esc)}`;
    add('calendar/lunar-eclipse.html', '次の皆既月食はいつ？日本で見られる月食カレンダー｜ほしぞらさんぽ',
      `次に日本で見られる月食・皆既月食はいつ？国立天文台の暦要項と日月食等データベースにもとづく月食の一覧（2030年まで）と、月食のしくみ・観察のしかた。`, body,
      breadcrumb('月食', 'calendar/lunar-eclipse.html'));
  }
  {
    const nx = nextJp('sun');
    const body = `${crumbs('日食')}
<h1>日食カレンダー<small>次に日本で見られる日食はいつ？</small></h1>
<div class="box warn"><b>⚠ 太陽は絶対に直接見ないでください</b><br>日食のときも、太陽を肉眼や双眼鏡・望遠鏡・カメラのファインダーで直接見ると、目を傷めて視力を失うおそれがあります。下じきや色つきの下敷き、サングラス、すすをつけたガラスなども危険です。観察するときは、日食観察用に作られた専用のグラスを正しく使うか、ピンホールで太陽の像を映すなど、安全な方法で。お子さんは必ず大人といっしょに観察してください。</div>
<div class="box next"><div><span class="chip">日本で見られる次の日食</span> <span data-next="sun-eclipse-jp">${esc(nx ? `${dayLabel(nx.date)}　${nx.rec.type}` : '')}</span></div></div>
${townTables('sun', 'ja')}
${eclipseTable('sun')}
<p>${O.ECLIPSES[0].date.slice(0, 4)}〜2030年の日食です。2027年までは国立天文台の暦要項、それより先は国立天文台の日月食等データベース（日付と日本付近での見え方。やや広めの範囲で判定したもの）によります。町ごとの時刻と食分は国立天文台の「<a href="https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/eclipsex_s.cgi">日食各地予報</a>」によります（${O.STAGES_CHECKED} に確認）。ほかの町も、同じページで調べられます。</p>
<h2>日食とは</h2>
<p>太陽・月・地球がこの順に一直線に並び、月が太陽をかくす現象です。新月のときにだけ起こります。太陽の一部がかくれるのが「部分日食」、全部がかくれるのが「皆既日食」、月が太陽より少し小さく見えるときに太陽がリングのように残るのが「金環日食」です。皆既日食や金環日食が見られるのは、月の影が通るせまい地域だけで、そのまわりの広い地域では部分日食になります。</p>
<h2>プラネタリウムでは</h2>
<p>ほしぞらさんぽのプラネタリウムは、日食で太陽が欠ける様子は描きません。日食の日の太陽と月の位置関係（ほぼ同じ方向に並ぶこと）は、日時を変えて確かめられます。</p>
<h2>日食のしくみと、昔の日食</h2>
<ul><li><a href="https://lab.yorozu-craft.com/eclipse/">日食と月食の 3D</a></li><li><a href="../anohi/honnoji/">本能寺の変の前日の日食</a></li><li><a href="../anohi/mizushima/">水島の戦いの日の日食</a></li><li><a href="../anohi/nihonshoki/">日本書紀の日食</a></li><li><a href="../anohi/shokunihongi/">続日本紀の日食</a></li></ul>
${sourceList(O.ECLIPSES.filter(e => e.body === 'sun').map(e => e.src), esc)}`;
    add('calendar/solar-eclipse.html', '次の日食はいつ？日本で見られる日食カレンダー｜ほしぞらさんぽ',
      `次に日本で見られる日食はいつ？国立天文台の暦要項と日月食等データベースにもとづく日食の一覧（2030年まで）と、日食のしくみ・安全な観察のしかた。`, body,
      breadcrumb('日食', 'calendar/solar-eclipse.html'));
  }

  /* ---- 惑星 ---- */
  {
    const rows = events.filter(e => e.kind === 'planet');
    const table = `<div class="scroll" tabindex="0" data-empty="次の予定は、国立天文台の発表を確認してから掲載します。"><table class="evtable stack"><thead><tr><th>日付</th><th>現象</th><th>高さ（東京）</th><th>明るさ</th><th>見え方</th><th><span class="visually-hidden">プラネタリウム</span></th></tr></thead><tbody>${rows.map(e =>
      `<tr data-date="${e.date}" data-kind="planet" data-summary="${esc(summaryOf(e))}"><td>${dayLabel(e.date)}</td><td>${esc(e.title)}</td><td class="num" data-th="高さ（東京）">${e.sight.alt.toFixed(1)}° <small>${e.sight.when}</small></td><td class="num" data-th="明るさ">${magLabel(e.sight.mag)}</td><td class="memo">${esc(e.sub.replace(/（東京では.*?）$/, ''))}</td><td><a href="${skyLink(e.view, e.look)}">星空を見る →</a></td></tr>`).join('')}</tbody></table></div>`;
    const meets = events.filter(e => e.kind === 'meet');
    const body = `${crumbs('惑星の見ごろ')}
<h1>惑星の見ごろカレンダー<small>火星・木星・土星の衝と、水星・金星の最大離角</small></h1>
${table}
<p class="lead">「星空を見る」は、衝は23時、東方最大離角は夕方、西方最大離角は明け方の、空が暗くなるころ（東京）の星空をひらきます。</p>
<h2>衝（しょう）— 火星・木星・土星の見ごろ</h2>
<p>地球より外側をまわる惑星が、地球から見て太陽とちょうど反対の方向にくることを「衝」といいます。夕方に東から昇って一晩中見え、真夜中に南の空高くにきます。地球との距離も近くなるので、一年のうちで最も明るく、望遠鏡では大きく見える、いちばんの見ごろです。</p>
<h2>最大離角（さいだいりかく）— 水星・金星の見ごろ</h2>
<p>地球より内側をまわる水星と金星は、いつも太陽の近くに見えるため、夕方の西の空か明け方の東の空でしか見られません。太陽から最も離れて見えるときを「最大離角」といい、高く見える回は見つけやすい時期です。夕方の空で離れるのが「東方最大離角」、明け方の空で離れるのが「西方最大離角」です。水星は太陽から大きく離れないので、最大離角のころでも低い空で、見つけるのは少し難しい惑星です。</p>
<h2>最大光度 — 金星がいちばん明るいころ</h2>
<p>金星は満ち欠けと地球との距離の変化によって明るさが変わり、いちばん明るく見えるころを「最大光度」といいます。マイナス4等を超える明るさで、昼間の青空の中でも見えることがあるほどです。</p>
<h2 id="sekkin">月や惑星の接近</h2>
<div data-empty="次の予定は、国立天文台の発表を確認してから掲載します。"><ul class="evlist">${meets.map(e => eventItem(e, esc, { withYear: true })).join('')}</ul></div>
${sourceList(rows.map(e => e.src[0]), esc)}`;
    add('calendar/planets.html', `惑星の見ごろカレンダー${yFrom}-${yTo}｜火星・木星・土星の衝、金星・水星の最大離角｜ほしぞらさんぽ`,
      `${yFrom}〜${yTo}年の惑星の見ごろ。火星・木星・土星の衝、水星・金星の最大離角、金星の最大光度の日付を国立天文台の発表にもとづいて一覧に。その日の星空をプラネタリウムで見られます。`, body,
      breadcrumb('惑星の見ごろ', 'calendar/planets.html'));
  }

  /** 星座図鑑から流星群へのリンク用 */
  const showerLinks = {};
  for (const [id, s] of Object.entries(SHOWERS)) for (const c of s.cons) {
    (showerLinks[c] ||= []).push({ name: s.name, season: s.season, href: `../calendar/${s.page ? s.page + '.html' : 'meteor-showers.html#' + id}` });
  }
  return { files, showerLinks };
};
/* 英語版（tools/calendar-pages-en.js）が同じデータ・同じ計算を使うための部品 */
Object.assign(module.exports, { JAPAN_LABEL, townTables, totalMoons, ahead, endOf, pastJs, allEvents, computedEvents, SHOWERS, parts, isoJst, midnightJst, planetView, fullMoonView });
