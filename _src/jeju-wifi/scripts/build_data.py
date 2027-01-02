#!/usr/bin/env python3
"""와이파이 공공자료 → src/data/jejuWifi.json

사용법: npm run data -- 표준데이터.csv AP_INFO.xlsx
  표준데이터.csv  공공데이터포털 '전국무료와이파이표준데이터' (좌표가 들어 있음)
  AP_INFO.xlsx    제주공공와이파이 wifi.jeju.go.kr/api 'DB 다운로드' (지금 관리 중인 목록, 좌표 없음)
두 자료를 이름·정류장 번호·주소로 맞춰, 지금 관리 중인 곳만 좌표와 함께 남깁니다.
extra-coords.json은 주소로 좌표를 찾을 때 쓰는 보조 자료입니다(공중화장실 공공데이터).
외국어 이름은 place-names.json에 [영어, 일본어, 중국어 간체, 번체] 순서로 추가하면 됩니다.
"""
import csv
import json
import math
import re
import sys
import warnings
from datetime import date as today
from pathlib import Path

from romanize import english

HERE = Path(__file__).parent
OUT = HERE.parent / 'src/data/jejuWifi.json'
NETWORK = 'Jeju Free Wifi'  # 공식 이용안내에 나온 와이파이 이름
NAMES = json.loads((HERE / 'place-names.json').read_text('utf-8'))

# 여행객에게 안내하면 안 되거나 쓸모없는 곳(보호·복지·의료·치안 시설 등)
BLOCK = re.compile(
    '쉼터(?!&|마을)|상담|영아원|보육|어린이집|경로당|노인|시니어|요양|장애|자활|아동센터|공부방|홈스쿨|보호시설|사랑원|예수의집|'
    '재활|산후|치매|장례|묘지|추모|봉안|양지공원|매립|하수|폐기물|소방|119(?!호)|경찰|경비안전|법원|교도소|복지(?!타운)|다문화가족|보훈|'
    '푸드마켓|보건|의료|협회|생활관|학습지원|유스호스텔|민원실|구내식당|고용센터|회의실|사무실|교회|질환')
WELFARE_OK = re.compile('공원|체육|경기장|탐방안내소|골프|궁도|동산|야구|테니스')
TOUR = re.compile(
    '코스|해변|해수욕장|해안|오름|폭포|시장|오일장|미술관|박물관|기념관|전시관|섭지|일출봉|벽화|거리$|숲길|곶자왈|치유의|휴양림|관음사|'
    '포구|천문|예술의전당|자전거|탑동|쇠소깍|한라산|유채꽃길|명품회')
# 자료의 좌표가 실제 위치와 다른 것을 확인한 줄
WRONG = {'대정오일시장', '전기차충전소_성판악휴게소', '버스정류소_중문고등학교_(어두모루 방면)', '위미청소년문화의집'}
# (공식 목록의 이름, 표준데이터의 이름)
SAME = [('주상절리대', '주상절리'), ('세계자동차박물관', '세계자동차제주박물관'), ('성산포항', '성산포 여객터미널'), ('우도등대', '우도등대 입구'),
        ('제주국제여객터미널(입국장)', '제주항국제여객터미널'), ('지하상가 1-1', '지하상가'),
        ('지하상가 1-2', '지하상가'), ('지하상가 1-3', '지하상가'), ('지하상가 2-1', '지하상가'), ('지하상가 2-2', '지하상가'),
        ('지하상가 2-3', '지하상가'), ('지하상가 3-1', '지하상가'), ('지하상가 3-2', '지하상가'), ('지하상가 3-3', '지하상가'),
        ('중문향토오일시장', '중문오일시장'), ('고성민속오일시장', '고성오일시장'), ('항몽유적지', '항파두리 항몽유적지'),
        ('어멍아방잔치마을', '신풍리 농어촌체험 휴양마을'), ('4.3평화 기념관 (상설전시실)', '제주4?3평화공원'),
        ('토평마을회관/서귀포교육지원청', '토평마을회관')]
