#!/usr/bin/env python3
"""공공데이터포털 '전국무료와이파이표준데이터' CSV → src/data/jejuWifi.json

사용법: npm run data -- 받은파일.csv
외국어 이름은 place-names.json에 [영어, 일본어, 중국어 간체, 번체] 순서로 추가하면 됩니다.
"""
import csv
import json
import math
import re
import sys
from pathlib import Path

from romanize import english

HERE = Path(__file__).parent
OUT = HERE.parent / 'src/data/jejuWifi.json'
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
WRONG = {'대정오일시장', '전기차충전소_성판악휴게소'}
FALLBACK = (33.4995596, 126.5311784)  # 주소를 못 찾은 곳에 대신 들어간 제주시청 좌표

ALIAS = [(re.compile(a), b) for a, b in [
    (r'^함덕 서우봉 해변$', '함덕해수욕장'), (r'^협재 해변.*', '협재해수욕장'), (r'^금능으뜸원 해변.*', '금능해수욕장'),
    (r'^이호테우해변.*', '이호테우해수욕장'), (r'^(우도 )?검멀레해수욕장$', '우도 검멀레해변'), (r'^곽지과물해변$', '곽지해수욕장'),
    (r'^그리스 신화박물관$', '그리스신화박물관'), (r'^제주 허브 동산$', '제주허브동산'), (r'^돌문화공원$', '제주돌문화공원'),
    (r'^감귤청소년쉼터\(감귤박물관\)$', '서귀포감귤박물관'), (r'^화순 금모래해변$', '화순금모래해변'), (r'^서문시장$', '제주서문시장'),
    (r'^헌마공신 김만일기념관.*', '헌마공신 김만일기념관'), (r'^소암기념관$', '소암현중화기념관'), (r'^서귀포시청.*', '서귀포시청'),
    (r'^주상절리$', '주상절리대'), (r'^1-1호 어린이공원$', '1-1호어린이공원'), (r'^동흥', '동홍'), (r'^한라산국립공원_', ''),
    (r'^(\d+(-\d)?(-[AB])?)코스.*', r'제주올레 \1코스'), (r'^(서귀포|서귀포시 )서부도서관$', '서귀포서부도서관'),
    (r'^(.+) 전기차충전소$', r'\1')]]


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


def main(path):
    places, dates, total, blocked, wrong = [], set(), 0, 0, 0
    for raw, kind, ssid, p, date in read(path):
        total += 1
        dates.add(date)
        if not raw or raw in WRONG or (dist(p, FALLBACK) < 5 and '제주시청' not in raw):
            wrong += 1
            continue
        charger, n = tidy(raw)
        cat = classify(raw, kind, charger, n)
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
    head = {'source': '전국무료와이파이표준데이터', 'updatedAt': max(dates)}
    body = ',\n'.join('    ' + json.dumps(s, ensure_ascii=False, separators=(',', ':')) for s in spots)
    OUT.write_text(json.dumps(head, ensure_ascii=False, indent=2)[:-2] + f',\n  "spots": [\n{body}\n  ]\n}}\n', 'utf-8')
    print(f'제주 {total}줄 → {len(spots)}곳 (안내 부적합 {blocked}줄, 좌표·이름 오류 {wrong}줄 제외)')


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
    if len(sys.argv) != 2:
        sys.exit('사용법: npm run data -- 받은파일.csv')
    main(sys.argv[1])
