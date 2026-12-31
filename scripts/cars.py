"""대표님 그림(자동차 12대, 4×3)을 오려 public/cars/1~12.webp 와 창문 자리(src/services/carSpots.json)를 만든다. python3 scripts/cars.py 그림.png"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src = Image.open(sys.argv[1]).convert('RGBA')
a = np.asarray(src)[..., 3].copy()
W, H = src.size
K = 0.6  # 그림 크기. 화면에서는 그 1/3
out = []
for n in range(12):
    r, c = divmod(n, 4)
    box = [int(c * W / 4), int((0.10 + r * 0.283) * H), int((c + 1) * W / 4), int((0.10 + (r + 1) * 0.283) * H)]
    lab, k = nd.label(a[box[1]:box[3], box[0]:box[2]] > 24)
    big = 1 + int(np.argmax(nd.sum(np.ones_like(lab), lab, range(1, k + 1))))
    ys, xs = np.where(lab == big)
    x0, x1, y0, y1 = box[0] + xs.min(), box[0] + xs.max() + 1, box[1] + ys.min(), box[1] + ys.max() + 1
    car = src.crop((x0, y0, x1, y1))
    m = np.asarray(car)[..., 3]
    holes, k = nd.label(m < 60)
    edge = set(holes[0]) | set(holes[-1]) | set(holes[:, 0]) | set(holes[:, -1])
    win = [s for i, s in enumerate(nd.find_objects(holes), 1) if i not in edge and (holes[s] == i).sum() > 900 and s[0].stop < m.shape[0] * 0.55]
    h, w = m.shape
    mid = [((s[1].start + s[1].stop) / 2, (s[0].start + s[0].stop) / 2) for s in win]
    front = max(mid)
    # 그림자: 흰 바탕에서 떼어 낸 옅은 회색이라 어두운 지도에서 하얗게 뜬다. 검은 그림자로 바꾼다
    p = np.asarray(car).astype(float)
    lum, sat = p[..., :3].mean(2), p[..., :3].max(2) - p[..., :3].min(2)
    low = np.zeros((h, w), bool)
    low[int(h * 0.88):] = True
    sh = low & (sat < 28) & ((lum > 95) | (m < 225))
    p[..., 3] = np.where(sh, p[..., 3] * (255 - lum) / 255 * 0.7, p[..., 3])
    p[sh, :3] = 18
    car = Image.fromarray(p.round().astype('uint8'), 'RGBA')
    size = (round(w * K), round(h * K))
    car.resize(size, Image.LANCZOS).save(f'public/cars/{n + 1}.webp', quality=88, method=6)
    out.append({'w': round(w * K / 3), 'h': round(h * K / 3), 'x': round(front[0] / w, 3), 'y': round(front[1] / h, 3)})
    print(n + 1, size, len(win), out[-1])
json.dump(out, open('src/services/carSpots.json', 'w'))
