from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from scipy import ndimage as nd
im=Image.open('/mnt/user-data/uploads/2b6a873f-image.png').convert('RGB'); k=im.width/1659; print(im.size,k)
X=[174,436,698,962,1226,1487]; T=[296,576,838,1090,1366,1630,1888]; B=[508,773,1032,1294,1557,1826,2095]; a=np.asarray(im).astype(int); S=168; W=121
sheet=Image.new('RGBA',(S*6,S*7)); pv=Image.new('RGB',(1200,1400),'#4d385b')
for r in range(7):
  for c in range(6):
    cx=X[c]; box=[int(v*k) for v in (cx-W,T[r],cx+W,B[r])]; p=a[box[1]:box[3],box[0]:box[2]]
    # 배경색은 칸의 네 귀퉁이에서 부드럽게 이어 만든다
    h,w=p.shape[:2]; q=lambda y,x:np.median(p[max(0,y-3):y+4,max(0,x-3):x+4].reshape(-1,3),0)
    tl,tr=q(3,3),q(3,w-4); yy=np.linspace(0,1,h)[:,None,None]; xx=np.linspace(0,1,w)[None,:,None]; bg=(tl*(1-xx)+tr*xx)
    low=q(int(h*.55),2); bg=bg+(low-tl)*yy
    d=np.abs(p-bg).max(2); soft=d<9
    lab,n=nd.label(soft); edge=set(lab[0])|set(lab[:,0])|set(lab[:,-1])|set(lab[-1]); edge.discard(0)
    out=np.isin(lab,list(edge)); out=nd.binary_opening(out,iterations=1)|(out&nd.binary_erosion(out))
    fg=nd.binary_closing(~out,iterations=2); lb,n=nd.label(fg); sz=nd.sum(fg,lb,range(1,n+1)); fg=np.isin(lb,[i+1 for i,s in enumerate(sz) if s>40*k*k])
    al=Image.fromarray((fg*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1*k)).point(lambda v:max(0,min(255,int((v-110)*2.1))))
    o=Image.fromarray(p.astype('uint8')).convert('RGBA'); o.putalpha(al); o.thumbnail((S-4,S-4),Image.LANCZOS)
    sheet.alpha_composite(o,(c*S+(S-o.width)//2,r*S+S-o.height-1))
sheet.save('/tmp/wk/o/king2.webp',quality=86,method=6)
q=sheet.resize((1200,1400)); pv.paste(q,(0,0),q); pv.save('/tmp/wk/pv.png')
import os; print(os.path.getsize('/tmp/wk/o/king2.webp'))
