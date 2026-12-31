"""대표님이 준 양 여섯 마리를 오려 yang.webp / yang-shade.webp 한 줄로 만든다. 쓰기: python3 scripts/yang.py <그림> <kkiri-mon/v1>"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); H, W = a.shape[:2]; S = 240
out = Image.new('RGBA', (S * 6, S))
for n, top in enumerate([26, 90, 90, 34, 40, 70]):
    r, c = divmod(n, 3); p = a[r * H // 2:(r + 1) * H // 2, c * W // 3:(c + 1) * W // 3]; far = 255 - p.min(2)
    lab, k = nd.label(far > top * .8); size = nd.sum(np.ones_like(lab), lab, range(1, k + 1)); keep = np.isin(lab, [i + 1 for i in range(k) if size[i] > 60])
    body = nd.binary_fill_holes(nd.binary_closing(keep, iterations=5)); lab, k = nd.label(body); body = lab == 1 + int(np.argmax(nd.sum(body, lab, range(1, k + 1)))); core = nd.binary_erosion(body, iterations=3)
    near = nd.binary_dilation(body, iterations=12)
    al = np.where(near, np.clip((far - 7) / (top - 7), 0, 1), 0); al = np.maximum(al, nd.gaussian_filter(core.astype(float), 1.5))
    rgb = np.where(core[..., None], p, np.clip((p - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .08), 0, 255))
    o = Image.fromarray(np.dstack([rgb, al * 255]).astype('uint8')); o = o.crop(Image.fromarray((al > .15).astype('uint8') * 255).getbbox()); z = (S - 10) / max(o.size); o = o.resize((round(o.width * z), round(o.height * z)), Image.LANCZOS)
    out.paste(o, (n * S + (S - o.width) // 2, S - 5 - o.height))
out.save(f'{sys.argv[2]}/yang.webp', quality=88)
s = np.asarray(out).copy(); s[..., :3] = (176, 165, 180); Image.fromarray(s).save(f'{sys.argv[2]}/yang-shade.webp', quality=80)
