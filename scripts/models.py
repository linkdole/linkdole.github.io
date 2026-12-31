"""대표님 그림에서 명소·건물·가게를 오려 public/models/models.webp 한 장으로 만든다.
python3 scripts/models.py 명소.png 건물.png 가게1.png 가게2.png
가게는 어느 가게에나 쓰는 것이라 간판의 글자와 상표를 지운다."""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import cv2

S, NX = 132, 8
IDS = ('ilchul hallasan harubang jeongbang udo gyeongbok namsan gwanghwa suwon nami seorak gyeongpo bulguk cheomseong hahoe hanok gwangan haeundae yeosu dokdo '
       'air port dept mart rail bus hospital stadium market church cathedral temple light beach fall mount palace fun zoo aqua ice wear bread cafe store burger').split()
imgs = [np.asarray(Image.open(p).convert('RGBA')).copy() for p in sys.argv[1:5]]
K = imgs[0].shape[1] / 2212


def cut(im, only=None):
    lab, k = nd.label(im[..., 3] > 24)
    size = nd.sum(np.ones_like(lab), lab, range(1, k + 1))
    boxes = nd.find_objects(lab)
    big = np.argsort(size)[::-1][:20]
    big = sorted(big, key=lambda i: (int((boxes[i][0].start + boxes[i][0].stop) / 2 / im.shape[0] * 4), boxes[i][1].start))
    out = []
    for i in big:
        ys, xs = boxes[i]
        c = im[ys, xs].copy()
        # 구름·케이블처럼 떨어진 조각은 같은 칸 안이면 함께 둔다
        cy, cx = int((ys.start + ys.stop) / 2 / im.shape[0] * 4), int((xs.start + xs.stop) / 2 / im.shape[1] * 5)
        y0, y1 = int(cy * im.shape[0] / 4), int((cy + 1) * im.shape[0] / 4)
        x0, x1 = int(cx * im.shape[1] / 5), int((cx + 1) * im.shape[1] / 5)
        near = [j for j in range(k) if size[j] > 400 and j != i and boxes[j][0].start >= y0 - 20 and boxes[j][0].stop <= y1 + 20 and boxes[j][1].start >= x0 and boxes[j][1].stop <= x1 and j not in big]
        if near:
            al = [boxes[j] for j in [i, *near]]
            ys, xs = slice(min(b[0].start for b in al), max(b[0].stop for b in al)), slice(min(b[1].start for b in al), max(b[1].stop for b in al))
            c = im[ys, xs].copy()
            keep = np.isin(lab[ys, xs], [j + 1 for j in [i, *near]])
        else:
            keep = lab[ys, xs] == i + 1
        c[~keep, 3] = 0
        out.append(c)
    return out


def shop(im, box, wipes, hue=None):
    x0, y0, x1, y1 = [round(v * K) for v in box]
    c = im[y0:y1, x0:x1].copy()
    h, w = c.shape[:2]
    m = Image.new('L', (w, h))
    for poly in wipes:
        ImageDraw.Draw(m).polygon([(x * w / 640, y * h / 560) for x, y in poly], fill=255)
    c[..., :3] = cv2.inpaint(c[..., :3].copy(), np.asarray(m), 4, cv2.INPAINT_TELEA)
    if hue is not None:
        v = cv2.cvtColor(c[..., :3].copy(), cv2.COLOR_RGB2HSV)
        on = (v[..., 0] > 82) & (v[..., 0] < 128) & (v[..., 1] > 60)
        v[on, 0] = hue
        v[on, 1] = (v[on, 1] * 0.55).astype('uint8')
        c[..., :3] = cv2.cvtColor(v, cv2.COLOR_HSV2RGB)
    lab, k = nd.label(c[..., 3] > 24)
    c[lab != 1 + int(np.argmax(nd.sum(np.ones_like(lab), lab, range(1, k + 1)))), 3] = 0
    return c


A, B = imgs[2], imgs[3]
cells = cut(imgs[0]) + cut(imgs[1]) + [
    shop(A, (60, 450, 460, 810), [[(123, 186), (338, 256), (338, 292), (123, 230)]]),
    shop(A, (905, 865, 1305, 1200), [[(250, 248), (262, 216), (288, 236), (408, 214), (408, 236), (292, 292), (256, 286)]]),
    shop(B, (20, 880, 425, 1215), [[(149, 143), (364, 206), (364, 252), (149, 194)], [(436, 203), (512, 178), (512, 214), (436, 240)]]),
    shop(B, (465, 865, 865, 1215), [[(140, 186), (384, 260), (384, 288), (140, 216)]]),
    shop(B, (905, 1290, 1305, 1620), [[(192, 160), (308, 194), (308, 246), (192, 212)]], 150),
    shop(B, (1790, 890, 2190, 1215), [[(194, 138), (228, 138), (226, 202), (192, 202)]]),
]
assert len(cells) == len(IDS), len(cells)
rows = -(-len(IDS) // NX)
sheet = Image.new('RGBA', (NX * S, rows * S))
for n, c in enumerate(cells):
    im = Image.fromarray(c, 'RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    k = min((S - 4) / im.width, (S - 4) / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    sheet.paste(im, (n % NX * S + (S - im.width) // 2, n // NX * S + S - 2 - im.height))
sheet.save('public/models/models.webp', quality=88, method=6)
print(sheet.size, len(IDS))
