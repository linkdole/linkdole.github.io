"""이모티콘 모음 그림(크림색 바탕 + 흰 테두리)에서 하나씩 오려 낸다.  python3 cut_sheet.py 그림.png 출력폴더"""
import sys, os
import cv2, numpy as np
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
NAMES = ['hi','love','eat','where', 'going','bus','arrived','home', 'call','jam','start','battery', 'lol','best','miss','wow', 'sos','ok','when','what', 'school','academy','sleepy','congrats']
im = cv2.imread(SRC); H, W = im.shape[:2]; k = W / 1659
f = cv2.bilateralFilter(im, 5, 12, 3).astype(int); b, g, r = f[..., 0], f[..., 1], f[..., 2]
bg = ((r - b >= 7) & (f.min(2) >= 205) & (r - g <= 9)).astype(np.uint8)       # 크림색과 그 위의 그림자
bg[:int(372 * k)] = 1
bg = cv2.morphologyEx(bg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))           # 흰 테두리의 실틈으로 새지 않게
n, lab = cv2.connectedComponents(bg, connectivity=4)
sizes = np.bincount(lab.ravel()); sizes[0] = 0
out = lab == lab[int(600 * k), int(150 * k)]
xs = [155, 497, 838, 1175, 1520]; ys = [372, 676, 979, 1281, 1583, 1886, 2192]
fg = (~out).astype(np.uint8)
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, ce = cv2.connectedComponentsWithStats(fg, connectivity=8)
for i, name in enumerate(NAMES):
    c, q = i % 4, i // 4
    x0, x1, y0, y1 = (int(v * k) for v in (xs[c], xs[c + 1], ys[q], ys[q + 1]))
    m = np.zeros((H, W), np.uint8)
    for j in range(1, n):
        if st[j, 4] > 25 and x0 <= ce[j][0] < x1 and y0 <= ce[j][1] < y1: m[lab == j] = 1
    x, y, w, h = cv2.boundingRect(m); p = 6
    m = m[y - p:y + h + p, x - p:x + w + p]; pic = im[y - p:y + h + p, x - p:x + w + p].astype(np.float32)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    m = (cv2.GaussianBlur(m.astype(np.float32), (0, 0), 3) > .5).astype(np.uint8) | (cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2) > .62).astype(np.uint8)
    a = np.clip((cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2) - .3) / .4, 0, 1)   # 가장자리를 매끈하게
    core = cv2.erode(m, np.ones((5, 5), np.uint8)); band = cv2.GaussianBlur((1 - core).astype(np.float32), (0, 0), .8)[..., None]
    light = (pic.min(2, keepdims=True) > 200)                                             # 테두리에 묻은 크림색은 흰색으로
    pic = np.where(light, pic * (1 - band) + 255 * band, pic)
    s = max(w, h) + 2 * p; c4 = np.zeros((s, s, 4), np.uint8); oy, ox = (s - pic.shape[0]) // 2, (s - pic.shape[1]) // 2
    c4[oy:oy + pic.shape[0], ox:ox + pic.shape[1]] = np.dstack([pic, a * 255]).round().astype(np.uint8)
    cv2.imwrite(f'{OUT}/{name}.png', c4); print(name, w, h, end=' · ')
