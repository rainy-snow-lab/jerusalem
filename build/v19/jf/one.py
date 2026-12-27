import sys;sys.argv=['x'];exec(open('ort.py').read().split("if __name__")[0]);import time
L=json.load(open('L.json'));E={(int(a[0]),int(a[1])):a for a in S}
J=[x for x in L if 2085<x[0]<2300 and x[1]==1 and x[4]>8][:5];o=[]
for x in J:
  t=time.time();a=E[(x[2],x[3])];R=facade(a[2:4],a[4:6],a[6:8]);R.sort(key=lambda r:-r['q']);print(x,round(time.time()-t,1),[(r['c'][-5:],round(r['off'],2),r['n'],round(r['q'],2),round(r['cov'],2),len(r['I'])) for r in R])
  for r in R[:2]:
    f,w=fuse(r);cv2.imwrite(f"/tmp/f_{x[2]}_{x[3]}_{r['c'][-5:]}.jpg",f);o.append(f)
h=440;o=[cv2.resize(f,(int(f.shape[1]*h/f.shape[0]),h)) for f in o];rows=[];cur=[];w=0
for f in o:
  if w+f.shape[1]>1900 and cur:rows.append(cur);cur=[];w=0
  cur.append(f[:, :1900]);w+=f.shape[1]
rows.append(cur);cv=np.zeros((h*len(rows),1900,3),'u1')
for i,r in enumerate(rows):
  x=0
  for f in r:cv[i*h:i*h+h,x:x+f.shape[1]]=f[:, :1900-x];x+=f.shape[1]+4
cv2.imwrite('/tmp/one.jpg',cv)
