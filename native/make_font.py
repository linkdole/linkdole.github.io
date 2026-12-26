"""앱 문구에 쓰인 글자만 담은 글꼴을 만든다. 문구를 고친 뒤 다시 실행한다.
   사용: python3 native/make_font.py <PretendardJPVariable.woff2>   (npm 패키지 pretendard-jp 안에 있음)"""
import pathlib, sys
from fontTools import subset
from fontTools.ttLib import TTFont

root = pathlib.Path(__file__).resolve().parent.parent
text = {chr(c) for c in range(0x20, 0x7F)} | set('·→…・‘’“”「」、。？！（）％＋−×°\u2060')
for p in (root / 'src').rglob('*.js*'):
    text |= set(p.read_text(encoding='utf-8'))
opt = subset.Options(flavor='woff2', layout_features=['*'], name_IDs=[0, 13, 14], notdef_outline=True)
font = TTFont(sys.argv[1])
s = subset.Subsetter(opt)
s.populate(text=''.join(c for c in text if c.isprintable() or c == '\u2060'))
s.subset(font)
for r in list(font['name'].names):
    if r.nameID in (1, 3, 4, 6, 16, 25): font['name'].removeNames(nameID=r.nameID)
for i, v in ((1, 'Ansim Sans'), (3, 'AnsimSans-1.0'), (4, 'Ansim Sans'), (6, 'AnsimSans')): font['name'].setName(v, i, 3, 1, 0x409)
subset.save_font(font, str(root / 'native/fonts/ansim-sans.woff2'), opt)
missing = {c for c in text if c.isprintable() and ord(c) not in font.getBestCmap()}
print('글자', len(text), '없는 글자', missing)
