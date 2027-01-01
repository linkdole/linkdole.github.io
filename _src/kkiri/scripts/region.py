"""대표님이 준 지역 몬스터 열 마리(가로 5, 세로 2, 진한 자홍 배경)를 오려 한 줄 그림으로 만든다.
쓰기: python3 scripts/region.py <그림> <나갈 파일.webp> [글씨가 있는 줄 y1-y2 ...] [빛 번지는 칸 glow6 ...]"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); H, W = a.shape[:2]; S = 240
bg = np.median(np.concatenate([a[:20].reshape(-1, 3), a[-20:].reshape(-1, 3)]), 0)
glow = {int(x[4:]) for x in sys.argv[3:] if x.startswith('glow')}
for band in sys.argv[3:]:
    if '-' in band: y1, y2 = map(int, band.split('-')); a[y1:y2] = bg
d = np.sqrt(((a - bg) ** 2).sum(2)); R, G, B = a[..., 0], a[..., 1], a[..., 2]
red = (B - G < 26) & (d > 20) & (R > 70)          # 어두운 빨강. 배경은 파랑이 초록보다 54쯤 많다
back = (R < 190) & (R - G > 70) & (B - G > 26) & (d < 110)  # 배경이 비친 것
white = (a.min(2) > 20) & (B - G > 8) & (R - G > 25) & (a > bg - 6).all(2)  # 김, 바람처럼 흰 것이 얇게 덮인 것
thin = ((a - bg) / (255 - bg)).max(2).clip(0, 1)
edge = nd.gaussian_gradient_magnitude(d, 1)
# 빛 번짐: 배경에서 급한 경계 없이 이어지는 곳
l0, _ = nd.label(edge < 5); soft = nd.binary_dilation(l0 == l0[2, 2], iterations=3)
lab, k = nd.label(nd.binary_dilation(d > 34, iterations=5)); mid = nd.center_of_mass(np.ones_like(lab), lab, range(1, k + 1)); size = nd.sum(d > 34, lab, range(1, k + 1))
out = Image.new('RGBA', (S * 10, S))
def most(m): l, n = nd.label(m); return l == 1 + int(np.argmax(nd.sum(m, l, range(1, n + 1))))
for n in range(10):
    r, c = divmod(n, 5)
    own = np.isin(lab, [i + 1 for i in range(k) if size[i] > 25 and int(mid[i][0] * 2 / H) == r and int(mid[i][1] * 5 / W) == c])
    if n in glow: own &= ~soft
    hard = own & ((d > 62) | (red & (G < 60)))
    solid = most(nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(hard, iterations=2)), iterations=2))
    solid &= ((d > 30) | red) & ~back
    bits = own & (d > 62) & ~back & ~white  # 낚싯대, 창, 물방울
    lb, kb = nd.label(bits | solid); sb = nd.sum(bits | solid, lb, range(1, kb + 1)); bits = np.isin(lb, [i + 1 for i in range(kb) if sb[i] > 14])
    body = solid | bits
    core = nd.binary_erosion(solid, iterations=1) | nd.binary_erosion(bits, iterations=1)
    steam = own & white & (d > 24) & ~nd.binary_dilation(solid, iterations=3)
    al = np.maximum(nd.gaussian_filter(body.astype(float), .7) * body, np.where(steam, np.clip((thin - .05) / .7, 0, .9), 0))
    near = nd.distance_transform_edt(~core, return_distances=False, return_indices=True)
    rgb = np.where(core[..., None], a, np.where(body[..., None], a[near[0], near[1]], 245))
    o = Image.fromarray(np.dstack([rgb, al * 255]).astype('uint8')).crop(Image.fromarray((al > .2).astype('uint8') * 255).getbbox())
    z = (S - 10) / max(o.size); o = o.resize((round(o.width * z), round(o.height * z)), Image.LANCZOS)
    out.paste(o, (n * S + (S - o.width) // 2, S - 5 - o.height))
out.save(sys.argv[2], quality=88)
