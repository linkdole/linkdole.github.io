"""public/icon.png 한 장으로 아이폰·안드로이드 앱 아이콘과 시작 화면을 모두 만든다.  python3 scripts/app_icons.py"""
from glob import glob
from PIL import Image

import os
BIG = 'scripts/icon-1024.png'  # 있으면 더 선명한 이 파일을 쓴다. 새 아이콘은 두 파일을 함께 바꾸거나 이 파일을 지우면 된다
src = Image.open(BIG if os.path.exists(BIG) else 'public/icon.png').convert('RGB')
edge = src.getpixel((4, 4))
paper = (244, 241, 234)
src.resize((1024, 1024), Image.LANCZOS).save('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')


def rounded(size):
    from PIL import ImageDraw
    mask = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), size * 4 * 0.22, fill=255)
    return src.resize((size, size), Image.LANCZOS), mask.resize((size, size), Image.LANCZOS)


def splash(path):
    w, h = Image.open(path).size
    out = Image.new('RGB', (w, h), paper)
    size = int(min(w, h) * (0.14 if w == h else 0.3))
    icon, mask = rounded(size)
    out.paste(icon, ((w - size) // 2, (h - size) // 2), mask)
    out.save(path)


for p in glob('ios/App/App/Assets.xcassets/Splash.imageset/*.png') + glob('android/app/src/main/res/drawable*/splash.png'):
    splash(p)

R = 'android/app/src/main/res/'
for name, k in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    icon, mask = rounded(int(48 * k))
    out = Image.new('RGBA', icon.size, (0, 0, 0, 0))
    out.paste(icon, (0, 0), mask)
    for f in ('ic_launcher', 'ic_launcher_round'):
        out.save(f'{R}mipmap-{name}/{f}.png')
    full, inner = int(108 * k), int(108 * k * 0.86)
    fg = Image.new('RGB', (full, full), edge)
    fg.paste(src.resize((inner, inner), Image.LANCZOS), ((full - inner) // 2,) * 2)
    fg.save(f'{R}mipmap-{name}/ic_launcher_foreground.png')
with open(f'{R}values/ic_launcher_background.xml', 'w') as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#%02X%02X%02X</color>\n</resources>\n' % edge)
