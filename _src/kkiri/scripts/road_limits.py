"""도로 제한 속도 자료 만들기. 단속카메라.csv 에는 scripts/data/jeju_cams.txt(제주자치경찰단 지도, 2026-03-31)를 먼저 붙여야 한다. 전국 자료에는 제주 자치경찰 것이 빠져 있다.
 쓰기: python3 scripts/road_limits.py <표준노드링크 폴더> <단속카메라.csv> <어린이보호구역.csv> <나갈 폴더>

국토교통부 표준노드링크의 최고제한속도는 옛 값이 많다 (단속 카메라와 견주면 넷 중 하나가 다르다).
그래서 경찰청 단속 카메라(전국무인교통단속카메라표준데이터)로 고치고, 카메라가 확인해 준 길만 '확실'로 표시한다.
  확실(1): 같은 이름·같은 원래 숫자의 길에서 3km 안의 카메라들이 같은 숫자를 말할 때 그 값 (숨겨 둔 카메라로 재면 약 93% 맞음)
  애매(0): 나머지. 앱은 초과를 알리지 않는다
0.1도 칸마다 파일 하나. 첫 줄 = 도로 이름들(탭), 그다음 줄 = 제한속도,확실,이름 번호,점들(십만분의 1도 차이값)"""
import sys, os, csv, collections
import numpy as np, shapefile, shapely
from pyproj import CRS, Transformer
from scipy.spatial import cKDTree
D = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
def num(n):
    n = 2 * n if n >= 0 else -2 * n - 1; o = ''
    while n >= 32: o += D[32 + (n & 31)]; n >>= 5
    return o + D[n]
src, cams, schools, out = sys.argv[1:5]
crs = CRS.from_wkt(open(f'{src}/MOCT_LINK.prj').read())
fwd, back = (Transformer.from_crs(a, b, always_xy=True) for a, b in ((crs, 'EPSG:4326'), ('EPSG:4326', crs)))
G, name, raw = [], [], []
for sr in shapefile.Reader(f'{src}/MOCT_LINK.shp', encoding='cp949').iterShapeRecords():
    if len(sr.shape.points) < 2: continue
    n = (sr.record['ROAD_NAME'] or '').strip().replace('\t', ' '); v = int(sr.record['MAX_SPD'] or 0)
    G.append(shapely.LineString(sr.shape.points)); name.append('' if n == '-' else n); raw.append(v if 20 <= v <= 120 and v % 10 == 0 else 0)
G = np.array(G); tree = shapely.STRtree(G)

C, Z = [], []   # 카메라: 값, 자리, 그 도로의 이름·원래 숫자 / 보호구역: 값, 종류, 자리, 반경, 도로 이름
for r in csv.DictReader(open(cams, encoding='cp949', errors='replace')):
    try: v, la, lo = int(r['제한속도']), float(r['위도']), float(r['경도'])
    except ValueError: continue
    if not (30 <= v <= 120) or r['단속구분'].lstrip('0') in ('3', '4'): continue
    p = shapely.Point(*back.transform(lo, la)); hit = sorted((shapely.distance(p, G[j]), j) for j in tree.query(p, predicate='dwithin', distance=25))
    if not hit: continue
    want = r['도로노선명'].strip(); j = next((j for _, j in hit if want and name[j] == want), hit[0][1])
    zone = r['보호구역구분'].lstrip('0')
    if zone in ('1', '2') and v <= 50:   # 1 = 노인, 2 = 어린이. 잘못 적은 곳이 있어 설치장소 글로 한 번 더 본다
        w = r['설치장소']; old = '노인' in w or zone == '1' and not any(k in w for k in ('초교', '초등', '유치원', '어린이'))
        Z.append((v, 's' if old else 'c', lo, la, 150 if name[j] else 80, name[j]))
    C.append((v, p.x, p.y, name[j], raw[j], r['보호구역구분'].lstrip('0') in ('1', '2'), j))
print('쓴 카메라', len(C))
sure = {}
for v, *_, zone, j in C:   # 보호구역은 그 자리에서 원래 숫자와 같을 때만 믿는다. 구역이 어디까지인지 모른다
    if zone and v == raw[j]: sure[j] = v
by = collections.defaultdict(list)
for c in C:
    if not c[5] and c[3]: by[c[3], c[4]].append(c)
mid = shapely.centroid(G); X = np.c_[shapely.get_x(mid), shapely.get_y(mid)]
groups = collections.defaultdict(list)
for i, k in enumerate(zip(name, raw)):
    if k in by: groups[k].append(i)
for k, ids in groups.items():
    cs = by[k]; t = cKDTree([(c[1], c[2]) for c in cs])
    for i, js in zip(ids, t.query_ball_point(X[ids], 3000)):
        if not js: continue
        o = sorted((float(np.hypot(X[i][0] - cs[j][1], X[i][1] - cs[j][2])), cs[j][0]) for j in js)
        d, v = o[0]; other = next((e for e, w in o if w != v), None)
        same = sum(w == v for _, w in o) / len(o)
        if v == raw[i]: ok = same >= 0.75                                  # 국토부 숫자를 카메라가 확인해 준 길: 약 93% 맞음
        else: ok = d < 300 and (other or 9999) > 600 or same == 1 and len(o) > 1 and d < 1000   # 서로 다르면 더 엄하게: 약 91%
        if ok: sure[i] = v
