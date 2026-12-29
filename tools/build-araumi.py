"""芭蕉「荒海や」のページの、3 つの場所から見た陸の稜線の表（anohi/araumi/riku.js）を作る。
使い方: python tools/build-araumi.py <標高タイルのフォルダ> <出す先.js>
        python tools/build-araumi.py <標高タイルのフォルダ> --list   （要るタイルのうち、フォルダに無い物を z/x/y で出す）
タイルの読み方は tools/build-tosa.py の物を使う。タイルは国土地理院の dem_png（z-x-y.png。0 バイトは陸が 1 点も無いタイル）。フォルダに在る物だけを読み、取りにいかない。
地球の丸みと大気の曲がりを入れ、目の高さは地面から 3 m。佐渡・遠い陸（20 km から）・近い陸の 3 枚に分ける。numpy・scipy・Pillow が要る。"""
import io, json, math, os, sys
import numpy as np

TILES, OUT = sys.argv[1:3]
g = {}
src = io.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build-tosa.py'), encoding='utf-8').read().split('def elev')[0]
exec(src.replace('TILES, TABLE, OUT = sys.argv[1:4]', 'TILES = ' + repr(TILES)), g)
tile, Re, K = g['tile'], g['Re'], g['K']
PLACES = {'izumozaki': (37.5416, 138.6861), 'naoetsu': (37.1711, 138.2431), 'takada': (37.11, 138.2558)}
SADO = (137.95, 138.65, 37.75, 38.40)                       # 佐渡を囲む箱（西・東・南・北）
STEP, FAR = .5, 20000
LIST = OUT == '--list'; need = set()


def elev(la, lo, z):
    o = np.full(la.shape, np.nan)
    for q in set(z.tolist()):
        n = 2 ** q; X = (lo + 180) / 360 * n; Y = (1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n; xi, yi = X.astype(int), Y.astype(int); m = z == q
        for x, y in set(zip(xi[m].tolist(), yi[m].tolist())):
            t = tile(q, x, y)
            if t is None: need.add((q, x, y)); continue
            s = m & (xi == x) & (yi == y); o[s] = t[(Y[s] % 1 * 256).astype(int), (X[s] % 1 * 256).astype(int)]
    return o


D = np.concatenate([np.arange(60, 2500, 25), np.arange(2500, 20000, 90), np.arange(20000, 135000, 150)]).astype(float)
DROP = D * D * (1 - K) / 2 / Re
out = {}
for name, (la, lo) in PLACES.items():
    e0 = elev(np.array([la]), np.array([lo]), np.array([12]))[0]; h0 = (0 if math.isnan(e0) else max(e0, 0)) + 3
    sea = -math.degrees(math.sqrt(2 * h0 * (1 - K) / Re)); rows = [[], [], []]; top = (-9, 0, 0, 0)
    for az in np.arange(0, 360, STEP):
        a, p, l, t = D / Re, math.radians(la), math.radians(lo), math.radians(az)
        q = np.arcsin(np.sin(p) * np.cos(a) + np.cos(p) * np.sin(a) * np.cos(t)); LA, LO = np.degrees(q), np.degrees(l + np.arctan2(np.sin(t) * np.sin(a) * np.cos(p), np.cos(a) - np.sin(p) * np.sin(q)))
        sado = (LO > SADO[0]) & (LO < SADO[1]) & (LA > SADO[2]) & (LA < SADO[3]) & (D > FAR)
        use = sado | (D < 85000)                            # 佐渡のほかは 85 km まで
        z = np.where(sado, 10, np.where(D < 2500, 12, np.where(D < FAR, 10, 8)))
        e = np.full(D.shape, np.nan); e[use] = elev(LA[use], LO[use], z[use])
        deg = np.nan_to_num(np.degrees(np.arctan2(e - h0 - DROP, D)), nan=-9)
        for k, m in enumerate((sado, ~sado & (D >= FAR), D < FAR)):
            i = np.nonzero(m)[0]; v = -9 if not len(i) else deg[i].max(); rows[k].append(round((v - sea) * 100) if v > sea else 0)
            if k == 0 and v > top[0]: j = i[deg[i].argmax()]; top = (v, az, D[j], e[j])
    out[name] = {'h': round(h0, 1), 'sado': rows[0], 'far': rows[1], 'near': rows[2]}
    az = [i * STEP for i, v in enumerate(rows[0]) if v]
    if not LIST: print(name, f'目の高さ {h0:.1f} m  水平線 {sea:.2f}°  佐渡のいちばん高い所 {top[0]:.2f}°（水平線から {top[0] - sea:.2f}°）方位 {top[1]} 距離 {top[2] / 1000:.0f} km 標高 {top[3]:.0f} m  佐渡の見える方位', az[:1], az[-1:], len(az), '近い陸の最大', max(rows[2]) / 100)
if LIST:
    for z, x, y in sorted(need): print(f'{z}/{x}/{y}')
    sys.exit()
if need: sys.exit(f'タイルが無い: {sorted(need)}')


def pack(v):
    """0 が続く所は [0 の数] に、ほかは 0.01° の整数のまま"""
    o, n = [], 0
    for x in v + [None]:
        if x == 0: n += 1; continue
        if n: o.append([n]); n = 0
        if x is not None: o.append(x)
    return json.dumps(o, separators=(',', ':'))


io.open(OUT, 'w', encoding='utf-8', newline='\n').write(
    "'use strict';\n/* 生成物: tools/build-araumi.py。地理院タイル（標高タイル（基盤地図情報数値標高モデル））を加工して作成 https://maps.gsi.go.jp/development/ichiran.html\n"
    f"   見る場所から、方位 0°（北）から {STEP}° ごとの、水平線から上の稜線の高さ（0.01°）。sado = 佐渡、far = 20 km より遠い陸（85 km まで）、near = 近い陸。[n] は 0 が n 個。h = 目の高さ（m） */\n"
    'const RIKU = {\n' + ''.join(f"  {n}: {{ h: {v['h']}, sado: {pack(v['sado'])},\n    far: {pack(v['far'])},\n    near: {pack(v['near'])} }},\n" for n, v in out.items())
    + "};\nif (typeof module !== 'undefined') module.exports = RIKU;\n")
