"""찍어찍어 그림(128점)을 Real-ESRGAN 으로 선명하게 키워 256점 webp 로.  python3 enlarge.py list.json 찍어찍어폴더 받은폴더 모델.pth 출력폴더"""
import json, os, sys
import numpy as np, torch
from PIL import Image
from spandrel import ModelLoader
lst, root, got, pth, out = sys.argv[1:]; os.makedirs(out, exist_ok=True)
torch.set_num_threads(2); net = ModelLoader(device='cpu').load_from_file(pth).eval()
for s in json.load(open(lst)):
    for it in s['items']:
        dst = f"{out}/{it['id']}.webp"
        if os.path.exists(dst): continue
        f = it['from']; p = f"{root}/{f['file']}" if 'file' in f else f"{got}/{f['api'].replace('/', '-')}.img"
        im = Image.open(p).convert('RGBA'); a = im.split()[3]
        flat = Image.new('RGB', im.size, 'white'); flat.paste(im, mask=a)   # 흰 테두리라 흰 바탕에 얹어 키우면 가장자리가 깨끗하다
        x = torch.from_numpy(np.array(flat)).permute(2, 0, 1)[None].float() / 255
        with torch.inference_mode(): y = net(x).clamp(0, 1)[0].permute(1, 2, 0).numpy()
        big = Image.fromarray((y * 255).round().astype('uint8')).resize((256, 256), Image.LANCZOS)
        al = np.array(a.resize((1024, 1024), Image.BICUBIC).resize((256, 256), Image.LANCZOS)).astype(float)
        big.putalpha(Image.fromarray(np.clip((al - 90) * 255 / 80, 0, 255).astype('uint8')))
        big.save(dst, quality=84, method=6)
