"""대표님이 준 지역 몬스터 열 마리(가로 5, 세로 2, 진한 자홍 배경)를 오려 한 줄 그림으로 만든다.
쓰기: python3 scripts/region.py <그림> <나갈 파일.webp>"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); H, W = a.shape[:2]; S = 240
bg = np.median(np.concatenate([a[:20].reshape(-1, 3), a[-20:].reshape(-1, 3)]), 0)
d = np.sqrt(((a - bg) ** 2).sum(2))
# 반투명한 것(연기, 바람, 빛)은 배경을 덜어 낸 만큼만 남긴다
thin = np.maximum(((a - bg) / (255 - bg)).max(2), ((bg - a) / np.maximum(bg, 1) * (bg > 40)).max(2)).clip(0, 1)
lab, k = nd.label(nd.binary_dilation(d > 34, iterations=5)); mid = nd.center_of_mass(np.ones_like(lab), lab, range(1, k + 1)); size = nd.sum(d > 34, lab, range(1, k + 1))
out = Image.new('RGBA', (S * 10, S))
for n in range(10):
    r, c = divmod(n, 5)
    own = np.isin(lab, [i + 1 for i in range(k) if size[i] > 25 and int(mid[i][0] * 2 / H) == r and int(mid[i][1] * 5 / W) == c])
    solid = own & (d > 62); solid = nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(solid, iterations=2)), iterations=2)
    l2, k2 = nd.label(solid); s2 = nd.sum(solid, l2, range(1, k2 + 1)); solid = (l2 == 1 + int(np.argmax(s2))) & (d > 30) & ~((a[..., 0] < 190) & (a[..., 0] - a[..., 1] > 70) & (a[..., 2] > a[..., 1] + 4) & (d < 110)); solid = nd.binary_opening(solid, iterations=1)
    pink = nd.gaussian_filter(((a[..., 0] - a[..., 1]) > 60) * ((a[..., 2] - a[..., 1]) > 18) * 1.0, 2) > .6  # 배경이 비치는 곳
    core = nd.binary_erosion(solid & ~(pink & nd.binary_dilation(~solid, iterations=14)), iterations=2)
    al = np.maximum(nd.gaussian_filter(core.astype(float), .8), np.where(own, np.clip((thin - .06) / .8, 0, 1) * np.clip((d - 16) / 30, 0, 1), 0))
    far = own & ~nd.binary_dilation(core, iterations=4) & (d > 38); faint = nd.binary_dilation(nd.binary_opening(far, iterations=2), iterations=3) & ~nd.binary_dilation(core, iterations=2)
    al = np.where(core | nd.binary_dilation(core, iterations=2) | faint, al, 0)
    rim = own & (d > 30) & ~core & nd.binary_dilation(core, iterations=3)
    near = nd.distance_transform_edt(~nd.binary_erosion(core, iterations=1), return_distances=False, return_indices=True)
    rgb = np.clip((a - bg * (1 - al[..., None])) / np.maximum(al[..., None], .12), 0, 255)
    rgb = np.where(core[..., None], a, np.where(rim[..., None], a[near[0], near[1]], rgb)); al = np.where(rim, np.maximum(al, nd.gaussian_filter(nd.binary_dilation(core, iterations=1).astype(float), .8)), al)
    o = Image.fromarray(np.dstack([rgb, al * 255]).astype('uint8')).crop(Image.fromarray((al > .2).astype('uint8') * 255).getbbox())
    z = (S - 10) / max(o.size); o = o.resize((round(o.width * z), round(o.height * z)), Image.LANCZOS)
    out.paste(o, (n * S + (S - o.width) // 2, S - 5 - o.height))
out.save(sys.argv[2], quality=88)
