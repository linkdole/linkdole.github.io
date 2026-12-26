"""전국 명소 목록을 만든다: 오픈스트리트맵(이름·위치) + 위키데이터(얼마나 알려졌는지). 결과는 landmarks.json"""
import json, time, urllib.parse, urllib.request, collections
UA = {'User-Agent': 'kkiri-family-map/1.0 (https://linkdole.github.io/kkiri)'}
def get(url, data=None, h={}):
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, data, {**UA, **h}), timeout=400))
        except Exception as e: print('다시', i, e, flush=True); time.sleep(25)
    raise SystemExit('실패 ' + url[:60])
Q = '''[out:json][timeout:380];area["ISO3166-1"="KR"][admin_level=2]->.k;(
nwr(area.k)[name][tourism~"^(attraction|museum|theme_park|zoo|aquarium|viewpoint|gallery)$"];
nwr(area.k)[name][natural=beach];nwr(area.k)[name][waterway=waterfall];nwr(area.k)[name][natural=cave_entrance];
nwr(area.k)[name][leisure~"^(water_park|nature_reserve|stadium)$"];nwr(area.k)[name][leisure=park][wikidata];
nwr(area.k)[name][historic~"^(castle|fort|palace|monument|temple)$"];nwr(area.k)[name][amenity=place_of_worship][wikidata];
nwr(area.k)[name][amenity=university];nwr(area.k)[name][amenity=hospital][wikidata];
nwr(area.k)[name][aeroway=aerodrome];nwr(area.k)[name][amenity=ferry_terminal];nwr(area.k)[name][amenity=bus_station];
nwr(area.k)[name][railway=station][station!=subway][usage!=tourism];
nwr(area.k)[name][amenity=marketplace];nwr(area.k)[name][man_made=lighthouse][wikidata];nwr(area.k)[name][bridge][man_made=bridge][wikidata];
);out center tags;'''
for host in ('https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'):
    try: d = get(host, urllib.parse.urlencode({'data': Q}).encode()); break
    except SystemExit as e: print(e)
rows = []
def kind(t):
    if t.get('aeroway'): return 'air'
    if t.get('amenity') == 'ferry_terminal': return 'ship'
    if t.get('amenity') == 'bus_station': return 'bus'
    if t.get('railway'): return 'rail'
    if t.get('amenity') == 'university': return 'school'
    if t.get('amenity') == 'hospital': return 'hospital'
    if t.get('amenity') == 'marketplace': return 'shop'
    if t.get('waterway') == 'waterfall': return 'fall'
    if t.get('natural') == 'beach': return 'beach'
    if t.get('tourism') in ('museum', 'gallery'): return 'museum'
    if t.get('tourism') in ('theme_park', 'zoo', 'aquarium') or t.get('leisure') == 'water_park': return 'fun'
    if t.get('leisure') == 'stadium': return 'sport'
    if t.get('leisure') in ('park', 'nature_reserve'): return 'park'
    if t.get('historic') or t.get('amenity') == 'place_of_worship': return 'old'
    return 'sight'
for e in d['elements']:
    t = e['tags']; c = e.get('center') or e
    n = t.get('name:ko') or t['name']
    if len(n) > 18 or 'lat' not in c: continue
    rows.append([n, round(c['lon'], 5), round(c['lat'], 5), kind(t), t.get('wikidata', '').split(';')[0], e['type']])
print('모두', len(rows), collections.Counter(r[3] for r in rows))
ids = sorted({r[4] for r in rows if r[4].startswith('Q')}); fame = {}
for i in range(0, len(ids), 300):
    q = 'SELECT ?i ?n WHERE { VALUES ?i {' + ' '.join('wd:' + x for x in ids[i:i + 300]) + '} ?i wikibase:sitelinks ?n }'
    for b in get('https://query.wikidata.org/sparql', urllib.parse.urlencode({'query': q}).encode(), {'Accept': 'application/sparql-results+json'})['results']['bindings']:
        fame[b['i']['value'].rsplit('/', 1)[1]] = int(b['n']['value'])
    time.sleep(1)
best = {}
for n, x, y, k, w, ty in rows:
    f = fame.get(w, 0); key = (n, round(x, 1), round(y, 1))
    if key not in best or f > best[key][4]: best[key] = [n, x, y, k, f]
out = sorted(best.values(), key=lambda r: -r[4])
json.dump(out, open('landmarks.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out)); print([r[0] + str(r[4]) for r in out[:60]])
print('제주', [(r[0], r[3], r[4]) for r in out if 126.1 < r[1] < 127 and 33.1 < r[2] < 33.6][:80])
