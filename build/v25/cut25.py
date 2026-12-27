# v25: убирает полосы домов поверх дороги у крепостной стены и вырезает из улиц куски внутри домов
import sys,json,base64,gzip,math;sys.path.insert(0,'/root/work/opt')
from pack import z,dec
G='/root/work/game/data/'
def load(n):
    _,N,P,b=json.load(open(G+n+'.z.json'));raw=gzip.decompress(base64.b64decode(b));o=b'';i=0
    for l,s,w,d in P:o+=dec(raw[i:i+l],s,w,d);i+=l
    return json.loads(o)
def save(n,c):json.dump(z([(json.dumps(c,ensure_ascii=False,separators=(',',':')).encode(),[(1,1,0)])]),open(G+n+'.z.json','w'),separators=(',',':'))
def ins(r,x,z):
    c=False;n=len(r)//2;j=n-1
    for i in range(n):
        xi,zi,xj,zj=r[2*i],r[2*i+1],r[2*j],r[2*j+1]
        if (zi>z)!=(zj>z) and x<(xj-xi)*(z-zi)/(zj-zi)+xi:c=not c
        j=i
    return c
C=load('city');B=load('buildings');print(len(C['edges']),len(B),C['edges'][0],C.keys())
if __name__=='__main__' and 'go' in sys.argv:
    thru=json.load(open('/tmp/thru.json'));N=C['nodes'];print(N[:2],len(N));drop={5545,5551,5559};clip={4137:4692,4597:4965,2286:715}
    from collections import defaultdict
    H=defaultdict(set)
    for r in thru:
        b=r['b'];q=B[b]
        if b in drop or b in clip or q[0]==7 or r['tun'] or b in(4266,4470,4559):continue
        H[r['e']].add(b)
    print('улиц с вырезами',len(H));new=[]
    for ei,bs in H.items():
        e=C['edges'][ei];p=e[6];pts=[]
        for i in range(0,len(p)-2,2):
            l=math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]);n=max(1,math.ceil(l/.5))
            for k in range(n):pts.append((p[i]+(p[i+2]-p[i])*k/n,p[i+1]+(p[i+3]-p[i+1])*k/n,k==0))
        pts.append((p[-2],p[-1],True));runs=[];cur=[]
        for x,zz,v in pts:
            if any(ins(B[b][8],x*10,zz*10) for b in bs):
                if cur:runs.append(cur);cur=[]
            else:cur.append((x,zz,v))
        if cur:runs.append(cur)
        out=[]
        for r in runs:
            # отступ .6 м от стены дома
            a=r[0]!=pts[0];b=r[-1]!=pts[-1];r=r[(2 if a else 0):(len(r)-2 if b else len(r))]
            if len(r)<5:continue
            q=[w for w in r if w[2] or w is r[0] or w is r[-1]]
            f=list(e);f[6]=[round(v,1) for w in q for v in w[:2]]
            if a:f[0]=len(N);N.append(list(f[6][:2])+N[0][2:])
            if b:f[1]=len(N);N.append(list(f[6][-2:])+N[0][2:])
            out.append(f)
        print(ei,e[2],bs,'кусков',len(out),[len(f[6])//2 for f in out])
        if out:C['edges'][ei]=out[0];new+=out[1:]
        else:print('целиком внутри',ei,e);C['edges'][ei]=e[:3]+[.3]+e[4:6]+[[*e[6][:2],round(e[6][0]+.4,1),e[6][1]]]+e[7:];e=C['edges'][ei];e[1]=len(N);N.append(list(e[6][2:]))
    # дома, перекрывшие дорогу: помечены пустыми, номера остальных не меняются
    from shapely.geometry import Polygon,LineString,Point
    for b,ei in clip.items(): # дом заходит углом на дорогу: угол срезается
        r=B[b][8];n=len(r)//2;fl=B[b][9];e=C['edges'][ei];P=Polygon([(r[2*i]/10,r[2*i+1]/10) for i in range(n)]);p=e[6]
        Q=P.difference(LineString([(p[i],p[i+1]) for i in range(0,len(p),2)]).buffer(e[3]+.5,cap_style=2))
        Q=max(Q.geoms,key=lambda g:g.area) if Q.geom_type!='Polygon' else Q
        c=list(Q.simplify(.15).exterior.coords)[:-1]
        if (P.exterior.is_ccw)!=(Q.exterior.is_ccw):c=c[::-1]
        if Q.area<3:print('убран',b);B[b][1]=0;continue
        def flag(a,q):
            m=((a[0]+q[0])/2,(a[1]+q[1])/2);k=min(range(n),key=lambda i:LineString([(r[2*i]/10,r[2*i+1]/10),(r[2*((i+1)%n)]/10,r[2*((i+1)%n)+1]/10)]).distance(Point(m)))
            return fl[k] if LineString([(r[2*k]/10,r[2*k+1]/10),(r[2*((k+1)%n)]/10,r[2*((k+1)%n)+1]/10)]).distance(Point(m))<.3 else '1'
        f=''.join(flag(c[i],c[(i+1)%len(c)]) for i in range(len(c)));print('срез',b,round(P.area),'->',round(Q.area),fl,f)
        B[b][8]=[round(v*10) for q in c for v in q];B[b][9]=f
    for b in drop:B[b][1]=0
    print('пустых улиц',sum(e is None for e in C['edges']),'новых',len(new))
    assert all(C['edges']);C['nodes']=N;save('city',C);save('buildings',B)
    json.dump({'cut':sorted(H)},open('/tmp/cut.json','w'))
