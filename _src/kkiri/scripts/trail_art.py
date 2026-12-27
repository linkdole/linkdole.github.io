"""대표님이 주신 꼬리 그림(PNG·JPG)을 지도용 96px webp로: 여백을 잘라 꽉 채우고, 연한 그림에는 옅은 테두리 그늘을 깐다.
쓰기: python3 scripts/trail_art.py 이름=파일 ..."""
import sys
import cv2
import numpy as np

S, IN = 96, 86
for arg in sys.argv[1:]:
    name, path = arg.split('=')
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if im.shape[2] == 3:  # 흰 바탕 JPG(다이아몬드): 바깥이 볼록한 모양이라 테두리로 오려 낸다
        pts = cv2.findNonZero(cv2.morphologyEx((im.min(2) < 232).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5))))
        a = np.zeros(im.shape[:2], np.uint8)
        cv2.fillConvexPoly(a, cv2.convexHull(pts), 255)
        im = np.dstack([im, cv2.erode(a, np.ones((3, 3)))])
    a = im[:, :, 3].astype(np.float32)
    a[a < 12] = 0
    a[int(a.shape[0] * 0.86):, int(a.shape[1] * 0.86):] = 0  # 구석의 만든 도구 표시는 그림이 아니므로 자를 때 뺀다
    x, y, w, h = cv2.boundingRect((a > 40).astype(np.uint8))
    a = a[y:y + h, x:x + w, None] / 255
    p = np.dstack([im[y:y + h, x:x + w, :3] * a, a * 255]).astype(np.float32)
    k = IN / max(w, h)
    p = cv2.resize(p, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA)
    c = np.zeros((S, S, 4), np.float32)
    oy, ox = (S - p.shape[0]) // 2, (S - p.shape[1]) // 2
    c[oy:oy + p.shape[0], ox:ox + p.shape[1]] = p
    dark = {'snow': 0.75, 'bubble': 0.55, 'diamond': 0.6, 'paw': 0.5, 'blossom': 0.45}.get(name, 0.25)
    halo = cv2.GaussianBlur(cv2.dilate(c[:, :, 3], np.ones((3, 3))), (0, 0), 2.2) * dark
    rest = halo * (1 - c[:, :, 3] / 255)
    if name == 'bubble':  # 비눗방울 속은 비쳐 보이게
        rest[cv2.erode(cv2.morphologyEx((c[:, :, 3] > 20).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9))), np.ones((3, 3))) > 0] = 0
    c[:, :, :3] += np.float32([74, 52, 24]) / 255 * rest[:, :, None]
    c[:, :, 3] += rest
    al = np.maximum(c[:, :, 3:], 1) / 255
    out = np.dstack([c[:, :, :3] / al, c[:, :, 3]]).clip(0, 255).astype(np.uint8)
    cv2.imwrite(f'public/trails/{name}.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 90])
