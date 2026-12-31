"""구간단속 자료 만들기. 경찰청 카메라의 시작점·끝점을 표준노드링크 길을 따라 실제로 이어 보고, 적힌 구간 길이와 맞는 것만 남긴다.
쓰기: python3 scripts/sections.py <노드링크 cache.pkl> <단속카메라.csv> <나갈 sections.json>"""
import sys, csv, re, json, heapq, pickle, collections
import numpy as np, shapely, shapely.ops
from pyproj import CRS, Transformer
nl, cams, out = sys.argv[1:4]
L = pickle.load(open(nl, 'rb'))
crs = CRS.from_wkt(open('/tmp/nl/MOCT_LINK.prj').read())
fwd, back = (Transformer.from_crs(a, b, always_xy=True) for a, b in ((crs, 'EPSG:4326'), ('EPSG:4326', crs)))
G = np.array([l[8] for l in L]); LEN = shapely.length(G); tree = shapely.STRtree(G)
after = collections.defaultdict(list)
for i, l in enumerate(L): after[l[0]].append(i)

def lens(t):
    """적힌 길이(m)와 허용 오차. km 와 m 가 섞여 있고, 0·1 은 '있음' 표시로 적은 곳이 많아 버린다"""
    try: v = float(t)
    except ValueError: return None
    if v in (0, 1): return None
    if v >= 300: return (v, max(150, v * .04))
    return (v * 1000, 1000 if v == int(v) else 120 + 10 ** (3 - len(t.split('.')[1])) / 2 + v * 25) if v <= 40 else None
P = []
for r in csv.DictReader(open(cams, encoding='cp949', errors='replace')):
    k = r['단속구간위치구분'].strip().lstrip('0')
    if k not in ('1', '2'): continue
    try: v, la, lo = int(r['제한속도']), float(r['위도']), float(r['경도'])
    except ValueError: continue
    x, y = back.transform(lo, la); w = r['설치장소']
    said = 1 if '시점' in w or '시작' in w else 2 if '종점' in w else 0
    q = next((q for q in P if q['k'] == k and q['v'] == v and np.hypot(q['x'] - x, q['y'] - y) < 60), None)
    if not q: q = dict(k=k, v=v, x=x, y=y, la=la, lo=lo, w=[], n=r['도로노선명'].strip(), len=[], odd=False); P.append(q)
    q['w'].append(w); q['odd'] |= bool(said and said != int(k))
    d = lens(r['과속단속구간길이'].strip())
    if d and d not in q['len']: q['len'].append(d)
S = [p for p in P if p['k'] == '1' or p['odd']]; E = [p for p in P if p['k'] == '2' or p['odd']]   # 글과 구분이 어긋난 곳은 양쪽 다 해 보고 길이로 가린다
print('시작 자리', len(S), '끝 자리', len(E), '글과 구분이 어긋남', sum(p['odd'] for p in P))
def links(p, R=60):
    pt = shapely.Point(p['x'], p['y']); h = sorted((float(shapely.distance(pt, G[j])), int(j)) for j in tree.query(pt, predicate='dwithin', distance=R))
    return [(j, d, float(shapely.line_locate_point(G[j], pt))) for d, j in h]
ends = collections.defaultdict(list); mids = collections.defaultdict(list)
for i, e in enumerate(E):
    for j, d, at in links(e): ends[j].append((i, at, d))
for i, s in enumerate(S):
    for j, d, at in links(s): mids[j].append(i)

def walk(s, j0, at0, limit=38000):
    """시작 카메라가 놓인 길에서 앞으로만 간다. 다른 이름의 길·연결로는 세 배로 멀게 쳐서 본선을 따라가게 한다"""
    name = L[j0][2]; got = {}; prev = {j0: None}; best = {j0: 0}
    q = [(LEN[j0] - at0, LEN[j0] - at0, j0)]
    for i, at, d in ends[j0]:
        if at - at0 > 500: got[i] = (at - at0, at - at0, j0, at, d)
    done = set()
    while q:
        c, real, j = heapq.heappop(q)
        if j in done or c > limit: continue
        done.add(j)
        a = G[j].coords
        for n in after[L[j][1]]:
            if n in done or (L[n][1] == L[j][0]): continue   # 되돌아가지 않는다
            b = G[n].coords
            u, w = np.subtract(a[-1], a[-2]), np.subtract(b[1], b[0])
            cos = float(np.dot(u, w) / (np.hypot(*u) * np.hypot(*w) + 1e-9))
            if cos < 0: continue                              # 직각보다 크게 꺾지 않는다
            f = (1 if L[n][2] == name and name else 1.6 if L[n][4] in ('101', '102', '103') and L[n][7] == '0' else 3) + (0 if cos > .8 else .5)
            for i, at, d in ends[n]:
                cc = c + at * f + d * 4
                if i not in got or cc < got[i][0]:
                    got[i] = (cc, real + at, n, at, d); prev.setdefault(('e', i), None); prev['e', i] = (j, n)
            nc = c + LEN[n] * f
            if nc < best.get(n, 1e18): best[n] = nc; prev[n] = j; heapq.heappush(q, (nc, real + LEN[n], n))
    return got, prev
