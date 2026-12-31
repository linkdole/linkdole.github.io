"""대표님 그림(얼굴 100개, 10×10)에서 얼굴을 잘라 public/faces/faces.webp 한 장으로 만든다. python3 scripts/faces.py 그림.png"""
import sys
import numpy as np
from PIL import Image

src = Image.open(sys.argv[1]).convert('RGBA')
solid = np.asarray(src)[..., 3] > 128
N, S = 10, 168


def runs(v):
    out, s = [], None
    for k, x in enumerate(list(v) + [False]):
        if x and s is None:
            s = k
        if not x and s is not None:
            if k - s > 60:
                out.append((s, k))
            s = None
    return out


cols, rows = runs(solid.sum(0) > 60), runs(solid.sum(1) > 60)
print(len(cols), len(rows), cols[0], cols[-1], rows[0], rows[-1])
assert len(cols) == len(rows) == N
sheet = Image.new('RGB', (N * S, N * S), '#eceeee')
for r, (y0, y1) in enumerate(rows):
    for c, (x0, x1) in enumerate(cols):
        if r == c == N - 1:
            continue  # 마지막 얼굴은 만든 곳 표시가 볼에 겹쳐 있어 뺀다
        cx, cy, h = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) / 2 - 2
        cell = src.crop((round(cx - h), round(cy - h), round(cx + h), round(cy + h))).resize((S, S), Image.LANCZOS)
        sheet.paste(cell, (c * S, r * S), cell)
sheet.save('public/faces/faces.webp', quality=82, method=6)
