"""전국 팔도와 일본 땅을 칸으로 나눠 src/services/regionMap.js 로 만든다. 한국 0.01도(약 1km), 일본 0.05도.
쓰기: python3 scripts/region_map.py <skorea-provinces-2018-geo.json> <world-atlas countries-10m.json>"""
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
OF = {'서울': 'c', '부산': 'b', '대구': 'm', '인천': 'j', '광주': 'g', '대전': 'k', '울산': 'h', '세종': 'l', '경기': 'd', '강원': 'e', '충청': 'f', '전라': 'g', '전북': 'g', '경상': 'h', '제주': 'a'}
def paint(polys, x0, y0, step, w, h):
    im = Image.new('L', (w, h)); dr = ImageDraw.Draw(im)
    for v, rings in polys:
        for k, ring in enumerate(rings):
            pts = [((x - x0) / step - .5, (y - y0) / step - .5) for x, y in ring]
            if len(pts) > 2: dr.polygon(pts, fill=v if not k else 0, outline=v)
    return np.asarray(im).copy()
def spread(g, n):  # 바닷가와 항구까지: 바다 쪽으로 n 칸 넓힌다
    d, (i, j) = nd.distance_transform_edt(g == 0, return_indices=True); return np.where(d <= n, g[i, j], 0)
def rows(g):
    out = []
    for r in g:
        s, x = '', 0
        while x < len(r):
            e = x
            while e < len(r) and r[e] == r[x]: e += 1
            s += (chr(96 + r[x]) if r[x] else '.') + np.base_repr(e - x, 36).lower().upper(); x = e
        out.append(s if r.any() else '')
    return '|'.join(out)
kr = json.load(open(sys.argv[1])); polys = []
for f in kr['features']:
    v = ord(OF[f['properties']['name'][:2]]) - 96; g = f['geometry']
    polys += [(v, p) for p in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'])]
polys.sort(key=lambda p: -sum(len(r) for r in p[1]) if p[0] < 10 and p[0] not in (2, 3) else 1)  # 도가 먼저, 그 안의 큰 도시가 나중
K = paint(polys, 124.5, 33, .01, 750, 570); K[:, 600:][K[:, 600:] > 0] = 14  # 울릉도·독도
# 경계 자료에 빠진 섬: 추자도
for la, ln, v in [(33.96, 126.30, 1), (33.95, 126.33, 1), (37.24, 131.865, 14)]: K[int((la - 33) / .01), int((ln - 124.5) / .01)] = v
K = spread(K, 5)
t = json.load(open(sys.argv[2])); sc, tr = t['transform']['scale'], t['transform']['translate']
def arc(i):
    x = y = 0; o = []
    for dx, dy in t['arcs'][i if i >= 0 else ~i]: x += dx; y += dy; o.append((x * sc[0] + tr[0], y * sc[1] + tr[1]))
    return o if i >= 0 else o[::-1]
J = next(g for g in t['objects']['countries']['geometries'] if g['properties']['name'] == 'Japan')
JP = spread(paint([(9, [sum((arc(i) for i in r), []) for r in p]) for p in J['arcs']], 122.5, 24, .05, 480, 440), 2)
open('src/services/regionMap.js', 'w').write(f"/** scripts/region_map.py 가 만든 것. 고치지 말 것. 한 줄이 남쪽부터 한 칸씩이고, '글자+36진수 칸 수'가 이어진다 */\nexport const KR = {{ lng: 124.5, lat: 33, step: 0.01, rows: '{rows(K)}' }};\nexport const JP = {{ lng: 122.5, lat: 24, step: 0.05, rows: '{rows(JP)}' }};\n")