import os
HOLD = '/tmp/nl/routes.pkl'
C = pickle.load(open(HOLD, 'rb')) if os.path.exists(HOLD) else []
for si, s in enumerate([] if C else S):
    for j0, d0, at0 in links(s):
        got, prev = walk(s, j0, at0)
        for i, (c, real, n, at, d) in got.items():
            e = E[i]
            if e is s or e['v'] != s['v'] or not 700 < real < 26000: continue
            path = [n]
            if ('e', i) in prev:
                j = prev['e', i][0]
                while j is not None: path.append(j); j = prev[j]
            path = path[::-1]
            same = sum(LEN[j] for j in path if L[j][2] == L[j0][2]) / sum(LEN[j] for j in path)
            blocked = any(x != si and S[x]['v'] == s['v'] and np.hypot(S[x]['x'] - s['x'], S[x]['y'] - s['y']) > 300 for j in path[1:-1] for x in mids[j])
            fit = [abs(real - v) / t for p in (s, e) for v, t in p['len']]
            C.append(dict(s=si, e=i, real=real, cost=c + d0 * 4, off=d0 + d, path=path, a=at0, b=at, same=same, blocked=blocked, fit=min(fit) if fit else None, fits=sum(f <= 1 for f in fit), nf=len(fit)))
pickle.dump(C, open(HOLD, 'wb')); print('후보', len(C))
def arrow(p):
    o = set()
    for w in p['w']:
        for m in re.finditer(r'([^()\[\]→>~\s]+)\s*(?:→|->|~)\s*([^()\[\]→>~\s]+)', w): o.add((m[1].strip('-, '), m[2].strip('-, ')))
    return o
def post(p):
    """고속도로 글의 이정(km). '【' 뒤나 '전방' 앞의 숫자는 이정이 아니다"""
    return {float(m[1]) for w in p['w'] for m in re.finditer(r'(\d{1,3}\.\d)\s*[kK]', w)}
for p in P: p['ar'], p['km'] = arrow(p), post(p)
def turned(c):
    """지나쳐 갔다가 나들목에서 돌아오는 길. 1.5km 넘게 달린 두 자리가 60m 안이면 되돌아온 것이다"""
    if c['real'] < 1.25 * np.hypot(S[c['s']]['x'] - E[c['e']]['x'], S[c['s']]['y'] - E[c['e']]['y']): return False
    line = shapely.LineString([q for j in c['path'] for q in G[j].coords]); t = np.arange(0, line.length, 40)
    xy = shapely.get_coordinates(shapely.line_interpolate_point(line, t)); from scipy.spatial import cKDTree
    return any(abs(t[a] - t[b]) > 1500 for a, b in cKDTree(xy).query_pairs(60))