for v, *_, zone, j in C:   # 카메라가 서 있는 바로 그 구간
    if not zone and G[j].length < 500: sure.setdefault(j, v)
print('확실한 구간', len(sure), '고친 구간', sum(raw[i] != v for i, v in sure.items()))

tiles = collections.defaultdict(lambda: ({}, []))
for i, g in enumerate(G):
    xs, ys = fwd.transform(*np.array(g.simplify(2.5).coords).T); v = sure.get(i, raw[i])
    p = [(round(x * 1e5), round(y * 1e5)) for x, y in zip(xs, ys)]
    a, b = [q[0] for q in p], [q[1] for q in p]
    for tx in range((min(a) - 30) // 10000, (max(a) + 30) // 10000 + 1):   # 걸친 칸마다 넣는다 (경계 30m 여유)
        for ty in range((min(b) - 30) // 10000, (max(b) + 30) // 10000 + 1):
            names, lines = tiles[tx, ty]; px, py, s = tx * 10000, ty * 10000, ''
            for x, y in p: s += num(x - px) + num(y - py); px, py = x, y
            lines.append(f'{v},{int(i in sure)},{names.setdefault(name[i], len(names))},{s}')
os.makedirs(out, exist_ok=True); size = 0
for (x, y), (names, lines) in tiles.items():
    t = '\n'.join(['\t'.join(names), *lines]); size += len(t.encode()); open(f'{out}/{x}_{y}.txt', 'w').write(t)
print(f'칸 {len(tiles)}개, {size / 1e6:.1f}MB')

# 학교·유치원 자리(전국어린이보호구역표준데이터). 제한 속도가 없는 자료라 값은 0: 앱은 숫자 없이 '학교 앞'이라고만 한다
for r in csv.DictReader(open(schools, encoding='cp949', errors='replace')):
    try: la, lo = float(r['위도']), float(r['경도'])
    except ValueError: continue
    if r['어린이보호구역지정여부'].strip() == 'N' or not (33 < la < 39 and 124 < lo < 132): continue
    Z.append((0, 'c', lo, la, 180 if '학교' in r['시설종류'] else 120, ''))
# 단속 카메라 자리: 값(신호만 보면 0),경도,위도,도로 이름. 같은 기둥에 여럿이면 하나로
seen, spots = {}, collections.defaultdict(list)
for r in csv.DictReader(open(cams, encoding='cp949', errors='replace')):
    try: v, la, lo = int(r['제한속도'] or 0), float(r['위도']), float(r['경도'])
    except ValueError: continue
    if r['단속구분'].lstrip('0') in ('3', '4') or not (33 < la < 39 and 124 < lo < 132): continue   # 주정차 단속은 뺀다
    v = v if 30 <= v <= 120 else 0; x, y = round(lo * 1e5), round(la * 1e5)
    if any((v, x // 25 + a, y // 25 + b) in seen for a in (-1, 0, 1) for b in (-1, 0, 1)): continue
    seen[v, x // 25, y // 25] = 1; p = shapely.Point(*back.transform(lo, la)); hit = sorted((shapely.distance(p, G[j]), j) for j in tree.query(p, predicate='dwithin', distance=30))
    want = r['도로노선명'].strip(); near = next((name[j] for _, j in hit if want and name[j] == want), name[hit[0][1]] if hit else '')
    spots[x // 10000, y // 10000].append(f'{v},{x % 10000},{y % 10000},{near}')
os.makedirs(f'{out}/cam', exist_ok=True)
for (x, y), lines in spots.items(): open(f'{out}/cam/{x}_{y}.txt', 'w').write('\n'.join(lines))
print('카메라 자리', sum(map(len, spots.values())))

# 보호구역 표지판: 값,종류(c 어린이 s 노인),경도,위도(칸 안의 십만분의 1도),반경 m,도로 이름(비면 아무 길)
zones = collections.defaultdict(set)
for v, kind, lo, la, r, n in Z:
    x, y = round(lo * 1e5), round(la * 1e5)
    for tx in range((x - 350) // 10000, (x + 350) // 10000 + 1):
        for ty in range((y - 350) // 10000, (y + 350) // 10000 + 1): zones[tx, ty].add(f'{v},{kind},{x - tx * 10000},{y - ty * 10000},{r},{n}')
os.makedirs(f'{out}/zone', exist_ok=True)
for (x, y), lines in zones.items(): open(f'{out}/zone/{x}_{y}.txt', 'w').write('\n'.join(sorted(lines)))
print('보호구역 자리', len(Z), '어린이', sum(z[1] == 'c' for z in Z), '칸', len(zones))
