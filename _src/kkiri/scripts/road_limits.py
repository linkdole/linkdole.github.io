"""국토교통부 표준노드링크(MOCT_LINK.shp) → 0.1도 칸 파일. 쓰기: python3 scripts/road_limits.py <shp 폴더> <나갈 폴더>
한 줄 = 제한속도,점들(십만분의 1도 차이값). 앱(services/roadLimit.js)이 달리는 칸만 받아 읽는다."""
import sys, os, collections
import shapefile
from pyproj import CRS, Transformer
from shapely.geometry import LineString
D = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
def num(n):
    n = 2 * n if n >= 0 else -2 * n - 1; o = ''
    while n >= 32: o += D[32 + (n & 31)]; n >>= 5
    return o + D[n]
src, out = sys.argv[1:3]
path = next(os.path.join(r, f) for r, _, fs in os.walk(src) for f in fs if f.upper().endswith('LINK.SHP') and 'MULTI' not in f.upper())
prj = open(path[:-4] + '.prj').read(); tr = Transformer.from_crs(CRS.from_wkt(prj), 'EPSG:4326', always_xy=True)
r = shapefile.Reader(path, encoding='cp949'); names = [f[0] for f in r.fields[1:]]; iv = names.index('MAX_SPD')
tiles = collections.defaultdict(list); hist = collections.Counter(); jeju = collections.Counter()
for sr in r.iterShapeRecords():
    v = int(sr.record[iv] or 0); hist[v] += 1
    pts = sr.shape.points
    if len(pts) < 2: continue
    line = LineString(pts).simplify(2.5); xs, ys = tr.transform(*zip(*line.coords))
    if ys[0] < 34 and 126 < xs[0] < 127: jeju[v] += 1
    v = v if 20 <= v <= 120 and v % 10 == 0 else 0
    p = [(round(x * 1e5), round(y * 1e5)) for x, y in zip(xs, ys)]
    # 걸친 칸마다 넣는다 (경계 30m 여유)
    X = [a for a, _ in p]; Y = [b for _, b in p]
    for tx in range((min(X) - 30) // 10000, (max(X) + 30) // 10000 + 1):
        for ty in range((min(Y) - 30) // 10000, (max(Y) + 30) // 10000 + 1):
            px, py, s = tx * 10000, ty * 10000, ''
            for a, b in p: s += num(a - px) + num(b - py); px, py = a, b
            tiles[tx, ty].append(f'{v},{s}')
os.makedirs(out, exist_ok=True); total = 0; big = 0
for (x, y), lines in tiles.items():
    t = '\n'.join(lines); total += len(t); big = max(big, len(t)); open(f'{out}/{x}_{y}.txt', 'w').write(t)
print('항목', names); print('전국', sum(hist.values()), hist.most_common(20)); print('제주', sum(jeju.values()), jeju.most_common(12))
print(f'칸 {len(tiles)}개, 모두 {total/1e6:.1f}MB, 가장 큰 칸 {big/1e3:.0f}KB')
