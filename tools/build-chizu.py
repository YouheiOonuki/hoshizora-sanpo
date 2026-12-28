"""日本書紀の日食の世界地図に使う陸の形（anohi/nihonshoki/chizu.js）を作る。
使い方: python tools/build-chizu.py <Natural Earth の ne_110m_land の GeoJSON>
点を 0.7 度まで間引き、小さい島（囲む箱の縦横が 2.5 度より小さい物）を落とす。日本列島の島は落とさない。値は 0.1 度を 1 にした整数で、経度・緯度の順に並べる"""
import json, math, pathlib, sys

def thin(p, e):
    if len(p) < 3: return p
    (x0, y0), (x1, y1) = p[0], p[-1]; n = math.hypot(x1 - x0, y1 - y0); far, at = 0, 0
    for i, (x, y) in enumerate(p[1:-1], 1):
        d = abs((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) / n if n else math.hypot(x - x0, y - y0)
        if d > far: far, at = d, i
    return [p[0], p[-1]] if far <= e else thin(p[:at + 1], e)[:-1] + thin(p[at:], e)

out = []
for f in json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'))['features']:
    g = f['geometry']
    for poly in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
        r = [tuple(q[:2]) for q in poly[0]]; X, Y = [q[0] for q in r], [q[1] for q in r]
        japan = min(X) > 128 and max(X) < 147 and min(Y) > 30 and max(Y) < 46
        if max(max(X) - min(X), max(Y) - min(Y)) < 2.5 and not japan: continue
        t = thin(r, .25 if japan else .7)
        if len(t) > 3: out.append([v for q in t[:-1] for v in (round(q[0] * 10), round(q[1] * 10))])
js = "'use strict';\n/* 生成物: tools/build-chizu.py。陸の形は Natural Earth（ne_110m_land、パブリックドメイン）。1 行が 1 つの陸で、経度・緯度の順。0.1 度が 1 */\nconst CHIZU = " + json.dumps(out, separators=(',', ':')).replace('],[', '],\n[') + ';\n'
(pathlib.Path(__file__).parent.parent / 'anohi/nihonshoki/chizu.js').write_text(js, encoding='utf-8', newline='\n'); print(len(out), len(js))
