# что ещё пусто: клетки дальше 5 м от любого предмета, стены, дороги
import json,sys;sys.argv=['x'];import os
H_=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H_+'/..')
from maps import *;f=json.load(open(H_+'/fill.json'));o2=occ.copy()
def mk(x,z,r):
    i,j=int(x-X0),int(z-Z0)
    if 0<=i<W and 0<=j<H:o2[max(0,j-r):j+r+1,max(0,i-r):i+r+1]=True
for i in f['items']: mk(i[1],i[2],1)
for t in f['trees']+[c[1:] for c in f['cars']]+[c[1:] for c in f['flora']]: mk(t[0],t[1],1)
import cv2;a=np.zeros((H,W),np.uint8)
for b in f['beds']: cv2.fillPoly(a,[np.round(np.array(b[1:]).reshape(-1,2)-[X0,Z0]).astype(np.int32)],1)
o2|=a>0;fr=walk&~o2&~road&~rail&~gr;ds=N.distance_transform_edt(~(o2|road|rail|~walk));print('пусто >5 м: было',int(hot.sum()),'стало',int((fr&(ds>5)).sum()));lab,n=N.label(fr&(ds>4));S=np.bincount(lab.ravel())[1:]
for k in np.argsort(-S)[:28]: q=np.argwhere(lab==k+1);c=q[np.argmax(ds[lab==k+1])];print(int(S[k]),c[1]+X0,c[0]+Z0,round(float(ds[c[0],c[1]]),1),end=' | ')
