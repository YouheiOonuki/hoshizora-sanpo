# ほしぞらさんぽ 🌌

こどもとおとなのための Web プラネタリウム。いつ・どこの星空でも天文計算で再現し、星座・星・月・惑星をタップすると由来や神話が読めます。

**▶ https://yorozu-craft.com/hoshizora-sanpo/**（[yorozu-craft](https://yorozu-craft.com/) のツールのひとつ）

## 特徴

- **本物の星空** — 実在の星 3,249 個（Yale Bright Star Catalogue、5.6 等まで）に歳差をかけ、地平座標 → ステレオ投影で描画。地面・朝焼け夕焼け・月明かりも再現
- **月と惑星** — 月（満ち欠け・視差つき）と水星・金星・火星・木星・土星の位置と明るさを計算
- **32 星座の由来・神話** — 黄道12星座、オリオン・北斗七星・南十字星・へびつかいなど。タップで解説シート
- **ひらがなモード** — 5 歳から読める分かち書きの解説。画面の文字もすべてかな表示
- **日時を変更** — スライダー／±1日／±1ヶ月／60・600・3600 倍の早送り
- **場所** — 札幌・仙台・東京・大阪・福岡・那覇・石垣島・シドニー＋いまいる場所（位置情報）。時刻はその土地の時刻で表示
- **星座クイズ** — いま空に出ている星座から5問。ヒントで答えの方向へ視点が動く
- **赤いライト** — 夜の屋外で暗さに慣れた目を守る夜間モード
- **フル版のおすすめ** — `suggest-full.js`（オーナー決定 2026-10-03「入口は軽量版のまま、フル版を目立たせる」）。最初の 3 秒の fps の中央値が 24 以上で WebGL が使える端末（フル版 `/hoshizora-night/` の段階判定と同じ基準）にだけ、ドックの上に「この端末ならフル版がおすすめ」を 1 行。使い方カードが開いている間・フル版から来たとき・データセーバーでは出さない。閉じるか開くと `hoshizora-sanpo_suggest-full` に記録して二度と出さない（日英の消すボタンで消える）。フル版へのリンク（使い方カードの「フル版を見る」も）は開いた URL の `#lat,lon,unixtime` と `?t=&loc=&look=`・`?lt=`・`?d=&tw=`・`?c=` を引き継ぐ。テストは `tests/suggest-full.test.js`
- **星座図鑑** — 星座ごとの星図・見ごろ（東京・夜9時）・神話・主な星の静的ページ（`zukan/`）
- **ギリシャ神話** — `shinwa/`（K119）。系図（押して親子をたどる、`shinwa/keizu.js`）・神の一覧（英語名・ローマ名）・星座の由来 12 本（星座図鑑と相互リンク）・惑星と元素の名前の由来・表記一覧。話はアポロドーロス・ヘシオドス・オウィディウス・アラトスの著作権の切れた英訳で確かめて書いた。データと出典は `tools/shinwa-data.js`（`CHECKED`）、ページは `tools/shinwa-pages.js`（`node tools/build-pages.js` で作る）。本文のカタカナと表記一覧の突き合わせ・相互リンク・元素の由来とクイズ広場の一致は `tests/shinwa.test.js`
- **天文カレンダー** — 流星群の極大・満月・新月・日食・月食・惑星の見ごろ（`calendar/`）。日付は国立天文台の発表から。「この日の星空を見る」でプラネタリウムをその日時・方角で開く
- **星座早見盤を印刷して作る** — `/hoshizora-sanpo/hayamiban/`。札幌・東京・那覇または北緯 23〜50°・東経を入れて、星図盤と窓の盤を A4 2 枚（または 1 枚）に印刷。切って中心を割りピンで留める。等距離方位図法（天の北極が中心）、星は J2000.0、時刻の目盛りは経度の差で回してある。見本は日時を変えて回せる
- **月の出・月の入り** — `/hoshizora-sanpo/tsuki/`（K41、yorozu-plans 企画書 63）。札幌・東京・大阪・福岡・那覇・石垣島・今いる場所・緯度経度（日本の中）と日付から、月の出・月の入りの時刻と方角（16 方位と度）、南中の時刻と高さ、月齢（正午）。1 か月の表を A4 1 枚に印刷。定義は国立天文台 暦計算室「各地のこよみ」と同じ（月の中心が地平線、地平大気差 35′8″、標高 0 m、日本標準時）。月の位置は `astro.js` の `moon()` に視差をかけた地表の位置。国立天文台の表（`tests/fixtures/naoj-moon.json`、2026-10-03 取得、10 か月分）と時刻 1 分・方位と南中高度 0.2°・月齢 0.1 日以内（`tests/moonrise.test.js`）。保存しない（共有は `#p=<場所>&d=<日付>`、今いる場所の緯度経度は入れない）
- **古典に書かれた空の再現** — `/hoshizora-sanpo/anohi/`。蕪村『菜の花や』の句の日、藤原道長『望月の歌』の夜、1054 年の超新星（明月記と宋の記録）、西行が亡くなった日の月、赤壁賦の月の空を、日付を動かして前後の空と比べる。土佐日記は、泊まった場所を地図で動かす。本能寺の変の前日の日食は、時刻と日付を動かし、京都と安土で比べる。日本書紀の日食は、記事 11 件の日の飛鳥の空を、続日本紀の日食は、記事 72 件の日の都の空を、日本後紀〜三代実録の日食は、記事 89 件の日の都の空を並べる。水島の戦いの日の日食は、空の明るさを日の入りの前と比べる。ハレー彗星は、続日本後紀と日本書紀の記事の夜の空を見る
- **英語版** — `/hoshizora-sanpo/en/`（本体・天文カレンダー・使い方・印刷する星座早見盤 `en/planisphere/`）。場所は世界の都市・位置情報・緯度経度から選ぶ。星座の神話・図鑑・ひらがなモードは日本語のみ
- **オフライン対応** — Service Worker で一度開けば電波がなくても動く。ホーム画面に追加可能

