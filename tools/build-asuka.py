"""日本書紀の日食のページの、飛鳥宮跡から見た西の稜線の表（anohi/nihonshoki/yama.js）を作る。
使い方: python tools/build-asuka.py <標高タイルのフォルダ> <出す先.js>
標高の読み方と稜線の計算（地球の丸みと大気の曲がり、目の高さ 3 m）は tools/build-tosa.py の物を使う。タイルは国土地理院の dem_png（z-x-y.png）。フォルダに在る物だけを読み、取りにいかない。
60 km より遠くは見ない（飛鳥の西は、葛城の山が 13 km ほどに在り、その先は見えない）。numpy・scipy・Pillow が要る。"""
import io, json, os, sys
import numpy as np

TILES, OUT = sys.argv[1:3]
LAT, LON, A0, A1, STEP = 34.4736, 135.8206, 255, 272, .25
g = {}
src = io.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build-tosa.py'), encoding='utf-8').read().split('def smooth')[0]
exec(src.replace('TILES, TABLE, OUT = sys.argv[1:4]', 'TILES = ' + repr(TILES)), g)
ground = float(g['elev'](np.array([LAT]), np.array([LON]), 14)[0][0])
R = [round(max(v for v in g['ray'](LAT, LON, float(a), ground + 3)[0] if v is not None), 2) for a in np.arange(A0, A1 + STEP / 2, STEP)]
io.open(OUT, 'w', encoding='utf-8', newline='\n').write(
    "'use strict';\n/* 生成物: tools/build-asuka.py。地理院タイル（標高タイル（基盤地図情報数値標高モデル））を加工して作成 https://maps.gsi.go.jp/development/ichiran.html\n"
    f"   飛鳥宮跡（北緯 {LAT}°・東経 {LON}°、標高 {ground:.0f} m、目の高さ 3 m）から見た西の稜線の高さ（度）。方位 {A0}°から {STEP}° ごと */\n"
    f"const YAMA = {{ a0: {A0}, step: {STEP}, deg: {json.dumps(R)} }};\nif (typeof module !== 'undefined') module.exports = YAMA;\n")
