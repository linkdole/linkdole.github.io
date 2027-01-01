"""위에서 본 차 오리기: python3 scripts/topcars.py <1~12 그림> <13~24 그림>  (제미나이, 연두 바탕, 6x2, 앞이 위)"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
n = 0
for src in sys.argv[1:3]:
    a = np.asarray(Image.open(src).convert('RGB')).astype(float)
    H, W = a.shape[:2]
    ex = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    lab, k = nd.label(ex < 105)
    size = nd.sum(ex < 105, lab, range(1, k + 1)); mid = nd.center_of_mass(ex < 105, lab, range(1, k + 1))
    for row in range(2):
        for col in range(6):
            n += 1
            here = [i for i in range(k) if int(mid[i][0] / H * 2) == row and int(mid[i][1] / W * 6) == col]
            body = lab == 1 + max(here, key=lambda i: size[i])
            body = nd.binary_fill_holes(nd.binary_opening(body, iterations=2))
            y, x = np.where(body); y0, y1, x0, x1 = y.min() - 6, y.max() + 7, x.min() - 6, x.max() + 7
            b, e, c = body[y0:y1, x0:x1], ex[y0:y1, x0:x1], a[y0:y1, x0:x1]
            al = np.clip(1 - (e - 12) / 180, 0, 1) * nd.binary_dilation(b, iterations=3)
            al[nd.binary_erosion(b, iterations=6) & (e < 150)] = 1
            A = np.maximum(al, .05)[..., None]
            d = np.clip((c - (1 - A) * np.array([0, 255, 0])) / A, 0, 255)
            edge = ~nd.binary_erosion(b, iterations=8)
            d[..., 1] = np.where(edge, np.minimum(d[..., 1], np.maximum(d[..., 0], d[..., 2]) + 14), d[..., 1])
            im = Image.fromarray(np.dstack([d, al * 255]).astype('uint8'), 'RGBA')
            im = im.resize((round(im.width * 240 / im.height), 240), Image.LANCZOS)
            im.save(f'public/cars/top/{n}.webp', quality=86, method=6); print(n, im.size, end=' ')