## ファイル

| ファイル | 役割 |
|---------|------|
| `index.html` / `style.css` / `main.js` | プラネタリウム本体（画面と操作） |
| `text.js` | 画面の文言（日本語・ひらがな・英語）。本体の日英は同じ `main.js` で動き、`<html lang>` で切りかえる |
| `en/index.html` | 英語版の本体（手で書く）。`en/calendar/`・`en/guide.html` は `tools/calendar-pages-en.js` で生成（日本語版と同じ `official-events.js` から。値を書き写さない） |
| `astro.js` | 天文計算（恒星時・歳差・太陽・月・惑星）。ブラウザと Node の両方で読める |
| `old-sky.js` | 1887 年までの日付と時刻（1582-10-14 まではユリウス暦、時刻はその場所の地方平均時）と、地球の自転の遅れ。1888 年からは何もしない。ブラウザと Node の両方で読める。古典の空の頁の全部の場面との照らしは `tests/old-sky.test.js` |
| `data.js` | 星座・明るい星・天の川・場所・流星群の名前と放射点・月と惑星の解説 |
| `catalog.js` | 実在の星のデータ（`tools/build-catalog.js` で生成。手で編集しない） |
| `zukan/`・`calendar/`・`about.html`・`privacy-policy.html`・`sitemap.xml` | 読みものページ（`tools/build-pages.js` で生成。手で編集しない） |
| `tools/official-events.js` | 天文カレンダーの日付データ（国立天文台の発表を書き写したもの。1件ごとに出典つき） |
| `tools/computed-events.js` | 天文カレンダーのうち計算で出す現象（接近・星の食・お月見と伝統的七夕の日付・半影月食・月の出・惑星の高さと明るさ。東京）。期間は `COVERAGE` に従う |
| `tools/events.js` | 満月・新月・衝・最大離角の計算（データの照合と「見やすい時刻」に使う） |
| `tools/calendar-pages.js` | 天文カレンダーのページを作る |
| （運営者情報・プライバシーポリシー） | yorozu-craft 共通ページ（`https://yorozu-craft.com/about.html`・`/privacy-policy.html`）にある。`privacy-policy.html` はそこへ移動する案内ページ |
| `hayamiban/planisphere.js` | 星座早見盤の盤面（幾何と SVG）。astro.js の恒星時・data.js の星座・catalog.js の星から作る。ブラウザと Node の両方で読める |
| `hayamiban/index.html`・`app.js`・`hayamiban.css`・`guide.html` | 星座早見盤の画面（手で書く）と使い方。印刷は `@media print` で紙だけを A4 原寸で出す |
| `tsuki/moonrise.js`・`tsuki/index.html`・`app.js`・`tsuki.css`・`guide.html` | 月の出・月の入り（手で書く）。`moonrise.js` はブラウザと Node の両方で読める |
| `print/index.html` | 印刷した早見盤のクレジット（`yorozu-craft.com/hoshizora-sanpo/print/`）から来た人の着地ページ（noindex、sitemap に載せない） |
| `pages.css` | 読みものページのスタイル |
| `sw.js` / `manifest.webmanifest` | オフライン対応・PWA |
| `tests/astro.test.js` | 天文計算を PyEphem の値と照合するテスト |
| `tests/hayamiban.test.js` | 早見盤の目盛りを合わせたときの星の位置を、プラネタリウムと同じ計算（歳差・恒星時・高度方位）の空と比べるテスト（2026〜2050 年・5 地点で 1° 以内、窓の内外が地平線の上下と一致） |
| `tests/old-eclipses.test.js` | 599〜2035 年の日食 10 件の最大の時刻を NASA の表と照合（昔の月と太陽の位置。599 年で 20 分、1600 年より後で 7 分以内） |
| `anohi/index.html`・`ichiran.css`・`ichiran.js`・`next.css`・`e/` | 古典に書かれた空の再現（13 枚の一覧）。端末の記録から、印と見た日を出す。印が付くのは、蕪村は合う日に止めた時、道長は歌の夜と前の夜の両方を見た時、明月記は 2 つの記録の印を両方押した時、西行は 15 日と 16 日の両方を見た時、赤壁賦は斗と牛の間の日に止めた時、土佐日記は 1 月 20 日に山から出る点と海から出る点の両方を見た時、本能寺の変の前日の日食は 6 月 1 日の欠けた太陽と食のない日の両方を見た時（開いただけでは付かない）。`e/` の絵は `node tools/anohi-thumbs.mjs <playwright の在るフォルダ>` で各ページから作る（共有の絵 `og/` も）。`next.css` は各ページに共通の、ほかの 10 枚への入口。ほしぞらさんぽの使い方カードからリンクしている |
| `eclipse.js` | 日食と月食の形（食分・向き・影の大きさ）。`astro.js` より項の多い式で、食の前後の空の頁の絵だけが使う。国立天文台の値・古典の空の頁との照らしは `tests/eclipse-shape.test.js` |
| `anohi/sora-link.js` | 13 枚の「この夜の空を開く」（昼は「この時の空を開く」）。頁の場面から空の頁の URL を作る。頁ごとの日付・時刻・場所・話に出る太陽や月の向きは `SCENE`。日食の 2 枚は一覧の行にも「空を開く」。試験は `tests/sora-link.test.js` |
| `anohi/muki.js` | 月の光っている側の向き。月と太陽の高さと方位から、球の上の式で出す。菜の花・明月記・赤壁賦・土佐日記の絵が使う（道長・西行は `sora.js` の `sunward`） |
| `tests/anohi-muki.test.js` | 月の形が出る 6 枚の、月の光っている側の向きを、別の求め方と照合 |
| `anohi/nanohana/`（`sora.js`・`ku.js`・`app.js`・`nanohana.css`・`index.html`） | 「菜の花や月は東に日は西に」の空。1774-05-03 の前後 60 日の日の入りの月と太陽。`?d=1774-04-25` で日付を渡す。月が東・日が西の日で止まると記録に残る（`hoshizora-sanpo_anohi-nanohana`）。シェアの画像は canvas で作る。`ku.js` は `tools/build-ku.py`（Noto Serif JP、OFL 1.1）の生成物 |
| `anohi/meigetsuki/`（`sora.js`・`ku.js`・`app.js`・`meigetsuki.css`・`index.html`） | 明月記の客星（1054 年の超新星）の空。京都の東の空を、旧暦 4 月 11 日〜6 月 29 日の午前 3 時で動かす（時刻も 1〜5 時で変えられる）。`?d=1054-06-26&t=0300`（ユリウス暦・地方時）。惑星は JPL の表 2a・2b（紀元前 3000〜西暦 3000 年） |
| `tests/anohi-ichiran.test.js` | 一覧の順と題、行き来のリンク、印の条件と見た日、共有の絵と構造化データ、サイトマップと入口からのリンク |
| `tests/anohi-nanohana.test.js` | 合う日の一覧・旧暦・URL の日付 |
| `anohi/mochizuki/`（`sora.js`・`ku.js`・`app.js`・`mochizuki.css`・`index.html`） | 藤原道長『望月の歌』の夜の月。1018-11-26（ユリウス暦）の前後 60 日の、京都の午後 7 時の月。欠けた幅と、視力 1.0 の視角 1 分の幅を、縁の拡大図で並べる。`?d=1018-11-25` で日付を渡す。歌の夜と前の夜の両方を見ると記録に残る（`hoshizora-sanpo_anohi-mochizuki`）。`ku.js` は `tools/build-ku.py` の生成物 |
| `tests/anohi-mochizuki.test.js` | 光っている面の割合・高さ・見かけの大きさを国立天文台と NASA/JPL の値と照合、満月と月の入りの時刻、99% 以上の夜の一覧、旧暦、URL の日付 |
| `anohi/saigyo/`（`sora.js`・`ku.js`・`app.js`・`saigyo.css`・`index.html`） | 西行が亡くなった日の月。1190 年の旧暦 2 月 1〜30 日の、弘川寺の午後 9 時の月。満月の瞬間は亡くなった 2 月 16 日の午後 9 時半ごろ。`?d=1190-03-22`（ユリウス暦）で日付を渡す。15 日と 16 日の両方を見ると記録に残る（`hoshizora-sanpo_anohi-saigyo`）。`ku.js` は `tools/build-ku.py` の生成物 |
| `anohi/sekiheki/`（`sora.js`・`haichi.js`・`ku.js`・`app.js`・`sekiheki.css`・`index.html`） | 赤壁賦に書かれた月の位置。1082 年の旧暦 7 月 1〜29 日の、黄州の月と、斗・牛の星の並び。日付と時刻（午後 7 時〜午前 5 時）を動かす。`?d=1082-08-08&t=2100`（ユリウス暦・地方時）。`haichi.js` は空の字の置き場所（重なり・端の切れが無い所を選ぶ）。月が斗と牛の間に在る日（7 月 11・12 日）に止めると記録に残る（`hoshizora-sanpo_anohi-sekiheki`）。`ku.js` は `tools/build-ku.py` の生成物 |
| `anohi/tosa/`（`sora.js`・`haichi.js`・`ten.js`・`ku.js`・`app.js`・`tosa.css`・`index.html`） | 土佐日記に書かれた月の出入りと地形。旧暦 1 月 8 日は土佐湾の浜と大湊の説の 24 点、20 日は室戸岬の 29 点。`?d=20&p=shirahama` で日と点を渡す。`ten.js` は `python tools/build-tosa.py <標高タイル> <点の表> <出す先>` の生成物で、点ごとの稜線の表と地図の線（地理院タイルの標高タイルを加工。出典を絵と地図の下にいつも置く）。1 月 20 日の、山から出る点と海から出る点の両方を見ると記録に残る（`hoshizora-sanpo_anohi-tosa`）。`ku.js` は `tools/build-ku.py` の生成物 |
| `anohi/honnoji/`（`sora.js`・`ku.js`・`app.js`・`honnoji.css`・`index.html`） | 本能寺の変の前日の日食。1582-06-20（ユリウス暦。天正 10 年 6 月 1 日）の京都と安土の太陽の欠け方を、午後 2〜5 時（地方時）で動かす。日付は旧暦 5 月 25 日〜6 月 6 日。6 月 1 日の重なりは NASA の日食の表のベッセル要素、ほかの日は `astro.js`。`?d=1582-06-20&t=1531&p=azuchi`。6 月 1 日の欠けた太陽と、食のない日の両方を見ると記録に残る（`hoshizora-sanpo_anohi-honnoji`）。`ku.js` は `tools/build-ku.py` の生成物 |
| `tests/anohi-honnoji.test.js` | 食の時刻・食分・面積・月の向き・太陽の高さと方位を国立天文台の値と、ベッセル要素を NASA の表の食の最大と照合、前後の日に食がない事、旧暦、URL の日付・時刻・場所 |
| `anohi/shoku.js`・`anohi/shoku-e.js` | 日食の計算（ベッセル要素、地面から見た太陽と月、面積）と、絵の部品（欠けた太陽、月、山並み、時刻の帯の小さい太陽）。`honnoji/` と `nihonshoki/` が使う |
| `anohi/nihonshoki/`（`sora.js`・`app.js`・`chizu.js`・`yama.js`・`nihonshoki.css`・`index.html`） | 日本書紀の日食の記事 11 件と、飛鳥の空（端末には何も残さないので、一覧の印は無い）。飛鳥で欠けた日・山に隠れるころに欠け始めた日・欠けない日を巻ごとに分けて出し、選んだ日の空と、日食が見えた地域の地図を開く。頭に、巻の組ごとの数と、谷川・相馬 2008 の読み（観測か予報か。ページの番号つき）を置く。記事の巻と年月日は同じ論文の表 2、食の要素と ΔT は NASA の日食の表。`?d=693-10-05&t=1715`。`chizu.js` は `tools/build-chizu.py` の生成物（Natural Earth）、`yama.js` は `tools/build-asuka.py` の生成物（飛鳥宮跡から見た西の稜線。地理院タイル） |
| `tests/anohi-nihonshoki.test.js` | 記事の件数と日付、食の時刻・食分・面積を国立天文台の値と、ベッセル要素を NASA の表の食の最大と照合、ΔT を 3000〜5000 秒で変えた時の分け方、693-10-05 の西の稜線と太陽が隠れる時刻、noindex |
| `anohi/araumi/`（`sora.js`・`ginga.js`・`umi.js`・`riku.js`・`ku.js`・`app.js`・`araumi.css`・`index.html`） | 芭蕉「荒海や佐渡によこたふ天河」の、3 つの説の場所と日の天の川の向き。`riku.js` は `tools/build-araumi.py` の生成物（標高タイル）。端末には何も残さない |
| `tests/anohi-araumi.test.js` | 天の川の方位と高さ、佐渡の方位、月の入り、画面の字と出典 |
| `anohi/shokunihongi/`（`kiji.js`・`sora.js`・`miyako.js`・`app.js`・`shokunihongi.css`・`index.html`） | 続日本紀の日食の記事 72 件と、記事の無い食 14 件を、697〜791 年の帯に並べる。都で欠けた日は帯の上、都では見えない日は下。`?d=734-12-30`（ユリウス暦）で 1 件を渡す。`kiji.js` は `tools/build-shokunihongi.mjs` の生成物（NASA の日食の表のベッセル要素）、`miyako.js` は藤原・平城・恭仁・長岡の景色の絵（寺は `TERA` に書いた年から描く）。端末には何も残さない |
| `tests/anohi-shokunihongi.test.js` | 72 件の分類・食分・時刻と、記事の無い 14 件を、下調べの表（`tests/fixtures/shokunihongi-*`）と照合。国立天文台の値、画面の字の数、出典、絵の寺の年 |
| `anohi/rikkokushi/`（`kiji.js`・`sora.js`・`miyako.js`・`app.js`・`rikkokushi.css`・`index.html`） | 日本後紀・続日本後紀・文徳実録・三代実録の日食の記事 89 件と、記事の無い食 4 件を、792〜887 年の帯に並べる。作りは `anohi/shokunihongi/` と同じ。`?d=873-07-28`（ユリウス暦）で 1 件を渡す。`kiji.js` は `tools/build-rikkokushi.mjs` の生成物（記事の字は国史大系の画像と照らした物）。`miyako.js` は長岡・平安の景色の絵 |
| `anohi/azumakagami/`（`kiji.js`・`sora.js`・`kamakura.js`・`app.js`・`azumakagami.css`・`index.html`） | 吾妻鏡の日食 22 件・月食 37 件の記事と、鎌倉の空（見本。noindex で、一覧とサイトマップには無い）。`?d=1215-09-09`（記事の日のユリウス暦）で 1 件を渡す。`kiji.js` は `tools/build-azumakagami.mjs` の生成物（原文は吉川本の画像と照らした物）。月食は `eclipse.js` で計算する。建長 4 年 2 月 1 日の 1 件（`S追`）は数に入れない |
| `tests/anohi-azumakagami.test.js` | 記事の一覧（`tests/fixtures/azumakagami-hyo.tsv`）と、区分・食分・時刻・合う合わないを照合。国立天文台の値、湯浅の値の在る 6 件、画面の数 |
| `tools/build-nisshoku.js` | 六国史の日食の記事 172 件の表（`data/nisshoku.json`、CC0）を、日本書紀・続日本紀・日本後紀〜三代実録の 3 ページの計算から書き出す |
| `tests/anohi-rikkokushi.test.js` | 89 件の分類・食分・時刻と、記事の無い 4 件を、下調べの表（`tests/fixtures/rikkokushi-*`）と照合。六国史の表（3 ページで同じか）、`data/nisshoku.json`、国立天文台の値、記事の字、画面の字の数、絵の寺の年 |
| `anohi/mizushima/`（`sora.js`・`ku.js`・`app.js`・`mizushima.css`・`index.html`） | 水島の戦いの日（1183-11-17、ユリウス暦）の日食と、空の明るさ。残る光（隠れていない面積）と、晴れた空の照度（米海軍天文台 Circular No. 171 の式）が同じになる夕方の時刻を並べる。`?t=1143` で時刻を渡す。絵の明るさは照度の対数。保存しない |
| `anohi/halley/`（`kidou.js`・`sora.js`・`app.js`・`halley.css`・`index.html`） | 837 年（平安京）・684 年（飛鳥）・1222 年（鎌倉、吾妻鏡）のハレー彗星。`kidou.js` は `tools/build-halley.py` が JPL Horizons から作る 3 時間ごとの位置。記事の字の札 8 つと、日付・時刻のつまみ。尾は太陽の反対側の向きだけを描く（長さは出さない）。`?d=0837-04-12&t=1900`（ユリウス暦・地方時）で渡す。保存しない |
| `tests/anohi-halley.test.js` | 1 時間ごとの方位・高さを Horizons の値（`tests/fixtures/halley-horizons.json`）と照合、記事の 8 つの夜の彗星と月、画面の数字、書かない事 |
| `tests/anohi-mizushima.test.js` | 食の時刻・食分・面積を国立天文台の値と照合、ΔT を変えた時の残る光、照度の式を元の資料の例と照合、日の入りとの換算、画面の数字 |
| `tests/anohi-tosa.test.js` | 月の位置を JPL Horizons の値と、稜線の高さを別の式と照合、海か山かの答え、点の表、絵の字と拡大図の重なり、説の日付と人、出典の字、URL の日と点 |
| `tests/anohi-saigyo.test.js` | 光っている面・高さ・方位を JPL Horizons の値と照合、満月の瞬間、亡くなった時刻と月の出、旧暦と今の暦、URL の日付 |
| `tests/anohi-sekiheki.test.js` | 月の位置を JPL Horizons の値と、月の出と高さを簡錦松の論文の値と照合、斗・牛からの角度、斗と牛の間に在る日、画面の字の値、空の字の重なりと切れ（全部の日と時刻）、URL の日付と時刻 |
| `tests/anohi-meigetsuki.test.js` | 客星の高さと見え始める日・旧暦・惑星（JPL Horizons の値と比べる）・URL の日付 |
| `tests/moonrise.test.js` | 月の出・南中・月の入り・方位・月齢を国立天文台「各地のこよみ」の表と照合（時刻 1 分以内） |
| `tests/build-pages.test.js` | `node tools/build-pages.js --out <一時フォルダ>` の出力がリポジトリのページと同じか（生成済みのページを手で直して生成元に戻し忘れると落ちる。直すのは生成元） |
| `tests/calendar.test.js` | カレンダーのデータを計算と突き合わせ、書き写しの誤りを見つけるテスト |

