import json,base64,numpy as np,math
from PIL import Image,ImageDraw
from scipy import ndimage as N
d=json.load(open('dump.json'));W,H,X0,Z0=d['w'],d['h'],d['x0'],d['z0']
m=np.frombuffer(base64.b64decode(d['m']),np.uint8).reshape(H,W)
g=np.array(Image.open('game/data/ground.webp').convert('RGB')).astype(int)-128
walk=(m&1)>0;bl=(m&2)>0;ob=(m&4)>0;rail=(m&8)>0
road=(g[...,0]>0)&(g[...,1]<=0);ped=g[...,1]>0;gr=g[...,2]>0
occ=np.zeros((H,W),bool);occ|=ob|bl
def mark(x,z,r=1):
    i,j=int(x-X0),int(z-Z0)
    if 0<=i<W and 0<=j<H: occ[max(0,j-r):j+r+1,max(0,i-r):i+r+1]=True
for t in d['trees']: mark(*t)
for f in d['flora']: mark(f[1],f[2],0)
for c in d['cars']: mark(c[1],c[2],1)
free=walk&~occ&~road&~rail&~gr
dist=N.distance_transform_edt(~(occ|road|rail|~walk))
im=np.zeros((H,W,3),np.uint8)+230
im[bl]=(120,110,100);im[~walk&~bl]=(170,170,190);im[gr&walk]=(150,200,130);im[road]=(90,90,95);im[ped&walk]=(240,215,150)
e=walk&~road&~gr&~ped&~bl;im[e]=(255,235,235)
hot=free&(dist>5);im[hot]=(230,60,60);hot2=free&(dist>3)&~hot;im[hot2]=(245,140,110);im[rail]=(0,0,0)
if __name__=='__main__':
    Image.fromarray(im).save('open.png')
    print('yard m2',e.sum(),'ped',(ped&walk).sum(),'free>3',(free&(dist>3)).sum(),'>5',hot.sum(),'yard>3',(e&(dist>3)&free).sum())
    lab,n=N.label(free&(dist>3));S=N.sum(np.ones_like(lab),lab,range(1,n+1));C=N.center_of_mass(lab>0,lab,range(1,n+1))
    for k in np.argsort(-S)[:60]:
        c=C[k];sel=lab==k+1;print(int(S[k]),round(c[1]+X0),round(c[0]+Z0),'maxd',round(float(dist[sel].max()),1),'ped%',round(100*ped[sel].mean()))
