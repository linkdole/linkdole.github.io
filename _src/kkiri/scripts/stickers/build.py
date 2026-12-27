"""앱에서 쓰는 목록 src/stickers.data.js 와 냥이 ·댕댕이 그림을 만든다.  python3 build.py [n=냥이폴더] [d=댕댕이폴더]  (폴더는 cut_sheet.py 로 만든다. 없으면 목록만)"""
import json, os, sys
from PIL import Image
CAT = dict(hi='안녕!', love='사랑해', eat='밥 먹자!', where='어디야?', going='가는 중!', bus='버스 탔어!', arrived='도착했어!', home='집이야!', call='전화 줘!', jam='차 막혀 ㅠ', start='출발!', battery='배터리 1%!',
           lol='ㅋㅋㅋㅋ', best='최고!', miss='보고 싶어', wow='대박!', sos='급해! SOS', ok='알겠어! OK', when='언제 와?', what='뭐해?', school='학교 도착!', academy='학원 가는 중', sleepy='졸려...', congrats='축하해!')
GROUPS = {'이동·위치': 'where going bus arrived home jam start school academy when sos battery', '일상·가족': 'hi love eat home call miss when what sleepy congrats', '감정·반응': 'lol best wow ok love miss sleepy congrats sos what'}
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); out = f'{root}/public/stickers'; os.makedirs(out, exist_ok=True)
for arg in sys.argv[1:]:
    p, folder = arg.split('=')
    for n in CAT: Image.open(f'{folder}/{n}.png').convert('RGBA').resize((320, 320), Image.LANCZOS).save(f'{out}/{p}{n}.webp', quality=86, method=6)
tok = lambda i, say: f'[{say}|{i}]'
sets = [dict(id=i, name=name, groups=[[g, [tok(p + n, CAT[n]) for n in ids.split()]] for g, ids in GROUPS.items()], list=[tok(p + n, s) for n, s in CAT.items()]) for i, name, p in (('cat', '냥이', 'n'), ('dog', '댕댕이', 'd'))]
sets.append(dict(id='balloon', name='풍선 글씨', list=[tok('t' + n, s) for n, s in dict(where='어디야?', what='뭐해??', soon='곧 도착', bus='버스 탔어', when='언제 와?', sos='SOS').items()]))  # 그림은 balloon.py
data = json.load(open(f'{root}/scripts/stickers/list.json'))
for style, sid, name in (('3d', 'snap', '찍어찍어'), ('2d', 'toon', '그림')):
    g = [[s['name'], [tok(i['id'], i['say'][:14]) for i in s['items']]] for s in data if s['style'] == style]
    sets.append(dict(id=sid, name=name, groups=g, list=[t for _, l in g for t in l]))
open(f'{root}/src/stickers.data.js', 'w').write('// scripts/stickers/build.py 가 만든 파일. 직접 고치지 않는다.\nexport const PICTURE_SETS = ' + json.dumps(sets, ensure_ascii=False) + ';\n')
