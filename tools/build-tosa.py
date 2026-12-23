"""土佐日記のページの、点ごとの稜線の表と地図の線（anohi/tosa/ten.js）を作る。
使い方: python tools/build-tosa.py <標高タイルのフォルダ> <点の表 tosa-ten.md> <出す先.js>
標高タイルは国土地理院の dem_png（z-x-y.png。0 バイトは陸が 1 点も無いタイル）。フォルダに在る物だけを読み、取りにいかない。
点の場所・目の高さ・稜線の高さ・距離・方位は、点の表の値をそのまま写す。ここで計算するのは、絵に使う方位ごとの稜線（0.25° ごと、近い・中ほど・遠いの 3 枚。標高のマス 1 つの見かけの幅でならす）。
無いタイルに 2000 m の山が在ったとしたら稜線が上がる方位は「不明」にして、絵に出さない。numpy・scipy・Pillow が要る。"""
import io, json, math, os, re, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

TILES, TABLE, OUT = sys.argv[1:4]
Re, K, EYE = 6371000., .13, 3.                     # 地球の半径、大気の曲がり、地面から目までの高さ
STEP = .25
BANDS = (2000, 12000, 200000)                      # 近い・中ほど・遠いの境（m）
RANGE = {'8': (264, 302), '20': (88, 160)}
_t = {}


def tile(z, x, y):
    k = (z, x, y)
    if k not in _t:
        p = os.path.join(TILES, f'{z}-{x}-{y}.png')
        if not os.path.exists(p): _t[k] = None
        elif not os.path.getsize(p): _t[k] = np.full((256, 256), np.nan)
        else:
            q = np.array(Image.open(p).convert('RGB')).astype(np.int64); v = q[..., 0] * 65536 + q[..., 1] * 256 + q[..., 2]
            _t[k] = np.where(v == 1 << 23, np.nan, np.where(v > 1 << 23, v - (1 << 24), v) * .01)
    return _t[k]


