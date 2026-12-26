"""landmarks.json(받은 목록)을 앱용으로 다듬는다.  python3 scripts/map/trim.py 받은.json public/landmarks.json"""
import json, re, sys, collections
DROP = re.compile(r'러브랜드|건강과 ?성박물관|성인용품|비행장|활주로|헬기|헬리|사거리|입구$|^나루터|나루터$|상세보기|공군|육군|해군|관측소|안내소$|안내판|^서울$|보건소|표지석|비석|^주차')
FAME = {'노무현대통령묘역': 5, '한국성비오10세회 김제공소': 0, '한국성비오10세회 성모무염시태성당': 0, '단원고4.16기억교실': 5, '명성황후기념관': 3, '혼천의': 0}
out, seen = [], set()
for n, x, y, k, f in json.load(open(sys.argv[1])):
    n = re.sub(r'\s*[\(\[（].*?[\)\]）]\s*', '', n).strip(); f = FAME.get(n, f)
    n = n.replace('제주 4 3 평화공원', '제주 4·3 평화공원')
    if DROP.search(n) or not re.search('[가-힣]', n) or len(n) < 2 or len(n) > 15: continue
    if k == 'air' and '공항' not in n: continue
    key = (n, round(x, 2), round(y, 2))
    if key in seen: continue
    seen.add(key)
    z = 6 if f >= 30 else 7 if f >= 15 else 8 if f >= 7 else 9 if f >= 3 else 10 if f >= 1 else 11 if k in ('sight', 'fall', 'beach', 'park', 'fun', 'rail', 'air') else 12
    if k in ('school', 'hospital', 'sport', 'shop', 'ship', 'bus'): z = min(z + 2, 12)   # 여행지·공항·역이 먼저 보이게
    out.append([n, round(x, 4), round(y, 4), k, z])
out.sort(key=lambda r: r[4])
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), collections.Counter(r[4] for r in out))
