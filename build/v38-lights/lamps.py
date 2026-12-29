# Фонари на холмах: настоящие улицы Overture (OpenStreetMap), шаг по классу улицы. Кладёт в data/around.z.json поле l (город до 7 км) и q (дальние города и Иордания)
import json,math,sys,struct,numpy as np,pyarrow.parquet as pq
sys.path.insert(0,'/home/user/jerusalem/build/v13');import pack,base64,zlib
G=sys.argv[1];LON0,LAT0=35.2278,31.7767;KX=111320*math.cos(math.radians(LAT0))*1.00112;KY=110870
R=np.random.default_rng(7)
def wkb(b):
    e='<' if b[0]==1 else '>';t,n=struct.unpack_from(e+'II',b,1)
    if t&0xff!=2:return None
    a=np.frombuffer(b,e+'f8',n*2,9).reshape(-1,2);return np.c_[(a[:,0]-LON0)*KX,-(a[:,1]-LAT0)*KY]
STEP={'motorway':(38,12,2),'trunk':(36,10,2),'primary':(34,8,2),'secondary':(34,7,2),'tertiary':(34,5,1),'residential':(36,4,0),'living_street':(34,3,0),'unclassified':(48,4,0),'pedestrian':(30,2,0)}
def lamps(f,mul,box,keep=None):
    t=pq.read_table(f+'.parquet',columns=['class','subtype','geometry','road_flags']).to_pylist();o=[];seen=set()
    for r in t:
        s=STEP.get(r['class'])
        if r['subtype']!='road' or not s or keep and r['class'] not in keep:continue
        if any('is_tunnel' in (y['values'] or []) for y in(r['road_flags'] or [])):continue
        p=wkb(r['geometry'])
        if p is None:continue
        d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];L=d[-1];st=s[0]*mul
        if L<st*.3:continue
        wh=R.random();c=(1 if wh<(.62 if s[2]==2 else .42 if s[2]==1 else .34) else 0) # белые светодиоды чаще на больших улицах; вся улица одного цвета
        for i,q in enumerate(np.arange(R.random()*st*.7,L,st)):
            q=min(L,q+R.normal()*st*.06*(mul<2)+(R.random()-.5)*st*.8*(mul>2));q=max(q,0);k=min(len(d)-2,np.searchsorted(d,q,side='right')-1);u=(q-d[k])/max(d[k+1]-d[k],1e-6);a=p[k]*(1-u)+p[k+1]*u;v=p[k+1]-p[k];v=v/max(np.hypot(*v),1e-6);g=1 if i%2 or s[2]==0 else -1
            x,z=a[0]-v[1]*g*s[1],a[1]+v[0]*g*s[1]
            if not box(x,z):continue
            key=(round(x/(st*.42)),round(z/(st*.42))) # встречные полосы и перекрёстки не удваивают
            if key in seen:continue
            seen.add(key);o.append((x,z,s[2],c))
    return np.array(o)
A=lamps('segment',1,lambda x,z:abs(x)<6950 and abs(z)<6950)
B=np.vstack([lamps('ring',4.2,lambda x,z:max(abs(x),abs(z))>=6950 and x>-20500 and abs(z)<21000),lamps('jordan',17,lambda x,z:x<72000 and -23500<z<38000)])
print('ближние',len(A),'дальние',len(B))
def srt(a,c):return a[np.lexsort((a[:,0],np.floor(a[:,1]/c)))]
A=srt(A,250);a=np.zeros(len(A),[('x','<i2'),('z','<i2'),('k','u1'),('s','u1')]);a['x']=np.round(A[:,0]*4);a['z']=np.round(A[:,1]*4);a['k']=A[:,2]*2+A[:,3];a['s']=0
b=np.zeros(len(B),[('x','<i2'),('z','<i2')]);B=srt(B,1500);b['x']=np.round(B[:,0]/2.5);b['z']=np.round(B[:,1]/2.5)
a=np.frombuffer(a.tobytes(),np.uint8).reshape(-1,6);xz=a[:,:4].copy().tobytes();kk=a[:,4].copy().tobytes()
F=G+'/data/around.z.json';j=json.load(open(F));O=[(4,2,1),(4,2,0)]
j['l']=pack.z([(xz,O)]);j['k']=pack.z([(kk,[(1,1,0)])]);j['q']=pack.z([(b.tobytes(),O)]);json.dump(j,open(F,'w'),separators=(',',':'))
print({k:len(j[k][3]) for k in 'lkq'})
