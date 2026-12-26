"""흰 바탕(또는 투명) 풍선 글씨를 투명 배경 webp 로.  python3 balloon.py 이름=그림.png ..."""
import os, sys
import cv2, numpy as np
from PIL import Image
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/stickers')
for arg in sys.argv[1:]:
    name, src = arg.split('='); im = Image.open(src); im = im.convert('RGBA')
    im.thumbnail((1000, 1000), Image.LANCZOS); p = np.array(im).astype(np.float32); print(name, 'alpha', p[..., 3].min(), end=' ')
    if p[..., 3].min() > 250:
        rgb = p[..., :3]; white = (rgb.min(2) > 243).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(white, connectivity=4); bg = np.zeros_like(white)
        for j in range(1, n):   # 바깥 바탕과 글자 속 구멍. 구멍은 거의 새하얗고, 반짝이는 빛은 작거나 가장자리가 흐리다
            m = lab == j
            touches = st[j, 0] == 0 or st[j, 1] == 0
            if touches or (st[j, 4] > 260 and np.median(rgb[m].min(1)) >= 252): bg[m] = 1
        near = cv2.dilate(bg, np.ones((5, 5), np.uint8)).astype(bool)
        a = np.where(bg == 1, 0, 1).astype(np.float32); a = np.where(near, np.clip((255 - rgb.min(2)) / 70, 0, 1) * (1 - bg), a)   # 가장자리에 섞인 흰색을 걷어 낸다
        aa = np.maximum(a, .02)[..., None]; rgb = np.where(near[..., None], np.clip((rgb - 255 * (1 - aa)) / aa, 0, 255), rgb); p = np.dstack([rgb, a * 255])
    im = Image.fromarray(p.round().astype(np.uint8)); im = im.crop(im.split()[3].point(lambda v: 255 * (v > 200)).getbbox())  # 글씨 둘레에 맞춰 자른다
    im.thumbnail((312, 312), Image.LANCZOS)
    c = Image.new('RGBA', (320, 320)); c.alpha_composite(im, ((320 - im.width) // 2, (320 - im.height) // 2)); c.save(f'{out}/{name}.webp', quality=88, method=6)