best = {}
for c in C:
    if turned(c): continue
    s, e = S[c['s']], E[c['e']]; proof = []
    if c['fit'] is not None and c['fit'] <= 1: proof.append('길이')
    d = [abs(abs(a - b) * 1000 - c['real']) for a in s['km'] for b in e['km']]
    if d and min(d) < 250: proof.append('이정')
    if s['ar'] & e['ar']: proof.append('방향')
    bad = any((b, a) in e['ar'] for a, b in s['ar']) and not s['ar'] & e['ar']
    detour = c['cost'] / c['real'] - 1
    if bad and '이정' not in proof: continue
    if '길이' not in proof and '이정' not in proof:
        if c['blocked'] or c['same'] < .9 or detour > .2: continue
        if c['fit'] is not None and c['fit'] > 1 and c['fits'] == 0 and not any(v % 1000 == 0 for q in (s, e) for v, _ in q['len']): continue   # 정확히 적힌 길이와 다르면 짝이 아니다
        if c['fit'] is not None and c['fit'] > 2: continue
    if '이정' not in proof and (detour > .35 and c['fits'] < 2 or (s['odd'] or e['odd']) and '길이' not in proof): continue
    c['proof'] = proof
    c['score'] = (0 if '길이' in proof or '이정' in proof else 3) + (0 if '방향' in proof else .5) + min(c['fit'] or 0, 2) * .7 + detour * .6 + c['off'] / 120 + (.15 if c['blocked'] else 0)
    k = c['s'], c['e']
    if k not in best or c['score'] < best[k]['score']: best[k] = c
us, ue, pick = set(), set(), []
for c in sorted(best.values(), key=lambda c: c['score']):
    s, e = S[c['s']], E[c['e']]
    if id(s) in us or id(e) in us: continue
    us |= {id(s), id(e)}; pick.append(c)
# 차로마다 기둥이 따로 있는 같은 구간은 하나로
keep = []
for c in pick:
    s, e = S[c['s']], E[c['e']]
    if any(S[k['s']]['v'] == s['v'] and np.hypot(S[k['s']]['x'] - s['x'], S[k['s']]['y'] - s['y']) < 500 and np.hypot(E[k['e']]['x'] - e['x'], E[k['e']]['y'] - e['y']) < 500 for k in keep): continue
    keep.append(c)
print('짝', len(pick), '구간', len(keep), collections.Counter('+'.join(c['proof']) or '길만' for c in keep))
err = [min(abs(c['real'] - v) for q in (S[c['s']], E[c['e']]) for v, _ in q['len'] if v % 1000) / c['real'] for c in keep if '길이' in c['proof'] and any(v % 1000 for q in (S[c['s']], E[c['e']]) for v, _ in q['len'])]
print('소수까지 적힌 길이와의 차이: 가운데 %.2f%%, 열에 아홉 %.2f%% 안 (%d곳)' % (np.median(err) * 100, np.percentile(err, 90) * 100, len(err)))

# 한 줄 = 제한속도,길이(m),도로 이름,지나는 길 이름들(|),점들(십만분의 1도 차이값). 짝을 못 찾은 자리는 '-시작' '-끝' 줄로 남겨 '구간 시작/끝' 이라고만 알린다
D = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
def num(n):
    n = 2 * n if n >= 0 else -2 * n - 1; o = ''
    while n >= 32: o += D[32 + (n & 31)]; n >>= 5
    return o + D[n]
rows = []
for c in keep:
    pts = []
    for i, j in enumerate(c['path']):
        g = G[j]; a = c['a'] if i == 0 else 0; b = c['b'] if i == len(c['path']) - 1 else LEN[j]
        pts += list(shapely.ops.substring(g, a, b).coords)
    line = shapely.LineString(pts); assert abs(line.length - c['real']) < 60, (line.length, c['real'])
    xs, ys = fwd.transform(*np.array(line.simplify(2).coords).T); px = py = 0; code = ''
    for x, y in zip(xs, ys):
        x, y = round(x * 1e5), round(y * 1e5); code += num(x - px) + num(y - py); px, py = x, y
    name = re.sub(r'^\d+번\s*', '', S[c['s']]['n']).replace(',', ' ')
    rows.append(f"{S[c['s']]['v']},{round(line.length)},{name},{'|'.join(sorted({L[j][2].replace(',', ' ') for j in c['path'] if L[j][2]}))},{code}")
near = lambda q, r: any(np.hypot(q['x'] - o['x'], q['y'] - o['y']) < r for c in keep for o in (S[c['s']], E[c['e']]) if o['k'] == q['k'] and o['v'] == q['v'])
left = [q for q in P if not near(q, 500)]
rows += [f"-{q['k']},{q['v']},{round(q['lo'] * 1e5)},{round(q['la'] * 1e5)}" for q in left]
open(out, 'w').write('\n'.join(rows)); print('줄', len(rows), '짝 없는 자리', len(left), '크기', len('\n'.join(rows)) // 1024, 'KB')
pickle.dump((S, E, C, pick, keep, P), open('/tmp/nl/cand.pkl', 'wb'))