## 開発

ビルド不要。静的ファイルをそのまま配信すれば動きます（ローカルでは `index.html` を直接開いても動きますが、オフライン機能は https のときだけ有効）。

```sh
node --test tests/*.test.js     # 天文計算のテスト
node tools/build-pages.js       # data.js を直したら図鑑ページとサイトマップを作り直す
node tools/build-catalog.js path/to/bsc5-all.json > catalog.js   # 星のカタログを作り直すとき
```

- 図鑑の星座ページは `?c=<星座ID>`（例: `?c=ori`）でプラネタリウムにリンクし、その星座がよく見える夜へワープして開きます
- 英語版のカレンダーは場所を指定せず、見る人の場所の現地時刻で開きます: `?lt=<YYYY-MM-DDTHH:MM>` または `?d=<日付>&tw=evening|morning`（太陽高度 −6° のころ）
- 天文カレンダーは `?t=<日時>&loc=<場所ID>&look=<向き>` でリンクします（例: `?t=2027-08-14T03:00+09:00&loc=tokyo&look=con:per`）。`look` は `moon`・惑星ID・`con:<星座ID>`・`radiant:<赤経°>,<赤緯°>`・`az:<方位°>`・`at:<方位°>,<高さ°>[;…]`（並べた全部が画面に入る広さにする）。`from=<古典の空の頁の名前>?<その頁の引数>` があると、その頁へ戻るリンクを左上に出す（名前は `text.js` の `BACK`）。`radiant:` では、その位置に放射点の印を出し、座標が `data.js` の `METEOR_SHOWERS` と同じなら流星群の名前も出す。地平線の下にある間は、上の 1 行に次に昇る時刻を出す

