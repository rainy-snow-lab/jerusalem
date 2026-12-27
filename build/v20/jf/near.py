# исходные снимки с метровой разметкой грани: near.py "bld_edge,bld_edge" [сколько снимков] [сдвиг центра в метрах]
import sys
from ort import *
def ends(b,e):
    for a in S:
        if int(a[0])==b and int(a[1])==e:return a[2:4],a[4:6],a[6:8]
def run(b,e,n,at=None):
    a0,b0,nn=ends(b,e);l=np.hypot(*(b0-a0));t=(b0-a0)/l
    if t[0]*nn[1]-t[1]*nn[0]>0:pass
    # слева направо, если смотреть с улицы
    if nn[1]*t[0]-nn[0]*t[1]<0:a0,b0,t=b0,a0,-t
    m=l/2 if at is None else at;p=a0+t*m;R=[]
    for c in C:
        for j,s in enumerate(c['SS']):
            g=c['gx'][j];d=p-g;D=np.hypot(*d)
            if D>60 or D<3 or (g-p)@nn<.8:continue
            yg=c['g'][j,1]-1.65;u,v,z=proj(c,s,np.array([p[0]]*2),np.array([yg+2,yg+8.]),np.array([p[1]]*2));M=s['cam'];k=max(M['width'],M['height'])
            if not np.isfinite(u).all():continue
            hw=.5*M['width']/k;hh=.5*M['height']/k;ins=int(abs(u[0])<hw*.8)+int(abs(u[1])<hw and abs(v[1])<hh)+int(abs(v[0])<hh)
            if ins<2:continue
            R.append((ins*2+((g-p)@nn)/D*3-abs(D-14)*.06,j,c,s,yg,D))
    R.sort(key=lambda r:-r[0]);o=[];used=[]
    for r in R:
        if any(np.hypot(*(r[2]['gx'][r[1]]-q))<3 for q in used):continue
        used.append(r[2]['gx'][r[1]]);sc,j,c,s,yg,D=r;im=img(s['id']).copy();k=max(im.shape[:2]);q=np.arange(0,l+.01,2);
        G=[];HC={0:(0,255,255),3:(0,140,255),6:(255,120,0),9:(0,255,255),12:(0,140,255),15:(255,120,0),18:(0,255,255)}
        for h in HC:
            x=a0[0]+t[0]*q;z=a0[1]+t[1]*q;u,v,d=proj(c,s,x,np.full(len(q),yg+h),z);mu=u*k+im.shape[1]/2;mv=v*k+im.shape[0]/2
            for i in range(len(q)):
                if not np.isfinite(mu[i]) or not(-50<mu[i]<im.shape[1]+50 and -50<mv[i]<im.shape[0]+50):continue
                P=(int(mu[i]),int(mv[i]));cv2.circle(im,P,5,HC[h] if i%5 else (0,0,255),-1)
                if h==0:G.append(P[1])
                if h in(0,9):cv2.putText(im,f'{int(q[i])}',(P[0]+8,P[1]-8),0,1.1,(0,0,0),5);cv2.putText(im,f'{int(q[i])}',(P[0]+8,P[1]-8),0,1.1,(0,255,255),2)
        cv2.putText(im,f'{b}_{e} l{l:.0f} D{D:.0f} {s["id"]}',(20,50),0,1.5,(0,0,0),7);cv2.putText(im,f'{b}_{e} l{l:.0f} D{D:.0f} {s["id"]}',(20,50),0,1.5,(0,255,0),3);o.append(im[:min(im.shape[0],(max(G) if G else 9999)+90)])
        if len(o)>=n:break
    return o
if __name__=='__main__':
    T=[]
    for q in sys.argv[1].split(','):
        at=None
        if '@' in q:q,at=q.split('@');at=float(at)
        b,e=map(int,q.split('_'));T+=run(b,e,int(sys.argv[2]) if len(sys.argv)>2 else 2,at)
    W=950;R=[]
    for k in range(0,len(T),2):
        r=[cv2.resize(im,None,fx=min(W/im.shape[1],700/im.shape[0]),fy=min(W/im.shape[1],700/im.shape[0]),interpolation=cv2.INTER_AREA) for im in T[k:k+2]];q=np.zeros((max(x.shape[0] for x in r)+4,W*2,3),'u1')
        for j,x in enumerate(r):q[:x.shape[0],j*W:j*W+x.shape[1]]=x
        R.append(q)
    o=np.concatenate(R);cv2.imwrite('/tmp/nr'+(sys.argv[4] if len(sys.argv)>4 else '')+'.jpg',o,[1,88]);print(len(T),o.shape)
