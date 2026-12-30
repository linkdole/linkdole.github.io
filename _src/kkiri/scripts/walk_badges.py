from PIL import Image,ImageDraw,ImageFilter,ImageChops
import numpy as np, colorsys, os
im=Image.open('/mnt/user-data/uploads/0df8c7c7-image.png').convert('RGB'); CY=1305; N=248; H=N//2
def crop(cx,cy=CY): return im.crop((cx-H,cy-H,cx+H,cy+H))
def hexmask(R=98,W=89,r=13,k=4):
  m=Image.new('L',(N*k,N*k)); d=ImageDraw.Draw(m); c=H*k; w=(W-r)*k; R2=(R-r*1.1)*k
  p=[(c,c-R2),(c+w,c-R2/2),(c+w,c+R2/2),(c,c+R2),(c-w,c+R2/2),(c-w,c-R2/2)]
  d.polygon(p,fill=255)
  for i in range(6): d.line([p[i],p[(i+1)%6]],fill=255,width=2*r*k)
  for q in p: d.ellipse([q[0]-r*k,q[1]-r*k,q[0]+r*k,q[1]+r*k],fill=255)
  return m.resize((N,N),Image.LANCZOS)
def unlock(c,soft=5,x0=30,y0=24,manual=None):
  # 자물쇠 자리(오른쪽 아래)를 왼쪽 아래를 뒤집어 메운다
  f=c.transpose(Image.FLIP_LEFT_RIGHT); m=Image.new('L',(N,N)); d=ImageDraw.Draw(m)
  d.rounded_rectangle([H+x0,H+y0,N,N],18,fill=255) if not manual else d.polygon([(H+x,H+y) for x,y in manual],fill=255)
  return Image.composite(f,c,m.filter(ImageFilter.GaussianBlur(soft/2)))