星座の由来の「読んでもらう」の mp3（`shinwa/audio/` の 12 本と `index.json`）は、Workers AI の `@cf/myshell-ai/melotts` で 2026-10 に作った。melotts は 2026-11-20 に Cloudflare が止めるので、作る道具（`tools/build-shinwa-audio.mjs`・`tools/tts-mp3.mjs`、読みを作る `tools/build-shinwa-yomi.mjs`）は消した（git 履歴にある）。mp3 はリポジトリにあり、ページはそのまま読む。mp3 が読んでいる文（かな）の正本は `tools/shinwa-yomi.js` で、mp3 と一緒に固定した。作り直すには別の TTS が要る。

## 星座早見盤（hayamiban/）の決まり

- 図法は天の北極を中心にした等距離方位図法。南の地平線（赤緯 = 緯度 − 90°）を中心から 68mm に置き、星図は 80mm（下の盤は外径 192mm）。北緯 23〜50° だけ受け付ける（南極が星図の外に出ないため）
- 日付は「その夜の日付」（0 時を過ぎても前の夜のまま）。時刻の目盛りは恒星時の速さ（1 時間 15.041°）で刻み、余る約 1° は昼の 12 時で重ねる。こうすると夕方から明け方まで恒星時のずれが出ない
- 日付の目盛りは 2026〜2029 年（うるう年の 4 年）の恒星時の平均。星は J2000.0 のまま。2050 年までプラネタリウムと 1° 以内（テスト）。制度の値や年ごとの更新は無い
- 保存のキーは `hoshizora-sanpo_hayamiban`（場所・紙・星の数・クレジット）
- 英語版 `en/planisphere/`（index・app.js・guide）は同じ `planisphere.js` を `lang: 'en'` で使う（盤の幾何は共通。日本語版の出力は変えていない）。緯度は北緯・南緯 20〜65°（南緯は天の南極が中心で、角度を左右反転）、時刻は標準時（UTC との差 `tz` と子午線 15°×tz で経度を補正）、紙は A4 と US Letter、時刻の目盛りは 12/24 時間制。場所の既定はロンドン・ニューヨーク・ロサンゼルス・シドニー（緯度経度は `LOCS_WORLD`、標準時の差はテストで Intl と照合）。保存のキーは `hoshizora-sanpo_planisphere-en`。テストは `tests/planisphere-en.test.js`（20 地点・2026〜2050 年で 1° 以内）

