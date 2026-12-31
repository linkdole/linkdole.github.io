"""대표님 그림 두 장(꼬리 40가지)에서 가운데 그림만 오려 public/trails/{id}.webp 로 만든다. python3 scripts/trails.py 꼬리1.png 꼬리2.png"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import cv2

S = 96
A = 'shoe soccer baseball basketball bowling burger pizza ice donut melon tire plane rocket puppy sprout game guitar gift board camera'.split()
B = 'fire heart paw star blossom snow note clover bubble gold diamond rainbow bolt smoke maple candy wing crystal wind orange'.split()
# 공은 불꽃과 방망이가 붙어 있어 동그랗게 도려낸다 (2212 폭 기준 가운데와 반지름)
ROUND = {'soccer': (749.5, 210, 107), 'baseball': (1187.5, 207, 95.5), 'basketball': (1599.5, 214, 110.5), 'bowling': (2022, 221, 115), 'bubble': (1477.5, 627, 98)}
for path, ids in zip(sys.argv[1:3], (A, B)):
    im = np.asarray(Image.open(path).convert('RGBA')).copy()
    H, W = im.shape[:2]
    k = W / 2212
    for n, name in enumerate(ids):
        r, c = divmod(n, 5)
        y0, x0 = int(r * H / 4), int(c * W / 5)
        cell = im[y0:int((r + 1) * H / 4), x0:int((c + 1) * W / 5)].copy()
        if name in ROUND:
            cx, cy, rad = (v * k for v in ROUND[name])
            m = Image.new('L', (cell.shape[1] * 4, cell.shape[0] * 4))
            ImageDraw.Draw(m).ellipse([(cx - x0 - rad) * 4, (cy - y0 - rad) * 4, (cx - x0 + rad) * 4, (cy - y0 + rad) * 4], fill=255)
            keep = np.asarray(m.resize((cell.shape[1], cell.shape[0]), Image.LANCZOS)) / 255
        else:
            solid = nd.binary_opening(cell[..., 3] > 225, iterations=2)
            lab, cnt = nd.label(solid)
            main = lab == 1 + int(np.argmax(nd.sum(solid, lab, range(1, cnt + 1))))
            keep = np.clip(nd.gaussian_filter(nd.binary_dilation(main, iterations=3).astype(float), 0.8), 0, 1)
        if name == 'shoe':  # 옆면 무늬가 어느 상표와 닮아서 둘레 색으로 덮는다
            m = Image.new('L', (cell.shape[1], cell.shape[0]))
            ImageDraw.Draw(m).polygon([(x * k - x0, y * k - y0) for x, y in [(182, 188), (206, 186), (232, 212), (268, 200), (268, 262), (240, 262), (206, 240)]], fill=255)
            cell[..., :3] = cv2.inpaint(cell[..., :3].copy(), np.asarray(m), 5, cv2.INPAINT_TELEA)
        cell[..., 3] = (cell[..., 3] * keep).astype('uint8')
        o = Image.fromarray(cell, 'RGBA')
        o = o.crop(o.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox())
        q = (S - 2) / max(o.size)
        o = o.resize((round(o.width * q), round(o.height * q)), Image.LANCZOS)
        out = Image.new('RGBA', (S, S))
        out.paste(o, ((S - o.width) // 2, (S - o.height) // 2))
        out.save(f'public/trails/{name}.webp', quality=88, method=6)
