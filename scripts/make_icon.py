import cv2, numpy as np
im=cv2.imread('/mnt/user-data/uploads/0be0e550-image.png')
near=(im.min(2)>200).astype(np.uint8)
m=np.zeros((im.shape[0]+2,im.shape[1]+2),np.uint8); a=im.copy()
cv2.floodFill(a,m,(0,0),(0,0,255),(14,)*3,(14,)*3,cv2.FLOODFILL_FIXED_RANGE)
ins=(m[1:-1,1:-1]==0).astype(np.uint8)
ins=cv2.morphologyEx(ins,cv2.MORPH_OPEN,np.ones((9,9)))
x,y,w,h=cv2.boundingRect(ins); print(x,y,w,h)
s=min(w,h)-12; x+=(w-s)//2; y+=(h-s)//2
c=im[y:y+s,x:x+s]; k=ins[y:y+s,x:x+s]
k=cv2.erode(k,np.ones((25,25)),borderValue=1)
# 모서리 밖: 가운데 쪽으로 당겨 가장 가까운 안쪽 색을 쓴다
yy,xx=np.mgrid[0:s,0:s].astype(np.float32); o=s/2
mx,my=xx.copy(),yy.copy(); t=np.ones((s,s),np.float32); todo=k==0
while todo.any():
    t[todo]-=.002; mx[todo]=o+(xx[todo]-o)*t[todo]; my[todo]=o+(yy[todo]-o)*t[todo]
    todo=todo&(k[np.clip(my.round().astype(int),0,s-1),np.clip(mx.round().astype(int),0,s-1)]==0)
f=cv2.remap(c,mx,my,cv2.INTER_LINEAR)
b=cv2.GaussianBlur(f,(0,0),18); al=cv2.GaussianBlur(cv2.erode(k,np.ones((25,25)),borderValue=1).astype(np.float32),(0,0),8)[...,None]
f=(f*al+b*(1-al)).astype(np.uint8)
def pad(size,r):
    n=int(size*r); p=(size-n)//2; q=size-n-p
    i=cv2.resize(f,(n,n),interpolation=cv2.INTER_AREA)
    j=cv2.copyMakeBorder(i,p,q,p,q,cv2.BORDER_REPLICATE); bl=cv2.GaussianBlur(j,(0,0),size*.03)
    mk=np.zeros((size,size),np.float32); d=int(size*.02); mk[p+d:p+n-d,p+d:p+n-d]=1; mk=cv2.GaussianBlur(mk,(0,0),size*.008)[...,None]
    return (j*mk+bl*(1-mk)).astype(np.uint8)
cv2.imwrite('scripts/icon-1024.png',cv2.resize(f,(1024,1024),interpolation=cv2.INTER_AREA))
cv2.imwrite('public/icon.png',cv2.resize(f,(512,512),interpolation=cv2.INTER_AREA))
cv2.imwrite('public/icon-maskable.png',pad(512,.74))
cv2.imwrite('scripts/icon-android-1024.png',pad(1024,.6))