KIND = {'버스정류소': '교통시설', '관광지': '관광', '해변': '관광', '숲길': '관광', '올레코스': '관광', '테마거리': '관광',
        '전통시장': '관광', '공원': '편의시설', '공공기관': '관공서', '체육시설': '지역문화시설', '문화시설': '지역문화시설'}
# 공식 목록에는 있지만 좌표가 없는 곳. 같은 시설의 공중화장실 공공데이터 좌표로 채웁니다.
PLACE_AT = {'제주시민속오일시장': (33.497247, 126.474888), '한림민속오일시장': (33.419889, 126.274786),
            '세화민속오일시장': (33.525775, 126.856727), '질십리공원': (33.246656, 126.553447),
            '천지동 아랑조을거리': (33.247803, 126.560345), '하도어촌계 체험마을': (33.519892, 126.901215)}
FALLBACK = (33.4995596, 126.5311784)  # 주소를 못 찾은 곳에 대신 들어간 제주시청 좌표
FALLBACK_SGP = (33.296812, 126.542526)  # 서귀포시 자료에서 같은 식으로 들어간 좌표

ALIAS = [(re.compile(a), b) for a, b in [
    (r'^함덕 서우봉 해변$', '함덕해수욕장'), (r'^협재 해변.*', '협재해수욕장'), (r'^금능으뜸원 해변.*', '금능해수욕장'),
    (r'^이호테우해변.*', '이호테우해수욕장'), (r'^(우도 )?검멀레해수욕장$', '우도 검멀레해변'), (r'^곽지과물해변$', '곽지해수욕장'),
    (r'^그리스 신화박물관$', '그리스신화박물관'), (r'^제주 허브 동산$', '제주허브동산'), (r'^돌문화공원$', '제주돌문화공원'),
    (r'^감귤청소년쉼터\(감귤박물관\)$', '서귀포감귤박물관'), (r'^화순 금모래해변$', '화순금모래해변'), (r'^서문시장$', '제주서문시장'),
    (r'^헌마공신 김만일기념관.*', '헌마공신 김만일기념관'), (r'^소암기념관$', '소암현중화기념관'), (r'^서귀포시청.*', '서귀포시청'),
    (r'^주상절리$', '주상절리대'), (r'^1-1호 어린이공원$', '1-1호어린이공원'), (r'^동흥', '동홍'), (r'^한라산국립공원_', ''),
    (r'^(\d+(-\d)?(-[AB])?)코스.*', r'제주올레 \1코스'), (r'^(서귀포|서귀포시 )서부도서관$', '서귀포서부도서관'),
    (r'^(.+) 전기차충전소$', r'\1'), (r'^제주시민속오일시장$', '제주민속오일장'), (r'^질십리공원$', '칠십리공원'), (r'^(.+해수욕장) 샤워탈의장$', r'\1'),
    (r'^제주에너지홍보관.*', '제주에너지홍보관'), (r'^자연휴양림_', ''), (r'^함덕민속오일시장$', '함덕오일시장')]]


def dist(a, b):
    return math.hypot((a[0] - b[0]) * 111_000, (a[1] - b[1]) * 92_700)


def read(path):
    data = Path(path).read_bytes()
    try:
        text = data.decode('utf-8-sig')
    except UnicodeDecodeError:
        text = data.decode('cp949')
    rows = csv.DictReader(text.splitlines())
    col = {re.sub(r'[\s_()]', '', k).upper(): k for k in rows.fieldnames or [] if k}

    def find(*names):
        key = next((col[n] for n in names if n in col), None)
        if key is None:
            sys.exit(f'필요한 칸이 없습니다: {names[0]}\n파일의 칸 이름: {", ".join(col.values())}')
        return key

    name, sido, kind = find('설치장소명'), find('설치시도명'), find('설치시설구분명', '설치시설구분')
    ssid, date = find('와이파이SSID'), find('데이터기준일자')
    lat, lng = find('WGS84위도', '위도'), find('WGS84경도', '경도')
    for r in rows:
        if '제주' not in (r[sido] or ''):
            continue
        try:
            p = (float(r[lat]), float(r[lng]))
        except ValueError:
            continue
        if 33 < p[0] < 34.05 and 126.05 < p[1] < 127.05:
            yield (r[name] or '').strip(), (r[kind] or '').strip(), (r[ssid] or '').strip(), p, (r[date] or '').strip()


