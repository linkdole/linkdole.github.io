"""대표님이 준 미세먼지·초미세먼지 그림에서 흰 바탕을 지우고 둘로 나눈다. 쓰기: python3 scripts/dust.py <그림> public/weather"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
im = Image.open(sys.argv[1]).convert('RGBA'); w = Image.new('RGBA', im.size, 'white'); w.alpha_composite(im)
a = np.asarray(w)[..., :3].astype(float); print(im.getpixel((5, 5)))
for name, (x0, y0, x1, y1) in {'dust': (120, 480, 1075, 1385), 'fine': (1130, 600, 1880, 1385)}.items():
    p = a[y0:y1, x0:x1]; far = 255 - p.min(2)
    lab, n = nd.label(far > 55); size = nd.sum(far > 55, lab, range(1, n + 1)); body = nd.binary_fill_holes(nd.binary_closing(lab == 1 + int(np.argmax(size)), iterations=4))
    soft = np.clip((far - 6) / 70, 0, 1); al = np.maximum(soft, nd.gaussian_filter(body.astype(float), 1.2))
    rgb = np.where(body[..., None], p, np.clip((p - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .05), 0, 255))
    o = Image.fromarray(np.dstack([rgb, al * 255]).astype('uint8')); s = max(o.size); q = Image.new('RGBA', (s, s)); q.paste(o, ((s - o.width) // 2, (s - o.height) // 2))
    q.resize((240, 240), Image.LANCZOS).save(f'{sys.argv[2]}/{name}.webp', quality=88)