def elev(la, lo, z):
    """標高（海は nan）と、手元に無いか。細かいタイルが無い所は粗いタイルで補う"""
    la, lo = np.asarray(la, float), np.asarray(lo, float); z = np.broadcast_to(z, la.shape); o = np.full(la.shape, np.nan); un = np.ones(la.shape, bool)
    for q in (14, 12, 10):
        m = un & (z >= q)
        if not m.any(): continue
        n = 2 ** q; X = (lo + 180) / 360 * n; Y = (1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n; xi, yi = X.astype(int), Y.astype(int)
        for x, y in set(zip(xi[m].tolist(), yi[m].tolist())):
            t = tile(q, x, y)
            if t is None: continue
            s = m & (xi == x) & (yi == y); o[s] = t[(Y[s] % 1 * 256).astype(int), (X[s] % 1 * 256).astype(int)]; un[s] = False
    return o, un


_s, _d = [], 40.
while _d < 200000:
    _s.append((_d, 14 if _d < 3000 else 12 if _d < 25000 else 10)); _d += 10 if _d < 3000 else 35 if _d < 25000 else 130
D, Z = np.array([a for a, _ in _s]), np.array([b for _, b in _s]); DROP = D * D * (1 - K) / 2 / Re


def ray(la, lo, az, h0):
    """1 つの方位の、3 枚の稜線の高さ（度。陸が水平線より上に出ない時は None）、その場所の標高のマス 1 つの見かけの幅（度）、不明か"""
    a, p, l, t = D / Re, math.radians(la), math.radians(lo), math.radians(az)
    q = np.arcsin(np.sin(p) * np.cos(a) + np.cos(p) * np.sin(a) * np.cos(t)); e, un = elev(np.degrees(q), np.degrees(l + np.arctan2(np.sin(t) * np.sin(a) * np.cos(p), np.cos(a) - np.sin(p) * np.sin(q))), Z)
    deg = np.nan_to_num(np.degrees(np.arctan2(e - h0 - DROP, D)), nan=-9); sea = -math.degrees(math.sqrt(2 * h0 * (1 - K) / Re)); r, wd, near = [], [], 0
    for far in BANDS: m = np.nonzero((D >= near) & (D < far))[0]; i = m[deg[m].argmax()]; v = deg[i]; r.append(float(v) if v > sea else None); wd.append(math.degrees(40075017 * math.cos(p) / 2 ** Z[i] / 256 / D[i])); near = far
    top = max([sea] + [v for v in r if v is not None])
    return r, wd, bool((np.where(un, np.degrees(np.arctan2(2000 - h0 - DROP, D)), -9) > top).any())


def smooth(v, w):
    """稜線を、マス 1 つの見かけの幅で方位の向きにならす。近い山が、標高のマスの形の階段に見えないように"""
    a = np.arange(len(v)) * STEP; k = np.array([x is not None for x in v]); h = np.array([x or 0. for x in v]); o = []
    for i, x in enumerate(v):
        g = np.exp(-((a - a[i]) / max(.6 * w[i], .01)) ** 2 / 2) * k * (np.abs(a - a[i]) <= min(a[i], a[-1] - a[i]) + 1e-9)   # 端では、左右の幅をそろえる
        o.append(None if x is None else float((g * h).sum() / g.sum()))
    return o


AB = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
def pack(v):
    """0.01° ごとの 2 字。-1° を 1 とし、陸なしは 00。全部が陸なしなら空"""
    n = [0 if x is None else min(3843, round((x + 1) * 100) + 1) for x in v]; return ''.join(AB[i // 62] + AB[i % 62] for i in n) if any(n) else ''


ID = {'前浜': 'maehama', '十市・石土池': 'tochi', '池': 'ike', '室津港': 'murotsu', '津呂': 'tsuro', '白浜': 'shirahama'}
def points():
    P = {'8': [], '20': []}; g = ''
    for l in io.open(TABLE, encoding='utf-8'):
        if l.startswith('#'): g = l
        c = [x.strip().replace('*', '') for x in l.strip().strip('|').split('|')]
        if len(c) != 11 or not re.match(r'^[\d.]+, [\d.]+$', c[1]): continue
        la, lo = map(float, c[1].split(',')); n = c[0]
        for d in ('8', '20'):
            r = c[3:7] if d == '8' else c[7:11]; beach = '浜辺' in g
            if not (n in (('前浜', '十市・石土池', '池') if d == '8' else ('室津港', '津呂', '白浜')) or (beach if d == '8' else '岬の' in g)): continue
            if '以上' in r[1] or '決め' in r[0]: raise SystemExit(f'{d} 日 {n}: 言い切れない点')
            m = re.match(r'([\d.]+) km、(\d+) m', r[2]); P[d].append(dict(id=ID.get(n) or ('h' if beach else 'w' if n[0] == '西' else 'e') + n[1:], la=la, lo=lo, eye=int(c[2].split()[0]), az=int(r[3]), deg=float(r[1]) if m else None, km=float(m[1]) if m else None, m=int(m[2]) if m else None))
    return P


def trace(F, lv):
    """格子 F の高さ lv の線（外は低い扱い）。閉じた輪の一覧"""
    F = np.pad(F, 1, constant_values=-1e4); H, W = F.shape; nx = {}
    def cut(y0, x0, y1, x1): a, b = F[y0, x0], F[y1, x1]; t = (lv - a) / (b - a); return (round(x0 + (x1 - x0) * t, 3), round(y0 + (y1 - y0) * t, 3))
    I = F >= lv; k = I[:-1, :-1] * 8 + I[:-1, 1:] * 4 + I[1:, 1:] * 2 + I[1:, :-1] * 1
    for y, x in zip(*np.nonzero((k > 0) & (k < 15))):
        e = {'t': lambda: cut(y, x, y, x + 1), 'r': lambda: cut(y, x + 1, y + 1, x + 1), 'b': lambda: cut(y + 1, x, y + 1, x + 1), 'l': lambda: cut(y, x, y + 1, x)}
        for a, b in {1: ['lb'], 2: ['br'], 3: ['lr'], 4: ['rt'], 5: ['lt', 'rb'], 6: ['bt'], 7: ['lt'], 8: ['tl'], 9: ['tb'], 10: ['tr', 'bl'], 11: ['tr'], 12: ['rl'], 13: ['rb'], 14: ['bl']}[int(k[y, x])]: nx.setdefault(e[a](), []).append(e[b]())
    R = []
    while nx:
        s = next(iter(nx)); r = [s]; c = s
        while c in nx:
            q = nx[c].pop()
            if not nx[c]: del nx[c]
            if q == s: break
            r.append(q); c = q
        R.append(r)
    return R


def thin(P, tol):
    """Douglas–Peucker"""
    if len(P) < 3: return P
    keep = np.zeros(len(P), bool); keep[0] = keep[-1] = True; st = [(0, len(P) - 1)]; A = np.array(P)
    while st:
        i, j = st.pop()
        if j - i < 2: continue
        v = A[j] - A[i]; L = math.hypot(*v); q = A[i + 1:j] - A[i]; dd = np.abs(v[0] * q[:, 1] - v[1] * q[:, 0]) / L if L > 1e-9 else np.hypot(q[:, 0], q[:, 1]); m = int(dd.argmax())
        if dd[m] > tol: keep[i + 1 + m] = True; st += [(i, i + 1 + m), (i + 1 + m, j)]
    return [p for p, k in zip(P, keep) if k]


def chart(lo0, lo1, la0, la1, W, levels, landfill):
    """地図の線。幅 W の座標（読むのは 3 倍の細かさ）で、陸と、levels（m）より高い所。landfill = 手元のタイルに無いが陸の所（緯度・経度の範囲）"""
    H = round(W * (la1 - la0) / ((lo1 - lo0) * math.cos(math.radians((la0 + la1) / 2)))); W, H = W * 3, H * 3; xs, ys = (np.arange(W) + .5) / W, (np.arange(H) + .5) / H
    la, lo = np.meshgrid(la1 - ys * (la1 - la0), lo0 + xs * (lo1 - lo0), indexing='ij'); e, un = elev(la, lo, 14); land = ~np.isnan(e)
    f = un & (la > landfill[0]) & (lo > landfill[1]) if landfill else un & False; i = distance_transform_edt(~land, return_distances=False, return_indices=True); near = e[i[0], i[1]]; land |= f; e = np.where(f, near, e); print('地図', W, H, '手元に無い所', f'{un.mean():.1%}', 'うち陸で埋めた所', f'{f.mean():.1%}')
    def path(F, lv, tol, small):   # tol と small は地図の座標で
        o = []
        for r in trace(F, lv):
            a = np.array(r); s = abs(np.dot(a[:, 0], np.roll(a[:, 1], 1)) - np.dot(a[:, 1], np.roll(a[:, 0], 1))) / 2
            if s < small * 9: continue
            far = int(np.hypot(*(a - a[0]).T).argmax()); r = thin(r[:far + 1], tol * 3) + thin(r[far:] + r[:1], tol * 3)[1:-1]
            o.append('M' + 'L'.join(f'{(x - .5) / 3:.1f} {(y - .5) / 3:.1f}'.replace('.0', '') for x, y in r) + 'Z')
        return ''.join(o)
    h = gaussian_filter(np.where(land, np.nan_to_num(e), 0), 6.6)
    return dict(box=[lo0, lo1, la0, la1], w=W // 3, h=H // 3, land=path(gaussian_filter(land.astype(float), .8), .5, .35, 1.2), hills=[path(h, v, .6, 60) for v in levels])


def main():
    P = points(); out = {}
    for d, S in P.items():
        a0, a1 = RANGE[d]; az = np.arange(a0, a1 + 1e-9, STEP)
        S.sort(key=(lambda p: p['lo']) if d == '8' else (lambda p: (p['lo'] > 134.178, p['la'] if p['lo'] > 134.178 else -p['la'])))   # 8 日は西から東へ。20 日は西岸を南へ下り、東岸を北へ上がる
        for p in S:
            L = [[], [], []]; w = [[], [], []]; ok = []
            for z in az:
                r, q, un = ray(p['la'], p['lo'], z, p['eye']); ok.append(not un)
                for i in range(3): L[i].append(None if un else r[i]); w[i].append(q[i])
            i = int(np.abs(az - p['az']).argmin()); lo = hi = i
            assert ok[i], p
            while lo > 0 and ok[lo - 1]: lo -= 1
            while hi < len(az) - 1 and ok[hi + 1]: hi += 1
            p['k'] = [float(az[lo]), float(az[hi])]; p['r'] = [pack(smooth(v[lo:hi + 1], q[lo:hi + 1])) for v, q in zip(L, w)]
        out[d] = S; print(d, '日', len(S), '点。描ける方位の幅、いちばん狭い点', min((p['k'][1] - p['k'][0], p['id'], p['k']) for p in S))
    M = {'8': chart(133.522, 134.018, 33.405, 33.597, 1000, (100, 300, 600), (33.45, 134.0)), '20': chart(134.082, 134.214, 33.233, 33.323, 600, (50, 120, 200), None)}
    io.open(OUT, 'w', encoding='utf-8', newline='\n').write("'use strict';\n/* 生成物: tools/build-tosa.py。地理院タイル（標高タイル（基盤地図情報数値標高モデル））を加工して作成 https://maps.gsi.go.jp/development/ichiran.html\n   点: la lo = 緯度と経度、eye = 目の高さ（m）、az = 月の中心が稜線にかかる方位、deg km m = その方位の稜線の見かけの高さ・距離・標高（海からの点は null）、\n   k = 絵に出せる方位の範囲、r = 方位 0.25° ごとの稜線（近い・中ほど・遠い。2 字で 0.01°） */\nconst TOSA_TEN = " + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ";\nconst TOSA_MAP = " + json.dumps(M, separators=(',', ':')) + ";\nif (typeof module !== 'undefined') module.exports = { TOSA_TEN, TOSA_MAP }; else window.TosaTen = { TOSA_TEN, TOSA_MAP };\n")
    print(os.path.getsize(OUT), 'バイト')


main()