def out(rgb,mask): o=rgb.convert('RGBA'); o.putalpha(mask); return o
L=[(36,40),(40,28),(52,22),(80,20),(124,20),(124,124),(30,124),(32,60)]
shoe=out(unlock(crop(1063),manual=[(44,52),(44,34),(60,24),(124,20),(124,124),(34,124),(34,62)]),hexmask())
tro=out(unlock(crop(1298),manual=[(36,60),(42,30),(54,22),(124,20),(124,124),(34,124)]),hexmask())
gem=out(unlock(crop(1532),manual=[(34,60),(42,30),(54,22),(124,20),(124,124),(32,124)]),hexmask())
# 왕관: 날개까지. 배경과 다른 정도로 투명도를 만든다
cr=unlock(crop(1767),manual=[(34,60),(42,30),(54,22),(124,20),(124,124),(32,124)])
a=np.asarray(cr).astype(float); bg=np.array([242,243,246.]); sat=(a.max(2)-a.min(2))
al=np.clip((sat-24)/60,0,1); al=np.maximum(al,np.asarray(hexmask())/255.)
al=Image.fromarray((al*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)); crown=out(cr,al)
# 새싹: 동전 부분만
sp=crop(int(799*1.0347)+0,int(1261*1.0347)); m=Image.new('L',(N*4,N*4)); ImageDraw.Draw(m).ellipse([(H-81)*4,(H-81)*4,(H+81)*4,(H+81)*4],fill=255); sprout=out(sp,m.resize((N,N),Image.LANCZOS))
# 다른 단계: 트로피 배지의 틀만 남기고 색을 바꾼다
inner=hexmask(74,66,9); t=np.asarray(tro.convert('RGB')).astype(float)/255; lum=t.mean(2)
lum=(lum-lum[np.asarray(tro.getchannel('A'))>200].min()); lum=np.clip(lum/lum.max(),0,1)
def frame(lo,mid,hi,ia,ib,icon,scale=.62,dy=0):
  lo,mid,hi=[np.array(c,float) for c in (lo,mid,hi)]; L=lum[...,None]
  c=np.where(L<.55,lo+(mid-lo)*(L/.55),mid+(hi-mid)*((L-.55)/.45)); fr=Image.fromarray(np.clip(c,0,255).astype('uint8'))
  yy,xx=np.mgrid[0:N,0:N]; g=np.clip(np.hypot(xx-H,(yy-H+34))/112,0,1)[...,None]; f=np.array(ia,float)*(1-g)+np.array(ib,float)*g
  fill=Image.fromarray(f.astype('uint8'))
  # 안쪽 위 그늘
  sh=ImageChops.subtract(inner,ImageChops.offset(inner,0,7)).filter(ImageFilter.GaussianBlur(4)); fill=Image.composite(Image.new('RGB',(N,N),tuple(int(x*.55) for x in ib)),fill,sh.point(lambda v:int(v*.8)))
  b=Image.composite(fill,fr,inner); o=out(b,hexmask()); i=Image.open(f'/tmp/wk/{icon}.png').convert('RGBA'); i=i.crop(i.getbbox()); s=int(N*scale*.86); i.thumbnail((s,s),Image.LANCZOS)
  p=((N-i.width)//2,(N-i.height)//2+dy); d=Image.new('RGBA',(N,N)); d.paste((30,10,30,120),(p[0],p[1]+5),i.getchannel('A')); o.alpha_composite(d.filter(ImageFilter.GaussianBlur(4))); 
  o.alpha_composite(i,p); o.putalpha(ImageChops.lighter(o.getchannel('A'),hexmask())); return o
flag=frame((48,96,30),(108,176,62),(214,242,168),(205,238,150),(94,160,56),'triangular_flag',.56)
star=frame((62,34,84),(140,98,164),(230,206,242),(182,136,206),(92,58,118),'glowing_star',.66)
mount=frame((120,52,10),(228,124,44),(255,220,170),(255,214,150),(224,120,44),'snow-capped_mountain',.52)
rocket=frame((96,20,44),(186,58,86),(250,190,200),(240,140,150),(140,36,66),'rocket',.56)
fire=frame((26,20,26),(92,78,86),(226,214,206),(120,70,60),(38,24,32),'fire',.56)
P=dict(green=((48,96,30),(108,176,62),(214,242,168),(205,238,150),(94,160,56)),plum=((62,34,84),(140,98,164),(230,206,242),(182,136,206),(92,58,118)),orange=((120,52,10),(228,124,44),(255,220,170),(255,214,150),(224,120,44)),wine=((96,20,44),(186,58,86),(250,190,200),(240,140,150),(140,36,66)),dark=((26,20,26),(92,78,86),(226,214,206),(120,70,60),(38,24,32)),gold=((130,84,0),(240,180,40),(255,240,180),(255,232,150),(222,150,20)),pink=((130,40,70),(236,120,150),(255,220,228),(255,214,224),(232,120,150)))
def fr(c,icon,s,dy=0): return frame(*P[c],icon,s,dy)
WALK=[('w1',sprout),('w2',shoe),('w3',flag),('w4',tro),('w5',star),('w6',mount),('w7',rocket),('w8',gem)]
KING=[('k1',fire),('k2',fr('green','salad',.58)),('k3',fr('plum','dog',.58)),('k4',fr('orange','biceps',.56)),('k5',fr('wine','compass',.56)),('k6',crown),('k7',fr('plum','medal',.6)),('k8',fr('green','running_shoe',.58)),('k9',fr('dark','volt',.6)),('k10',fr('pink','unicorn',.6))]
os.makedirs('/tmp/wk/o',exist_ok=True); S=176
for name,L in (('walk',WALK),('king',KING)):
  sheet=Image.new('RGBA',(S*len(L),S))
  for i,(n,b) in enumerate(L):
    r=92 if n=='w1' else 122 if n=='k6' else 104
    sheet.alpha_composite(b.crop((H-r,H-r,H+r,H+r)).resize((S,S),Image.LANCZOS),(i*S,0))
  sheet.save(f'/tmp/wk/o/{name}.webp',quality=88,method=6)
pv=Image.new('RGB',(1240,260),'#f4f1ea'); k=sheet.resize((1240,124)); pv.paste(k,(0,130),k); k=Image.open('/tmp/wk/o/walk.webp').resize((992,124)); pv.paste(k,(0,3),k); pv.save('/tmp/wk/pv.png')