## 天文カレンダーのデータ更新（年に数回）

日付は推測で入れない。国立天文台の発表を見て `tools/official-events.js` に書き写し、1件ごとに出典（`SRC`）を付ける。

1. 毎年2月: 国立天文台 暦計算室の「暦要項」で翌年の **朔弦望**（新月・満月は `MOON_PHASES`、上弦・下弦は `MOON_QUARTERS`）と **日食・月食** が発表される（`https://eco.mtk.nao.ac.jp/koyomi/yoko/`）
2. 随時: 国立天文台「ほしぞら情報」（`https://www.nao.ac.jp/astro/sky/<年>/<月>.html`）のカレンダーから、**流星群の極大**・**惑星の衝・最大離角・最大光度**・**中秋の名月**
3. `COVERAGE.to` と `CHECKED`（確認日。上弦・下弦は `CHECKED_QUARTERS`）を更新し、`node --test tests/*.test.js`（新月・上弦・満月・下弦は計算と2分以内、衝・最大離角は同じ日付かを照合）→ `node tools/build-pages.js` → `node tools/build-ics.js`（購読用の `data/tenmon.ics` と同じ予定の `data/tenmon.json`、CC0。`data/README.md`）
4. データの期間を広げたら、ページの見出しの年（例: 2026–2027）も自動で変わる。過ぎた日付はページ内のスクリプトで隠れる。三大流星群のページは、見ごろの夜が過ぎた年を「年ごとの月明かりと見ごろ」にだけ残し、次の年の値が無ければ直近の年のまま。description は作り直したときに替わる（`tools/calendar-pages.js` の `MODIFIED_SHOWERS` を作り直した日にする）
- yorozu-craft の決まりに合わせ、キャッシュ名は `hoshizora-sanpo-` で始め、manifest の `id` は `/hoshizora-sanpo/`
- 広告: プラネタリウム本体は全画面で操作するため AdSense は所有確認の meta タグのみ。図鑑などの読みものページにだけ広告タグを入れています

