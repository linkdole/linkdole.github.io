"""대표님 그림 세 장에서 자동차를 오려 public/cars/1~34.webp 와 앉을 자리(src/services/carSpots.json)를 만든다. python3 scripts/cars.py 귀여운차.png 스포츠카.png 재미있는차.png"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

# (가로 칸, 세로 칸, 얼굴이 앉을 가로 자리: 없으면 지붕의 평평한 곳 한가운데)
SHEETS = [
    (4, 3, {}),
    (4, 3, {1: 0.6, 5: 0.49}),
    (5, 2, {0: 0.66, 1: 0.49, 2: 0.45, 3: 0.47, 4: 0.5, 5: 0.6, 6: 0.5, 7: 0.47, 8: 0.66, 9: 0.55}),
]
out = []
for path, (nx, ny, seat) in zip(sys.argv[1:], SHEETS):
    src = Image.open(path).convert('RGBA')
    a = np.asarray(src)[..., 3]
    lab, k = nd.label(a > 24)
    size = nd.sum(np.ones_like(lab), lab, range(1, k + 1))
    boxes = nd.find_objects(lab)
    big = sorted(np.argsort(size)[::-1][:nx * ny], key=lambda i: (int((boxes[i][0].start + boxes[i][0].stop) / 2 / src.height * ny), boxes[i][1].start))
    for n, i in enumerate(big):
        ys, xs = boxes[i]
        car = np.asarray(src)[ys, xs].astype(float)
        car[lab[ys, xs] != i + 1, 3] = 0
        h, w = car.shape[:2]
        # 그림자: 흰 바탕에서 떼어 낸 옅은 회색이라 어두운 지도에서 하얗게 뜬다. 검은 그림자로 바꾼다
        lum, sat = car[..., :3].mean(2), car[..., :3].max(2) - car[..., :3].min(2)
        low = np.zeros((h, w), bool)
        low[int(h * 0.88):] = True
        sh = low & (sat < 28) & ((lum > 95) | (car[..., 3] < 225))
        up = np.zeros((h, w), bool)
        up[int(h * 0.78):] = True
        sh |= up & (sat < 28) & (car[..., 3] < 225)
        corner = np.zeros((h, w), bool)
        corner[int(h * 0.88):, int(w * 0.8):] = True
        car[corner & (sat < 28) & (lum > 170), 3] = 0  # 그림자 밖에 남은 부스러기
        car[..., 3] = np.where(sh, car[..., 3] * (255 - lum) / 255 * 0.7, car[..., 3])
        car[sh, :3] = 18
        solid = car[..., 3] > 128
        first = np.where(solid.any(0), solid.argmax(0), h)
        flat = np.where(first < h * 0.1)[0]
        x = seat.get(n, (flat.min() + flat.max()) / 2 / w)
        near = first[int(x * w - w * 0.04):int(x * w + w * 0.04)]
        k = min(101 / w, 70 / h) if len(out) >= 12 else 0.2
        W, H = round(w * k), round(h * k)
        out.append({'w': W, 'h': H, 'roof': round(float(x), 3), 'top': round(float(np.median(near)) * k) if len(out) >= 12 else 0})
        Image.fromarray(car.round().astype('uint8'), 'RGBA').resize((W * 3, H * 3), Image.LANCZOS).save(f'public/cars/{len(out)}.webp', quality=88, method=6)
        print(len(out), out[-1])
json.dump(out, open('src/services/carSpots.json', 'w'))
