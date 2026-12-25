"""귤이 그림에 손글씨 느낌 말을 얹어 앱에서 쓸 webp 로 만든다.  python3 scripts/gyul_text.py 그림폴더 글꼴.ttf public/gyul"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SRC, FONT, OUT = sys.argv[1:]
SAY = dict(hi='안녕!', love='사랑해', miss='보고 싶어', where='어디야?', coming='가는 중!', wait='기다려 줘', hungry='배고파', eat='밥 먹자', ok='알겠어!', thx='고마워', sorry='미안해', fight='힘내!',
           congrats='축하해!', lol='ㅋㅋㅋㅋ', sad='흑흑', angry='흥!', sleep='잘 자', morning='굿모닝', careful='조심히 와', call='전화해', shock='헉!', athome='집이야', best='최고!', money='용돈 줘')
INKS = dict(love='#D7263D', miss='#D7263D', angry='#C42A12', sad='#2C6FB3', sleep='#2C5FB3', careful='#2F7A2A', ok='#0E5A60', where='#0E5A60', wait='#0E5A60')
W = 300
os.makedirs(OUT, exist_ok=True)
for name, say in SAY.items():
    im = Image.open(f'{SRC}/{name}.png').convert('RGBA')
    k = W / im.width
    # 그림은 위쪽, 글자는 발밑에 겹치게
    pic = im.resize((W, W), Image.LANCZOS)
    c = Image.new('RGBA', (W, W)); box = pic.getbbox(); s = min((W - 6) / (box[2] - box[0]), (W - 44) / (box[3] - box[1]))
    cut = pic.crop(box); cut = cut.resize((round(cut.width * s), round(cut.height * s)), Image.LANCZOS)
    c.alpha_composite(cut, ((W - cut.width) // 2, W - 44 - cut.height + 0))
    big = 4; size = 58 if len(say) <= 4 else 52
    layer = Image.new('RGBA', (W * big, W * big)); d = ImageDraw.Draw(layer); x = 0; f = ImageFont.truetype(FONT, size * big)
    total = d.textlength(say, font=f); x = (W * big - total) / 2; y0 = (W - 36) * big
    for i, ch in enumerate(say):  # 한 글자씩 살짝 들쭉날쭉하게
        d.text((x, y0 + (-4 if i % 2 else 3) * big), ch, font=f, anchor='lm', fill=INKS.get(name, '#3A2113'), stroke_width=7 * big, stroke_fill='white'); x += d.textlength(ch, font=f)
    x = (W * big - total) / 2
    for i, ch in enumerate(say):
        d.text((x, y0 + (-4 if i % 2 else 3) * big), ch, font=f, anchor='lm', fill=INKS.get(name, '#3A2113')); x += d.textlength(ch, font=f)
    c.alpha_composite(layer.resize((W, W), Image.LANCZOS))
    c.save(f'{OUT}/{name}.webp', quality=84, method=6)
print(sum(os.path.getsize(f'{OUT}/{n}.webp') for n in SAY))
