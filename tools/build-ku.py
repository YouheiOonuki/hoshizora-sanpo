"""句の字を SVG の path にする（端末の書体で見た目が変わらないようにするため）。
使い方: python tools/build-ku.py <NotoSerifJP-VF.ttf> <出す先.js> <列の字> <列の字> …
蕪村の句: 菜の花や 月は東に 日は西に 蕪村
明月記: 天喜二年 四月中旬 以後 丑時 客星出觜参度 見東方 孛天関星 大如歳星 明月記
道長の歌: この世をば 我が世とぞ思ふ 望月の 欠けたることも なしと思へば 藤原道長
西行の歌: 願はくは 花の下にて 春死なむ そのきさらぎの 望月のころ 西行
赤壁賦: 月出於東山之上 徘徊於斗牛之間 蘇軾
土佐日記: 今宵の月は 海にぞ入る 山のはもなくて 海の中よりぞ 出でくる
荒海や: 荒海や 佐渡によこたふ 天河 芭蕉
本能寺の変の前日の日食: 天正十年 五月二十五日〜五月二十九日 六月一日〜六月六日（1 日 1 列）京都 安土
水島の戦いの日の日食: 寿永二年 閏十月一日 水島 闇の夜の如く
書体は Noto Serif JP（SIL Open Font License 1.1）。fontTools が要る。"""
import io, json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

COLS = sys.argv[3:]
f = instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 600})
cmap, gs, upm = f.getBestCmap(), f.getGlyphSet(), f['head'].unitsPerEm
out = []
for col in COLS:
    pen = SVGPathPen(gs, ntos=lambda v: str(round(v)))
    for i, c in enumerate(col):
        g = gs[cmap[ord(c)]]
        g.draw(TransformPen(pen, (100 / upm, 0, 0, -100 / upm, 50 - 50 * g.width / upm, i * 106 + 88)))
    out.append({'t': col, 'd': pen.getCommands()})
io.open(sys.argv[2], 'w', encoding='utf-8', newline='\n').write(
    "'use strict';\n/* 生成物: tools/build-ku.py（書体は Noto Serif JP、SIL Open Font License 1.1）。1 行が 1 列、1 字は 100×106 */\nconst KU = "
    + json.dumps(out, ensure_ascii=False) + ";\n")
