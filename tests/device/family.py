"""가상 폰 시험용 가족. 실제 저장소에 시험 그룹을 만들고, 앱이 닫힌 폰의 위치가 올라오는지 본 뒤 모두 지운다.
make → 설정 파일 생성 / show → 지금 저장된 것 / wait 조건 초 → 될 때까지 기다림 / clean → 삭제"""
import json, random, sys, time, urllib.error, urllib.request

KEY = 'AIzaSyDcsZxQZ-1A1GDTO63yS0VLyNBasnLEyKI'
PID = 'gyeot-ecb4e'
DOCS = f'projects/{PID}/databases/(default)/documents'
API = f'https://firestore.googleapis.com/v1/{DOCS}'
FILE = sys.argv[1]
HOME = (33.4996, 126.5312)


def call(url, body=None, token=None, method=None):
    req = urllib.request.Request(url, None if body is None else json.dumps(body).encode(), method=method)
    req.add_header('Content-Type', 'application/json')
    if token:
        req.add_header('Authorization', f'Bearer {token}')
    try:
        for left in range(8, -1, -1):   # 시험용 맥은 인터넷이 잠깐씩 끊긴다
            try:
                return json.load(urllib.request.urlopen(req, timeout=20))
            except urllib.error.HTTPError:
                raise
            except OSError as e:
                if not left: raise
                print('연결이 끊겨 다시 시도:', e, flush=True); time.sleep(8)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return {}
        raise SystemExit(f'{e.code} {url.split("?")[0]} {e.read().decode()[:300]}')


def val(v):
    if isinstance(v, bool): return {'booleanValue': v}
    if isinstance(v, int): return {'integerValue': str(v)}
    if isinstance(v, float): return {'doubleValue': v}
    if v is None: return {'nullValue': None}
    return {'stringValue': v}


def un(v):
    k, x = next(iter(v.items()))
    if k == 'integerValue': return int(x)
    if k == 'mapValue': return {a: un(b) for a, b in x.get('fields', {}).items()}
    if k == 'arrayValue': return [un(a) for a in x.get('values', [])]
    return x


def put(path, d):
    return {'update': {'name': f'{DOCS}/{path}', 'fields': {k: val(v) for k, v in d.items()}}}


def make():
    u = call(f'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={KEY}', {'returnSecureToken': True})
    uid, token, now = u['localId'], u['idToken'], int(time.time() * 1000)
    gid = f'devicetest{now}'
    code = ''.join(random.choice('ABCDEFGHJKLMNPQRSTUVWXYZ23456789') for _ in range(6))
    me = {'nickname': '시험폰', 'color': '#0E5A60', 'emoji': '🧑', 'sharing': True, 'joinedAt': now}
    call(f'{API}:commit', {'writes': [
        put(f'groups/{gid}', {'name': '폰시험', 'ownerUid': uid, 'inviteCode': code, 'createdAt': now}),
        put(f'inviteCodes/{code}', {'groupId': gid, 'groupName': '폰시험'}),
        put(f'groups/{gid}/members/{uid}', {**me, 'inviteCode': code}),
    ]}, token)
    # '아들 집'은 저장소에만 있다: 앱을 닫아 둔 동안 다른 가족이 새로 넣은 장소를 폰이 스스로 받아 오는지 본다
    call(f'{API}:commit', {'writes': [put(f'groups/{gid}/places/{i}', {'name': n, 'kind': 'home', 'lat': la, 'lng': HOME[1], 'radius': 100, 'notify': True, 'createdAt': now}) for i, n, la in (('home', '집', HOME[0]), ('son', '아들 집', 33.5176))]}, token)
    place = {'id': 'home', 'name': '집', 'lat': HOME[0], 'lng': HOME[1], 'radius': 100, 'notify': True}
    json.dump({'uid': uid, 'gid': gid, 'code': code, 'token': token, 'app': {
        'apiKey': KEY, 'projectId': PID, 'uid': uid, 'refreshToken': u['refreshToken'],
        'rooms': [{'gid': gid, 'nickname': '시험폰', 'places': [place]}]}}, open(FILE, 'w'), ensure_ascii=False)


