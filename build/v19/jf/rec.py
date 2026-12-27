import zlib,json,glob,os,numpy as np,math
from scipy.spatial.transform import Rotation as Ro
LON,LAT,KX,KZ=35.2278,31.7767,94600.,110900.
def load():
  C=[]
  for f in sorted(glob.glob('/root/work/jf/cl/*')):
    if f.endswith('.p'):continue
    for r in json.loads(zlib.decompress(open(f,'rb').read())):
      a=r['reference_lla'];ox=(a['longitude']-LON)*KX;oz=-(a['latitude']-LAT)*KZ;ke=KX/(6378137*math.cos(math.radians(a['latitude']))*math.pi/180)
      T=lambda p:np.c_[p[:,0]*ke+ox,p[:,2],-p[:,1]+oz] # x, вверх, z
      P=np.array([p['coordinates'] for p in r['points'].values()]) if r['points'] else np.zeros((0,3));Cc=np.array([p['color'] for p in r['points'].values()])
      S={}
      for k,s in r['shots'].items():
        R=Ro.from_rotvec(s['rotation']).as_matrix();t=np.array(s['translation']);c=r['cameras'][s['camera']];S[k]=dict(R=R,o=-R.T@t,cam=c,t=s.get('capture_time',0),seq=s.get('skey'),ori=s.get('orientation'),merge=s.get('merge_cc'))
      if not S:continue
      O=np.array([s['o'] for s in S.values()]);G=T(O)
      for s,g in zip(S.values(),G):s['g']=g
      C.append(dict(id=os.path.basename(f),S=S,P=T(P) if len(P) else P,col=Cc,ox=ox,oz=oz,ke=ke))
  return C
if __name__=='__main__':
  C=load();ids=set(x['id'] for x in json.load(open('/root/work/jf/meta.json')));print(len(C),sum(len(c['S']) for c in C),sum(len(set(c['S'])&ids) for c in C),sum(len(c['P']) for c in C))
  from PIL import Image,ImageDraw
  b=json.load(open('/mnt/project-files/jerusalem-walk/build/v18/src/buildings.json'));print(type(b),len(b),str(b[0] if isinstance(b,list) else list(b.items())[0])[:300])
  x0,z0,x1,z1,k=-900,-720,-600,-460,6
  im=Image.new('RGB',((x1-x0)*k,(z1-z0)*k),'white');d=ImageDraw.Draw(im)
  for i,q in enumerate(b):
    r=q[8];p=[((r[j]/10-x0)*k,(r[j+1]/10-z0)*k) for j in range(0,len(r),2)]
    if any(0<a<im.width and 0<c<im.height for a,c in p):d.polygon(p,fill='#eee',outline='#000')
  for n,c in enumerate(C):
    P=c['P'];y0=np.median([s['g'][1] for s in c['S'].values()]) if len(P) else 0;import colorsys;col=tuple(int(v*255) for v in colorsys.hsv_to_rgb(n*.381%1,1,.8))
    for p in P[::2]:
      a,e=(p[0]-x0)*k,(p[2]-z0)*k
      if 0<a<im.width and 0<e<im.height and p[1]>y0+1.5:im.putpixel((int(a),int(e)),col)
    for s in c['S'].values():
      a,e=(s['g'][0]-x0)*k,(s['g'][2]-z0)*k
      if 0<a<im.width:d.ellipse([a-2,e-2,a+2,e+2],outline=col)
  im.save('/tmp/top.png')
