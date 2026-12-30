"""지도에 세울 표지판 자료 만들기. 쓰기: python3 scripts/road_signs.py <표준노드링크 폴더> <어린이보호구역.csv> <나갈 폴더>

표준노드링크 TURNINFO: 101 좌회전 금지, 102 직진 금지, 103 우회전 금지, 011 유턴 되는 곳. 길이 꺾인 각도와 맞는 것만 쓴다.
실제 기둥의 자리는 자료에 없으므로, 그 길로 교차로에 다가가는 쪽 18m 앞 오른쪽에 세운다.
MOCT_LINK: 터널(ROAD_TYPE 002) 들머리, 높이 제한(REST_H cm, 4m 이하만), 무게 제한(REST_W kg) 시작점.
한 줄 = '종류,경도,위도[,값]' (0.1도 칸 안의 십만분의 1도)"""
import sys, os, csv, math, collections
import shapefile, shapely
from pyproj import CRS, Transformer
src, schools, out = sys.argv[1:4]
crs = CRS.from_wkt(open(f'{src}/MOCT_LINK.prj').read())
fwd, back = (Transformer.from_crs(a, b, always_xy=True) for a, b in ((crs, 'EPSG:4326'), ('EPSG:4326', crs)))
turns = [(str(r['ST_LINK']), str(r['ED_LINK']), str(r['TURN_TYPE'])) for r in shapefile.Reader(dbf=f'{src}/TURNINFO.dbf', encoding='cp949').iterRecords()]
need = {x for a, b, _ in turns for x in (a, b)}
keep, G, spec, into = {}, [], [], collections.defaultdict(list)
for sr in shapefile.Reader(f'{src}/MOCT_LINK.shp', encoding='cp949').iterShapeRecords():
    r, p = sr.record, sr.shape.points
    if len(p) < 2: continue
    G.append(shapely.LineString(p)); i = str(r['LINK_ID'])
    if i in need: keep[i] = p
    k = (str(r['ROAD_TYPE']) == '002', int(float(r['REST_H'] or 0)), int(float(r['REST_W'] or 0)))
    if any(k): spec.append((k, str(r['F_NODE']), p, float(r['LENGTH'] or 0))); into[str(r['T_NODE'])].append(k)
S = []
def side(p, back_m, off):   # 길 끝에서 back_m 만큼 물러난 자리의 오른쪽
    g = shapely.LineString(p); d = max(0, g.length - min(back_m, g.length / 2)); a = g.interpolate(max(0, d - 2)); b = g.interpolate(d)
    h = math.atan2(b.y - a.y, b.x - a.x); return b.x + math.sin(h) * off, b.y - math.cos(h) * off
def head(p, q): return math.atan2(q[1] - p[1], q[0] - p[0])
ok = {'101': ('L', 45, 150), '103': ('R', -150, -45), '102': ('S', -45, 45)}
for a, b, t in turns:
    if a not in keep or b not in keep: continue
    p, q = keep[a], keep[b]; d = (math.degrees(head(q[0], q[1]) - head(p[-2], p[-1])) + 540) % 360 - 180
    if t in ok and ok[t][1] <= d <= ok[t][2]: S.append((ok[t][0], *side(p, 18, 7), ''))
    if t == '011' and abs(d) >= 150: S.append(('U', *side(p, 18, 7), ''))
for (tun, h, w), f, p, L in spec:
    x, y = p[0]
    if tun and L >= 60 and not any(k[0] for k in into[f]): S.append(('T', x, y, ''))
    if 0 < h <= 400 and not any(0 < k[1] <= h for k in into[f]): S.append(('H', x, y, f'{h / 100:.1f}'))
    if w and not any(0 < k[2] <= w for k in into[f]): S.append(('W', x, y, f'{w / 1000:.1f}'))
tree = shapely.STRtree(G)
for r in csv.DictReader(open(schools, encoding='cp949', errors='replace')):   # 보호구역 표지는 학교에서 가장 가까운 길 위에
    try: la, lo = float(r['위도']), float(r['경도'])
    except ValueError: continue
    if r['어린이보호구역지정여부'].strip() == 'N' or not (33 < la < 39 and 124 < lo < 132): continue
    pt = shapely.Point(*back.transform(lo, la)); hit = tree.query_nearest(pt, max_distance=120)
    if len(hit): g = G[hit[0]]; o = g.interpolate(g.project(pt)); S.append(('C', o.x, o.y, ''))
tiles, seen, n = collections.defaultdict(list), set(), collections.Counter()
for k, x, y, v in S:
    lo, la = fwd.transform(x, y); a, b = round(lo * 1e5), round(la * 1e5); gap = 60 if k in 'CTHW' else 18
    if any((k, a // gap + i, b // gap + j) in seen for i in (-1, 0, 1) for j in (-1, 0, 1)) and k in 'CTHW' or (k, a // gap, b // gap) in seen: continue
    seen.add((k, a // gap, b // gap)); n[k] += 1
    tiles[a // 10000, b // 10000].append(f'{k},{a % 10000},{b % 10000}' + (f',{v}' if v else ''))
os.makedirs(out, exist_ok=True)
for (x, y), l in tiles.items(): open(f'{out}/{x}_{y}.txt', 'w').write('\n'.join(l))
print(dict(n), '칸', len(tiles), sum(len('\n'.join(l)) for l in tiles.values()) // 1024, 'KB')
