import json,glob,cv2,numpy as np,sys
side=int(sys.argv[1]);lo,hi=map(float,sys.argv[2:4]);lay=sys.argv[4] if len(sys.argv)>4 else '0';pp=int(sys.argv[5]) if len(sys.argv)>5 else 17
J=sorted([json.load(open(f)) for f in glob.glob('st/*.json')],key=lambda j:j['x'][0]);J=[j for j in J if j['x'][1]==side and lo<=j['x'][0]<hi and j['x'][4]>4]
W=1900;rows=[];cur=[];x=0;H=int(14.2*pp)
for j in J:
  X=j['x'];im=cv2.imread(f'st/{X[2]}_{X[3]}_{lay}.jpg')
  if im is None:continue
  im=cv2.resize(im,(int(X[4]*pp),int(16.5*pp)),interpolation=cv2.INTER_AREA)[int(2.3*pp):]
  for m in range(0,int(X[4])+1,2):
    c=(0,255,255) if m%10==0 else (200,200,200);cv2.line(im,(m*pp,0),(m*pp,10 if m%10==0 else 5),c,1)
    if m%10==0:cv2.putText(im,str(m),(m*pp+2,12),0,.35,c,1)
  for h in range(0,14,2):cv2.line(im,(0,H-h*pp),(6,H-h*pp),(0,255,255),1)
  k=0
  while k<im.shape[1]:
    if x>W-150:rows.append(cur);cur=[];x=0
    w=min(im.shape[1]-k,W-x);cur.append((x,im[:,k:k+w],f"{X[2]}_{X[3]} s{X[0]} h{X[7]} f{X[6]}" if k==0 else f"{X[2]}_{X[3]} .."));k+=w;x+=w+8
if cur:rows.append(cur)
o=np.zeros(((H+18)*len(rows),W,3),'u1')
for i,r in enumerate(rows):
  for x,im,t in r:o[i*(H+18)+18:i*(H+18)+18+im.shape[0],x:x+im.shape[1]]=im;cv2.putText(o,t,(x+2,i*(H+18)+13),0,.42,(0,255,0),1)
cv2.imwrite('/tmp/sh.jpg',o,[1,88]);print(o.shape,len(J))
