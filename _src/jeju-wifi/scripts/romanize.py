"""한국어 장소 이름 → 영어 표기: 아는 낱말은 뜻으로, 나머지는 로마자로 적습니다."""
import re

I = 'g kk n d tt r m b pp s ss  j jj ch k t p h'.split(' ')
V = 'a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i'.split()
F = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't']
LINK = {1: 'g', 2: 'kk', 4: 'n', 7: 'd', 8: 'r', 9: 'lg', 10: 'lm', 11: 'lb', 16: 'm', 17: 'b', 18: 'ps', 19: 's', 20: 'ss', 21: 'ng', 22: 'j', 23: 'ch', 24: 'k', 25: 't', 26: 'p', 27: ''}


def roman(word):
    out = ''
    chars = [(ord(c) - 0xAC00) if '가' <= c <= '힣' else c for c in word]
    carry = None
    for i, c in enumerate(chars):
        if isinstance(c, str):
            out += c
            carry = None
            continue
        ini, vow, fin = c // 588, c % 588 // 28, c % 28
        nxt = chars[i + 1] if i + 1 < len(chars) and not isinstance(chars[i + 1], str) else None
        out += (I[ini] if carry is None else carry) + V[vow]
        carry = None
        if not fin:
            continue
        end = F[fin]
        if nxt is not None:
            n = nxt // 588
            if n == 11:  # 받침이 다음 모음으로 넘어감
                end, carry = LINK.get(fin, F[fin]), ''
            elif n in (2, 6) and end in ('k', 't', 'p'):
                end = {'k': 'ng', 't': 'n', 'p': 'm'}[end]
            elif n == 2 and end == 'l':
                carry = 'l'
            elif n == 5:
                if end in ('n', 'l'):
                    end, carry = 'l', 'l'
                else:
                    end, carry = {'k': 'ng', 't': 'n', 'p': 'm'}.get(end, end), 'n'
        out += end
    return out[:1].upper() + out[1:]


SUFFIX = [(k, v) for k, v in (line.split('|') for line in '''
환승정류장|Transfer Stop
공영주차장|Public Parking
지하주차장|Underground Parking
주차장|Parking
해수욕장입구|Beach Entrance
해수욕장|Beach
해안도로|Coastal Road
해변|Beach
해안|Coast
자연휴양림|Recreational Forest
근린공원|Neighborhood Park
어린이공원|Children’s Park
체육공원|Sports Park
생태공원|Eco Park
테마파크|Theme Park
공원|Park
여자중고등학교|Girls’ Middle & High School
여자고등학교|Girls’ High School
여자중학교|Girls’ Middle School
중고등학교|Middle & High School
산업과학고등학교|Science & Technology High School
고등학교|High School
중학교|Middle School
초등학교|Elementary School
대학교병원|University Hospital
대학교|University
대학|College
주민자치센터|Community Center
주민센터|Community Center
행정복지센터|Community Center
커뮤니티센터|Community Center
청소년문화의집|Youth Center
청소년수련관|Youth Center
청소년수련원|Youth Center
문화의집|Culture House
국민체육센터|Sports Center
생활체육관|Gym
문화체육센터|Culture & Sports Center
문화체육복합센터|Culture & Sports Center
다목적회관|Community Hall
마을회관|Village Hall
리사무소앞|-ri Office
리사무소|-ri Office
읍사무소|-eup Office
면사무소|-myeon Office
작은도서관|Small Library
도서관|Library
박물관|Museum
미술관|Art Museum
기념관|Memorial Hall
전시관|Exhibition Hall
캠핑장|Campground
야영장|Campground
경기장|Stadium
체육관|Gym
운동장|Stadium
야구장|Baseball Field
골프장|Golf Course
궁도장|Archery Range
게이트볼장|Gateball Court
공연장|Stage
전망대|Observatory
휴게소|Rest Area
오일시장|Five-Day Market
오일장|Five-Day Market
시장|Market
농어촌체험마을|Farm Village
벽화마을|Mural Village
주공아파트|Jugong Apartments
아파트|Apartments
연립주택|Apartments
우체국|Post Office
새마을금고|Saemaeul Bank
은행|Bank
신협|Credit Union
농협|Nonghyup
하나로마트|Hanaro Mart
병원|Hospital
의원|Clinic
보건진료소|Health Clinic
보건지소|Health Clinic
보건소|Health Center
약국|Pharmacy
교회|Church
성당|Catholic Church
천주교회|Catholic Church
호텔|Hotel
주유소|Gas Station
사거리|Intersection
오거리|Intersection
로터리|Rotary
교차로|Intersection
버스회차지|Bus Turnaround
공영버스차고지|Bus Depot
포구입구|Harbor Entrance
포구|Harbor
오름|Oreum
숲길|Forest Path
폭포|Falls
계곡|Valley
거리|Street
마을입구|Village Entrance
마을|Village
입구|Entrance
종점|Terminus
광장|Plaza
회관|Hall
센터|Center
'''.strip().splitlines())]