## 出典・注意

- 英語の星の名前: IAU WGSN「IAU Catalog of Star Names」（https://exopla.net/star-names/modern-iau-star-names/ ）
- 恒星: Yale Bright Star Catalogue 5th ed. (Hoffleit & Warren 1991)。JSON 版 [brettonw/YaleBrightStarCatalog](https://github.com/brettonw/YaleBrightStarCatalog)（MIT）
- 惑星: JPL "Approximate Positions of the Planets"（1800–2050 年向け）／月: P. Schlyter の簡略理論に、IERS Conventions (2003) の基本引数の t² の項を足したもの（係数は [ERFA](https://github.com/liberfa/erfa/tree/master/src) の fal03・falp03・faf03・fad03・faom03 で確かめた）／惑星の等級: Mallama & Hilton (2018)
- 位置は肉眼の星空として十分な近似です（月・惑星のずれは数分角程度）。大気差は計算していません
- 星座の神話はギリシャ神話などの一般的な伝承に基づく要約です
- 天文カレンダーの日付: 国立天文台（暦計算室「暦要項」「日月食等データベース」、「ほしぞら情報」）。流星群の極大日時は国立天文台が IMO の予報をもとに掲載しているもの。クレジット：国立天文台

## ライセンス

このリポジトリのプログラム・文章は MIT License（`LICENSE`、著作権者 Youhei Oonuki）。上の「出典・注意」に書いた第三者のデータは、それぞれの出典の条件に従う。

テストは `.github/workflows/test.yml` で push・PR のたびに自動実行する（`node --test tests/*.test.js`）。