def tidy(raw):
    """관리용 글자(정류장 번호, 옥내·옥외, 방면)를 떼고 (충전소 여부, 이름)을 돌려줍니다."""
    n = raw.replace('볍환', '법환')
    n = re.sub(r'\[\d+\]|\((4\d{8})\)|\(옥[내외]\d\)|#\d(-\d)?|_#\d', '', n)
    charger = n.startswith('전기차충전소_')
    return charger, re.sub(r'^(버스정류소|정류장|전기차충전소)[_-]', '', n).strip(' ,_')


def bus_name(n):
    n = re.sub(r'\s*_?\s*\([^()]*(\([^()]*\))?[^()]*방면\)?\s*$', '', n)
    n = re.sub(r'[\[(](남|북|동|서|중|구|신)[\])]$', '', n)
    n = re.sub(r'\([^()]*방[향면]\)', '', n)
    n = re.sub(r'^\(구\)|/[^/]*방면$|\s*\([^()]*$|\s*버스정류소$', '', n)
    return re.sub(r'\s+', ' ', n).strip(' _-,')


def classify(raw, kind, charger, n):
    if re.search('국제공항$|여객|선착장|항 터미널$|^성산포항$|^운진항$', n) and '방면' not in raw and not charger:
        return 'port'
    if charger:
        return 'public'
    if kind == '교통시설' or raw.startswith(('버스정류소', '정류장_')):
        return 'bus'
    if re.search('GS25|롯데리아|카페촌', n):
        return 'cafe'
    if kind == '관광' or TOUR.search(n) or re.search('어리목|윗세오름|백록담|진달래밭|성판악|지하상가|해변공연장|중앙상가|명품관', n):
        return 'tour'
    return 'public'


def key(s):
    """띄어쓰기·괄호·정류장 번호 같은 표기 차이를 없앤 비교용 이름"""
    s = re.sub(r'\[?\(?40[56]\d{6}\)?\]?|\(옥[내외]\d\)|#\d(-\d)?', '', s)
    s = re.sub(r'^(버스정류소|정류장|버스정류장|전기차충전소)[_-]:?', '', s)
    return re.sub(r'[\s_\-,.·․?()\[\]/:]', '', s)


def stop_code(s):
    found = re.search(r'40[56]\d{6}', s)
    return found[0] if found else ''


def toward(raw):
    """'버스정류소_하귀리 방면_[405000025]'처럼 정류장 이름 없이 방향만 적힌 줄의 방향"""
    found = re.match(r'버스정류소_([^_()]+?)\s*방면_\[', raw)
    return key(found[1]) if found else ''


def way(raw):
    found = re.search(r'\(([^()]+(?:\([^()]*\))?[^()]*?)\s*방면\)', raw)
    return key(found[1]) if found else '?'


def official_stop(raw):
    """'버스정류소_노형초등학교(서)_정존마을 방면_[…]' → '버스정류소_노형초등학교'"""
    raw = re.sub(r'(버스정류소_[^_]+)_\(?[^_]*방면\)?(_[\[(].*)?$', r'\1', raw)
    raw = re.sub(r'\s*\([동서남북]\)|\s*\([가-힣]+로 방향\)|\[[동서남북]\]', '', raw)
    return raw


def stop_key(raw):
    # 뒤에 한 번 더 붙은 이름 제거: '…방면)_[405000278]_화북남문[북]'
    raw = re.sub(r'([\[(]40[56]\d{6}[\])])_.*$', r'\1', raw)
    raw = official_stop(raw)
    hub = re.search(r'([가-힣\d]+환승정류장)', raw.split('(')[0])
    if hub:  # 환승정류장은 괄호 안 표기가 자료마다 달라 앞 이름만 봅니다.
        return key(hub[1])
    n = re.sub(r'_?[\[(]40[56]\d{6}[\])]|\s*방면$', '', raw).strip(' _')
    return key(bus_name(tidy(n)[1].replace('_(', ' (')))