WORD = dict(line.split('|') for line in '''
제주|Jeju
제주도|Jeju-do
서귀포|Seogwipo
서귀포시|Seogwipo-si
한라산|Hallasan
주민자치센터|Community Center
마을|Village
입구|Entrance
뒤|(rear)
앞|(front)
인근|(nearby)
후문|Back Gate
맞은편|(opposite)
다목적|Multipurpose
어린이|Children’s
청소년|Youth
문화|Culture
야외공연장|Outdoor Stage
주공|Jugong
단지|Complex
중앙|Jungang
농업기술원|Agricultural Research & Extension Services
농업기술센터|Agricultural Technology Center
평생학습관|Lifelong Learning Center
평생학습센터|Lifelong Learning Center
외국문화학습관|Foreign Culture Center
학생문화원|Student Culture Center
운전면허시험장|Driver’s License Test Center
문예회관|Arts Center
시민회관|Citizens’ Hall
도립미술관|Provincial Art Museum
롯데마트|Lotte Mart
렛츠런파크|Let’s Run Park
'''.strip().splitlines())
ADMIN = {'리': 'ri', '동': 'dong', '읍': 'eup', '면': 'myeon', '로': 'ro'}
SHORT = {'운동', '자동', '이동', '방면', '도로'}


def word(w):
    if not re.search('[가-힣]', w):
        return w
    if w in WORD:
        return WORD[w]
    for k, v in SUFFIX:
        if w.endswith(k):
            head = w[: -len(k)]
            if v.startswith('-'):
                return roman(head) + v
            return f'{word(head)} {v}'.strip() if head else v
    m = re.fullmatch(r'(제?)(\d[\d-]*)([가-힣]+)', w)
    if m:
        unit = {'호': '', '차': '', '단지': ' Complex', '동': '-dong', '리': '-ri', '구': '-gu', '청사': ' Building'}.get(m[3])
        return f'No. {m[2]}' if unit == '' else m[2] + (unit if unit is not None else ' ' + word(m[3]))
    m = re.fullmatch(r'([가-힣]{2,})(\d*)([리동읍면로])', w)
    if m and w[-2:] not in SHORT:
        return f'{roman(m[1])} {m[2]}-{ADMIN[m[3]]}' if m[2] else f'{roman(m[1])}-{ADMIN[m[3]]}'
    m = re.match(r'(\d[\d-]*호)(.+)', w)
    if m:
        return f'{word(m[1])} {word(m[2])}'
    for k in ('서귀포시', '서귀포', '제주도', '제주'):
        if w.startswith(k) and len(w) > len(k) + 1:
            return f'{WORD[k]} {word(w[len(k):])}'
    return roman(w)


def english(name):
    name = re.sub(r'\([^)]*\)?', ' ', name)
    parts = re.split(r'([/,·._\s]+)', name)
    out = ''.join(word(p) if re.search('[가-힣A-Za-z0-9]', p) else (' / ' if '/' in p else ' ') for p in parts)
    return re.sub(r'\s+', ' ', out).strip()
