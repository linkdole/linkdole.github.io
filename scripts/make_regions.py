"""도시·나라 이름 찾기 자료(src/native/regions.data.js)를 만든다.
  나라·세계 도시: Natural Earth (퍼블릭 도메인)   한국 시·군: southkorea-maps (통계청 2018)
  python3 -I scripts/make_regions.py 나라.geojson 도시.geojson 시군구.geojson 출력.js"""
import json, sys
from collections import defaultdict
from shapely.geometry import shape
from shapely.ops import unary_union

world, cities, korea, out = sys.argv[1:]
SIDO = {'11': '서울', '21': '부산', '22': '대구', '23': '인천', '24': '광주', '25': '대전', '26': '울산', '29': '세종', '39': '제주'}
DO = {'31': '경기', '32': '강원', '33': '충북', '34': '충남', '35': '전북', '36': '전남', '37': '경북', '38': '경남'}

def rings(g, step, small):
    g = g.simplify(step)
    polys = list(g.geoms) if g.geom_type == 'MultiPolygon' else [g]
    big = max(p.area for p in polys)
    return [list(p.exterior.coords) for p in polys if p.area >= small or p.area == big]

def pack(ring, k):
    """좌표를 정수 차이로: 앞 점과의 차이만 36진수로"""
    s, px, py = [], 0, 0
    for x, y in ring[:-1]:
        x, y = round(x * k), round(y * k)
        if s and x == px and y == py: continue
        s.append(num(x - px) + num(y - py)); px, py = x, y
    return ''.join(s)

D = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
def num(n):
    n = n * 2 if n >= 0 else -n * 2 - 1
    s = ''
    while True:
        d, n = n & 31, n >> 5
        s += D[d + 32] if n else D[d]
        if not n: return s

# 한국: 구는 시로 묶는다 (수원시장안구 → 수원)
area = defaultdict(list)
for f in json.load(open(korea))['features']:
    code, name = f['properties']['code'][:2], f['properties']['name']
    if code in SIDO: key = SIDO[code]
    else:
        i = name.find('시')
        key = name[:i] if i > 0 and len(name) > i + 1 else name[:-1]
        if key in ('고성', '광주'): key += '|' + code
    area[key].append(shape(f['geometry']).buffer(0))
kr = []
for key, parts in area.items():
    g = unary_union(parts)
    for r in rings(g, .004, .0004): kr.append([key.split('|')[0], pack(r, 1000)])

countries = []
for f in json.load(open(world))['features']:
    p = f['properties']; name = p.get('NAME_KO') or p['NAME']
    if p['ADM0_A3'] in ('KOR',): continue
    short = {'중화인민공화국': '중국', '중화민국': '대만', '미국': '미국', '조선민주주의인민공화국': '북한'}.get(name, name)
    for r in rings(shape(f['geometry']).buffer(0), .05, .008): countries.append([short, p['ISO_A2_EH'], pack(r, 100)])
towns = []
for f in json.load(open(cities))['features']:
    p = f['properties']; x, y = f['geometry']['coordinates'][:2]
    if p['ADM0_A3'] == 'KOR' or not p.get('NAME_KO'): continue
    if p['POP_MAX'] < 300000 and p['SCALERANK'] > 4: continue
    towns.append([p['NAME_KO'].removesuffix('시').removesuffix('도') if len(p['NAME_KO']) > 2 else p['NAME_KO'], round(x, 2), round(y, 2)])
js = '// scripts/make_regions.py 가 만든 파일. 직접 고치지 않는다.\n'
js += "export const KOREA = '" + ';'.join(f'{a},{b}' for a, b in kr) + "';\n"
js += "export const WORLD = '" + ';'.join(f'{a},{b},{c}' for a, b, c in countries).replace("'", '’') + "';\n"
js += "export const TOWNS = '" + ';'.join(f'{a},{b},{c}' for a, b, c in towns).replace("'", '’') + "';\n"
open(out, 'w').write(js)
print(len(js.encode()), 'bytes', len(kr), len(countries), len(towns))
print([t for t in towns if 138 < t[1] < 141 and 34 < t[2] < 36.5], [a for a, _ in kr][:400:12])