DIGIT = str.maketrans('123456', '일이삼사오육')


def address_keys(s):
    """'이도2동 1991-1', '관덕로 25' → 비교용 주소"""
    out = []
    for dong, mountain, lot in re.findall(r'([가-힣]+\d?[동리])\s*(산)?\s*(\d+(?:-\d+)?)', s):
        if dong in ('세화리', '신흥리'):  # 두 읍면에 같은 이름의 리가 있음
            dong = (re.findall(r'[가-힣]+[읍면]', s) or ['?'])[0] + dong
        out.append(dong.translate(DIGIT) if dong.endswith('동') else dong)
        out[-1] += (mountain or '') + lot
    out += [road + no for road, no in re.findall(r'([가-힣\d]+(?:로|길))\s*(\d+(?:-\d+)?)', s)]
    return out


def official(path):
    """제주공공와이파이 DB(엑셀): (분류, 장소, 주소)"""
    import openpyxl
    warnings.filterwarnings('ignore')
    rows = openpyxl.load_workbook(path, read_only=False).active.iter_rows(values_only=True)
    head = [str(c or '').strip() for c in next(rows)]
    at = [head.index(h) for h in ('카테고리', '설치장소', '주소')]
    for row in rows:
        item = tuple(str(row[i] or '').strip() for i in at)
        if item[1]:
            yield item


def main(path, db_path):
    now = list(official(db_path))
    names = {key(n) for _, n, _ in now}
    codes = {stop_code(n) for _, n, _ in now} - {''}
    stops = {stop_key(n) for c, n, _ in now if c == '버스정류소' and not toward(n)}
    ways = {toward(n) for _, n, _ in now} - {''}
    # 표기만 다른 이름(예: 국제평화센터 = 제주국제평화센터)
    names |= {key(b) for a, b in SAME if key(a) in names or key(a) in stops}

    coords = {}
    for a, lat, lng in json.loads((HERE / 'extra-coords.json').read_text('utf-8')):
        for k in address_keys(a):
            coords.setdefault(k, (lat, lng))

    places, total, blocked, wrong, gone, city = [], 0, 0, 0, [], 0
    known = set()
    rows = [(*r, False) for r in read(path)]
    for raw, kind, ssid, p, date, _ in rows:
        known.add(key(raw))
        known.add(stop_key(raw))
    missing, nameless = {}, 0
    for cat, n, a in now:
        k = key(n)
        if toward(n):  # 정류장 이름을 알 수 없어 더하지 않습니다.
            nameless += 1
            continue
        if k in known or (cat == '버스정류소' and stop_key(n) in known) or any(key(x) in (k, stop_key(n)) for x, _ in SAME):
            continue
        p = PLACE_AT.get(n) or next((coords[x] for x in address_keys(a) if x in coords), None)
        n = official_stop(n) if cat == '버스정류소' else n
        missing.setdefault(n, (KIND.get(cat, '기타'), p or (missing.get(n) or (0, None))[1]))
    added = [(n, kind, NETWORK, p, '', True) for n, (kind, p) in missing.items() if p]
    for raw, kind, ssid, p, date, new in rows + added:
        total += 1
        if not raw or raw in WRONG or (dist(p, FALLBACK) < 5 and '제주시청' not in raw) or dist(p, FALLBACK_SGP) < 5:
            wrong += 1
            continue
        charger, n = tidy(raw)
        cat = classify(raw, kind, charger, n)
        if new or key(raw) in names or (stop_code(raw) and stop_code(raw) in codes) or (cat == 'bus' and (stop_key(raw) in stops or stop_key(raw) in names or way(raw) in ways)):
            ssid = NETWORK
        elif re.search(r'\(옥[내외]', raw) or kind in ('관공서', '서민·복지시설', '지역문화시설') and not ssid:
            ssid, city = '', city + 1  # 서귀포시가 따로 관리하는 곳: 이름을 확인할 수 없어 '추정'으로 둡니다.
        else:
            gone.append(raw)
            continue
        special = '감귤박물관' in n or '도서관' in n or cat in ('bus', 'port')
        if not special and (BLOCK.search(n) or (kind == '서민·복지시설' and not WELFARE_OK.search(n) and cat == 'public')):
            blocked += 1
            continue
        if cat == 'bus':
            n = bus_name(n)
        else:
            n = re.sub(r'\s*[_-]?\s*\(옥.*?\)|\s*[_-]\s*\d+\s*$', '', n).strip(' _')
        for pattern, to in ALIAS:
            n = pattern.sub(to, n).strip()
        if not n:
            wrong += 1
            continue
        places.append((('충전소 ' if charger else '') + n, cat, ssid, p))
    if not places:
        sys.exit('제주 지역 데이터가 없어 기존 목록을 그대로 두었습니다.')

    # 같은 이름이 가까이 모여 있으면 한 곳으로 묶습니다.
    groups = []
    for n, cat, ssid, p in sorted(places):
        limit = 120 if cat == 'bus' else 300
        for g in groups:
            if g['n'] == n and g['cat'] == cat and dist(g['ps'][0], p) < limit:
                g['ps'].append(p)
                g['ssids'].add(ssid)
                break
        else:
            groups.append({'n': n, 'cat': cat, 'ps': [p], 'ssids': {ssid}})

    spots = []
    for i, g in enumerate(groups, 1):
        c = [sum(x) / len(g['ps']) for x in zip(*g['ps'])]
        lat, lng = min(g['ps'], key=lambda p: dist(p, c))
        spots.append({'id': f'w{i}', 'category': g['cat'], 'name': translate(g['n']),
                      'ssids': sorted(s for s in g['ssids'] if s), 'lat': round(lat, 6), 'lng': round(lng, 6)})
    head = {'source': '제주공공와이파이 · 전국무료와이파이표준데이터', 'updatedAt': today.today().isoformat()}
    body = ',\n'.join('    ' + json.dumps(s, ensure_ascii=False, separators=(',', ':')) for s in spots)
    OUT.write_text(json.dumps(head, ensure_ascii=False, indent=2)[:-2] + f',\n  "spots": [\n{body}\n  ]\n}}\n', 'utf-8')
    print(f'{len(spots)}곳 저장 (새로 더한 곳 {len(added)}, 지금 목록에 없어 뺀 줄 {len(gone)}, 안내 부적합 {blocked}줄, 오류 {wrong}줄)')
    lost = [n for n, (_, p) in missing.items() if not p]
    print(f'방향만 적혀 정류장 이름을 모르는 줄 {nameless}')
    print(f'좌표를 못 찾아 넣지 못한 곳 {len(lost)}: {", ".join(lost)}')
    if '-v' in sys.argv:
        print('\n뺀 곳:', ' | '.join(dict.fromkeys(gone)))
        print('\n더한 곳:', ' | '.join(f'{a[0]} {a[3]}' for a in added))


