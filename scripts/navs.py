"""아래쪽 입체 단추 셋(장소·지도·이력)을 오린다. 쓰기: python3 scripts/navs.py <그림> public/btn"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(float)
# 단추 몸은 색이 짙고 그림자는 흐리다
body = nd.binary_fill_holes(a.min(2) < 150); lab, n = nd.label(body); size = nd.sum(body, lab, range(1, n + 1))
boxes = sorted((s[1].start, s) for i, s in enumerate(nd.find_objects(lab)) if size[i] > 1e5)
for (_, (ys, xs)), name in zip(boxes, ('nav-place', 'nav-map', 'nav-log')):
    print(name, xs, ys); m = lab[ys, xs] == lab[(ys.start + ys.stop) // 2, xs.start + 12]; m = nd.binary_erosion(np.pad(m, 4), iterations=3)
    al = nd.gaussian_filter(m.astype(float), 1.2); p = a[ys.start - 4:ys.stop + 4, xs.start - 4:xs.stop + 4]
    Image.fromarray(np.dstack([p, al * 255]).astype('uint8')).resize((270, 270), Image.LANCZOS).save(f'{sys.argv[2]}/{name}.webp', quality=90)
