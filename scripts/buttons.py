"""대표님이 준 입체 단추 여덟 개를 오려 public/btn 에 둔다. 글씨가 든 둘은 글씨를 지우고 앱이 진짜 이름을 얹는다. 쓰기: python3 scripts/buttons.py <그림> public/btn"""
import sys, numpy as np, cv2
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(float); k = im.width / 2212; R = 206.5 * k; N = 180
XS, YS = [343.5, 852, 1360.5, 1868.5], [467.5, 1122]
def cut(i):
    cx, cy = XS[i % 4] * k, YS[i // 4] * k; h = int(R) + 4
    return a[int(round(cy)) - h:int(round(cy)) + h, int(round(cx)) - h:int(round(cx)) + h].astype('uint8')
def deep(p):
    """작은 화면에서는 흰 단추의 그늘이 안 보인다. 밝은 바탕의 그늘만 진하게 한다"""
    q = p.astype(float); light = np.clip((q.min(2) - 150) / 40, 0, 1)[..., None] * (1 - np.clip((q.max(2) - q.min(2) - 18) / 25, 0, 1))[..., None]
    return np.clip(q * (1 - light) + (250 - (250 - q) * 1.9) * light, 0, 255).astype('uint8')
def bigger(p, blank, z=1.24):
    """가운데 그림만 키워 빈 단추 위에 얹는다"""
    s = p.shape[0]; n = int(s * z); g = np.asarray(Image.fromarray(p).resize((n, n), Image.LANCZOS)).astype(float); o = (n - s) // 2; g = g[o:o + s, o:o + s]
    y, x = np.mgrid[:s, :s]; w = np.clip((.84 - np.hypot(x - s / 2, y - s / 2) / R) / .08, 0, 1)[..., None]; return (g * w + blank * (1 - w)).astype('uint8')
def save(p, name):
    p = deep(p) if name not in ('sos', 'home') else p
    h = p.shape[0] / 2; y, x = np.mgrid[:p.shape[0], :p.shape[0]] + .5; al = np.clip(R - 1.5 - np.hypot(x - h, y - h), 0, 1)
    Image.fromarray(np.dstack([p, (al * 255).astype('uint8')])).resize((N, N), Image.LANCZOS).save(f'{sys.argv[2]}/{name}.webp', quality=90)
def wipe(p, box):
    """글씨만 지운다: 상자 안에서 둘레 바탕과 다른 점을 찾아 메운다"""
    s = p.shape[0]; x0, y0, x1, y1 = [int(v * s) for v in box]; m = np.zeros(p.shape[:2], 'uint8'); m[y0:y1, x0:x1] = 255
    return cv2.inpaint(p, m, 9, cv2.INPAINT_TELEA)
P = [cut(i) for i in range(8)]
save(P[0], 'sos'); save(P[7], 'aim')
save(wipe(P[5], (.18, .63, .82, .84)), 'home'); save(wipe(P[6], (.22, .645, .78, .85)), 'hands')
# 빈 흰 단추: 육각형 단추의 깨끗한 바탕에 부드러운 면을 맞춰 무늬 자리를 채운다
q = P[3].astype(float); s = q.shape[0]; h = s / 2; y, x = np.mgrid[:s, :s]; r = np.hypot(x - h, y - h) / R; u, v = (x - h) / R, (y - h) / R
T = np.stack([np.ones_like(u), u, v, u * u, u * v, v * v, u ** 3, v ** 3, u * u * v, u * v * v], -1); ok = (r > .66) & (r < .88)
fit = T @ np.linalg.lstsq(T[ok], q[ok], rcond=None)[0]; w = np.clip((r - .68) / .14, 0, 1)[..., None]; blank = np.clip(fit * (1 - w) + q * w, 0, 255).astype('uint8'); save(blank, 'blank')
for i, n in ((1, 'set'), (2, 'find'), (3, 'hex'), (4, 'us')): save(bigger(P[i], blank), n)
# 길게 펴진 단추에 쓸 손잡은 하트만
p = P[6].astype(float); s = p.shape[0]; q = p[int(.16 * s):int(.63 * s), int(.2 * s):int(.8 * s)]; sat = q.max(2) - q.min(2); al = np.clip((sat - 14) / 30, 0, 1)
o = Image.fromarray(np.dstack([q, al * 255]).astype('uint8')); o = o.crop(Image.fromarray((al > .5).astype('uint8') * 255).getbbox()); o.thumbnail((120, 120), Image.LANCZOS); o.save(f'{sys.argv[2]}/heart.webp', quality=90)
