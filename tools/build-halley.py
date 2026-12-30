"""837 年・684 年・1222 年のハレー彗星の位置の表を JPL Horizons から取り、anohi/halley/kidou.js と tests/fixtures/halley-horizons.json を書き出す。
使い方: python tools/build-halley.py
・kidou.js … 3 時間ごと（世界時）の、その場所から見た J2000 の赤経・赤緯（光の届く時間を入れた位置）と距離。間は sora.js が補う
・fixtures … 1 時間ごとの方位・高さ（大気の浮き上がり無し）。sora.js の計算をこの値と照らす
外への要求は 1.6 秒に 1 件"""
import json, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = 'https://ssd.jpl.nasa.gov/api/horizons.api?'
NIGHTS = [('837', '90000015', '135.76,35.02,0.05', 'AD 837-Apr-07 12:00', 'AD 837-Apr-18 00:00'),
          ('684', '90000013', '135.8206,34.4736,0.1', 'AD 684-Sep-03 06:00', 'AD 684-Sep-13 21:00'),
          ('1222', '90000020', '139.55,35.32,0.02', 'AD 1222-Sep-06 06:00', 'AD 1222-Oct-07 00:00')]


def ephemeris(cmd, site, start, stop, step, quantities):
    q = dict(format='text', COMMAND=f"'{cmd};'", OBJ_DATA="'NO'", MAKE_EPHEM="'YES'", EPHEM_TYPE="'OBSERVER'", CENTER="'coord@399'", COORD_TYPE="'GEODETIC'",
             SITE_COORD=f"'{site}'", START_TIME=f"'{start}'", STOP_TIME=f"'{stop}'", STEP_SIZE=f"'{step}'", QUANTITIES=f"'{quantities}'", ANG_FORMAT="'DEG'", CSV_FORMAT="'YES'")
    with urllib.request.urlopen(urllib.request.Request(API + urllib.parse.urlencode(q), headers={'User-Agent': 'text-research-script/1.0'}), timeout=90) as r:
        text = r.read().decode()
    time.sleep(1.6)
    if '$$SOE' not in text:
        raise SystemExit(text[-800:])
    return [[c.strip() for c in line.split(',')] for line in text.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()]


table, check = {}, {}
for name, cmd, site, start, stop in NIGHTS:
    rows = ephemeris(cmd, site, start, stop, '3 h', '1,20')
    table[name] = dict(from_=rows[0][0], rows=[[round(float(r[3]), 4), round(float(r[4]), 4), round(float(r[5]), 5)] for r in rows])
    check[name] = [[r[0], round(float(r[3]), 3), round(float(r[4]), 3)] for r in ephemeris(cmd, site, start, stop, '1 h', '4')]
    print(name, len(rows), rows[0][0], rows[-1][0], len(check[name]))

month = {'Apr': 4, 'Sep': 9}
lines = []
for name, t in table.items():
    y, m, d = t['from_'].split(' ')[0].split('-')
    h = int(t['from_'].split(' ')[1][:2])
    lines.append(f"  {name}: {{ y: {int(y)}, m: {month[m]}, d: {int(d)}, h: {h}, step: 3, rows: {json.dumps(t['rows'], separators=(',', ':'))} }}")
js = """'use strict';
/* 生成物: tools/build-halley.py（JPL Horizons、1P/Halley の 837 年・684 年・1222 年の回帰。https://ssd.jpl.nasa.gov/horizons/）。
   平安京・飛鳥・鎌倉から見た J2000 の赤経・赤緯（度）と距離（天文単位）。y・m・d・h（ユリウス暦、世界時）から step 時間ごと */
const KIDOU = {
""" + ',\n'.join(lines) + "\n};\nif (typeof module !== 'undefined') module.exports = KIDOU;\n"
(ROOT / 'anohi/halley/kidou.js').write_bytes(js.encode())
(ROOT / 'tests/fixtures/halley-horizons.json').write_bytes((json.dumps({'source': 'JPL Horizons, 1P/Halley (837: 90000015, 684: 90000013, 1222: 90000020). [UT, azimuth, elevation (airless)]', **check}, separators=(',', ':')) + '\n').encode())