def translate(n):
    def pick(base):
        en, ja, cn, tw = NAMES.get(base, ['', '', '', ''])
        return {'en': en or english(base), 'ja': ja, 'zh-CN': cn, 'zh-TW': tw}

    olle = re.fullmatch(r'제주올레 (.+)코스', n)
    if olle:
        k = olle[1]
        t = {'en': f'Jeju Olle Trail Route {k}', 'ja': f'済州オルレ {k}コース', 'zh-CN': f'济州偶来小路 {k}号路线', 'zh-TW': f'濟州偶來小路 {k}號路線'}
    elif n.startswith('충전소 '):
        base = pick(n[4:])
        n = f'전기차충전소 ({n[4:]})'
        t = {'en': f"EV Charging: {base['en']}", 'ja': f"EV充電所（{base['ja'] or base['en']}）",
             'zh-CN': f"电动车充电站（{base['zh-CN'] or base['en']}）", 'zh-TW': f"電動車充電站（{base['zh-TW'] or base['en']}）"}
    else:
        t = pick(n)
    return {'ko': n, **{k: v for k, v in t.items() if v}}


if __name__ == '__main__':
    files = [a for a in sys.argv[1:] if a != '-v']
    if len(files) != 2:
        sys.exit('사용법: npm run data -- 표준데이터.csv AP_INFO.xlsx')
    main(*files)
