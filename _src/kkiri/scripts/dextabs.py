"""도감 위쪽 세 단추 그림(대표님 그림)에서 몬스터·지도·메달만 오린다. 쓰기: python3 scripts/dextabs.py <그림> public/btn"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); k = a.shape[1] / 2576
for name, x0, x1, y0, y1, t in [('mon', 205, 392, 1022, 1222, 34), ('here', 1080, 1272, 1030, 1216, 13), ('badge', 1876, 2040, 1028, 1216, 20)]:
    p = a[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)]; h, w = p.shape[:2]
    l, r = np.median(p[:, :5], 1), np.median(p[:, -5:], 1); m = np.linspace(0, 1, w)[None, :, None]; bg = l[:, None] * (1 - m) + r[:, None] * m  # 위아래로 바뀌는 바탕
    d = np.sqrt(((p - bg) ** 2).sum(2)); s = nd.binary_fill_holes(nd.binary_closing(d > t, iterations=3)); lab, n = nd.label(s); z = nd.sum(s, lab, range(1, n + 1)); s = np.isin(lab, [i + 1 for i in range(n) if z[i] > max(z) * .05])
    s = nd.binary_opening(s, iterations=2); core = nd.binary_erosion(s, iterations=3); near = nd.distance_transform_edt(~core, return_distances=False, return_indices=True)
    al = nd.gaussian_filter(nd.binary_erosion(s).astype(float), 1); o = Image.fromarray(np.dstack([np.where(core[..., None], p, p[near[0], near[1]]), al * 255]).astype('uint8')); o = o.crop(Image.fromarray((al > .3).astype('uint8') * 255).getbbox()); o.thumbnail((108, 108), Image.LANCZOS); o.save(f'{sys.argv[2]}/tab-{name}.webp', quality=92)
