# mk.py out.json  x,z,ax,az,y0,y1 ...  : камера в a, смотрит в точку
import json,sys
S=[]
for i,a in enumerate(sys.argv[2:]):
    x,z,ax,az,y0,y1=map(float,a.split(','))
    S.append(dict(n=str(i),x=ax,z=az,yaw=0,t=1,js="(()=>{const P=G.PP;P.people.length=0;const g=G.gy(%f,%f)+1.62;const y=Math.min(%f,%f+99);window.__a=[%f,g,%f]})()"%(ax,az,y0,y0,ax,az),at=[ax,0,az],to=[x,(y0+y1)/2,z],gy=1))
json.dump(S,open(sys.argv[1],'w'))