def load():
    c = json.load(open(FILE))
    g = f"{API}/groups/{c['gid']}"
    loc = call(f"{g}/locations/{c['uid']}", token=c['token']).get('fields')
    rows = lambda n: [{k: un(v) for k, v in d['fields'].items()} for d in call(f'{g}/{n}?pageSize=100', token=c['token']).get('documents', []) if 'fields' in d]
    return c, {k: un(v) for k, v in loc.items()} if loc else None, rows('events'), rows('tracks'), rows('visited')


def show(c, loc, events, tracks, visited):
    print(json.dumps({'위치': loc, '알림': [e['type'] for e in sorted(events, key=lambda e: e['at'])], '경로 점': sum(len(t['points']) for t in tracks), '칸': sum(len(v['cells']) for v in visited)}, ensure_ascii=False), flush=True)


def far(loc):
    return ((loc['lat'] - HOME[0]) * 111195) ** 2 + ((loc['lng'] - HOME[1]) * 92700) ** 2


TESTS = {
    'home': lambda loc, ev: loc and (loc.get('place') or {}).get('id') == 'home',
    'rest': lambda loc, ev: loc and loc.get('rest') is True,
    'left': lambda loc, ev: 'leave' in ev and far(loc) > 1000 ** 2,
    'son': lambda loc, ev: 'arrive:son' in ev,
    'back': lambda loc, ev: 'arrive' in ev and (loc.get('place') or {}).get('id') == 'home',
}

cmd = sys.argv[2]
if cmd == 'make':
    make()
elif cmd == 'config':
    print(json.dumps(json.load(open(FILE))['app'], ensure_ascii=False, separators=(',', ':')))
elif cmd == 'show':
    show(*load())
elif cmd == 'wait':
    start, limit = time.time(), int(sys.argv[4])
    while True:
        got = load()
        if TESTS[sys.argv[3]](got[1], [x for e in got[2] for x in (e['type'], f"{e['type']}:{e.get('placeId')}")]):
            print(f'통과 {sys.argv[3]} ({int(time.time() - start)}초)', flush=True)
            show(*got)
            break
        if time.time() - start > limit:
            print(f'실패 {sys.argv[3]} ({limit}초 동안 안 됨)', flush=True)
            show(*got)
            sys.exit(1)
        time.sleep(5)
elif cmd == 'talk':
    c = json.load(open(FILE))
    u = call(f'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={KEY}', {'returnSecureToken': True})
    now, g = int(time.time() * 1000), f"groups/{c['gid']}"
    call(f'{API}:commit', {'writes': [put(f"{g}/members/{u['localId']}", {'nickname': '큰딸', 'color': '#B23A5E', 'emoji': '👧', 'sharing': False, 'joinedAt': now, 'inviteCode': c['code']})]}, u['idToken'])
    for i, (kind, text) in enumerate((('msg', '저녁 뭐 먹어'), ('sos', None))):
        call(f'{API}:commit', {'writes': [put(f"{g}/events/{u['localId']}_{kind}_{now + i}", {'type': kind, 'uid': u['localId'], 'nickname': '큰딸', 'at': now + i, **({'text': text} if text else {})})]}, u['idToken'])
    c['other'] = {'uid': u['localId'], 'token': u['idToken']}
    json.dump(c, open(FILE, 'w'), ensure_ascii=False)
elif cmd == 'clean':
    c = json.load(open(FILE))
    for n in ('locations', 'events', 'tracks', 'visited', 'places'):
        for d in call(f"{API}/groups/{c['gid']}/{n}?pageSize=300", token=c['token']).get('documents', []):
            call(f"https://firestore.googleapis.com/v1/{d['name']}", token=c['token'], method='DELETE')
    call(f'{API}:commit', {'writes': [{'delete': f"{DOCS}/{p}"} for p in (f"inviteCodes/{c['code']}", f"groups/{c['gid']}", f"groups/{c['gid']}/members/{c['uid']}", *([f"groups/{c['gid']}/members/{c['other']['uid']}"] if 'other' in c else []))]}, c['token'])
    call(f'https://identitytoolkit.googleapis.com/v1/accounts:delete?key={KEY}', {'idToken': c['token']})
    if 'other' in c:
        call(f'https://identitytoolkit.googleapis.com/v1/accounts:delete?key={KEY}', {'idToken': c['other']['token']})
    print('시험 그룹과 시험 계정을 지웠음')
