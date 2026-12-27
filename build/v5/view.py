# быстрый просмотр: закраска дисков z-буфером
import sys,numpy as np,cv2
S=sys.argv[1];g=np.load(S+'/g.npz');W,H=720,460;out=[]
for a in sys.argv[2:]:
    i,rx,uy,yaw=[float(v) for v in a.split(',')];i=int(i);R=g['R'][i];f=R[:,2]*[1,0,1];f/=np.linalg.norm(f);c,s=np.cos(np.radians(yaw)),np.sin(np.radians(yaw));f=np.array([f[0]*c-f[2]*s,0,f[0]*s+f[2]*c]);r=np.cross(f,[0,1,0]);t=g['cam'][i]+r*rx+np.array([0,uy,0]);V=g['P']-t;z=V@f;x=V@r;y=V[:,1];ok=z>.4;F=W*.62;u=(W/2+F*x[ok]/z[ok]);v=(H*.55-F*y[ok]/z[ok]);sz=np.clip(F*g['s'][ok]*1.3/z[ok],.6,14);z=z[ok];C=(g['C'][ok][:,::-1]*255);im=np.zeros((H,W,3),'f4');im[:]=(200,190,180);zb=np.full((H,W),1e9)
    k=(u>-15)&(u<W+15)&(v>-15)&(v<H+15);u,v,sz,z,C=u[k],v[k],sz[k],z[k],C[k];o=np.argsort(-z);u,v,sz,z,C=u[o],v[o],sz[o],z[o],C[o]
    r_=np.ceil(sz-.5).astype(int);R_=r_.max()
    # с дальних к ближним: слоями по глубине, чтобы ближние перекрывали
    B=np.array_split(np.arange(len(z)),60)
    for b in B:
        for q in range(0,min(R_,8)+1):
            m=b[(r_[b]==q)|((q==8)&(r_[b]>8))]
            if not len(m):continue
            for dx in range(-q,q+1):
                for dy in range(-q,q+1):
                    if dx*dx+dy*dy>q*q+.5:continue
                    X=(u[m]+dx).astype(int);Y=(v[m]+dy).astype(int);w=(X>=0)&(X<W)&(Y>=0)&(Y<H);im[Y[w],X[w]]=C[m][w]
    out.append(im.astype('u1'))
while len(out)%2:out.append(out[-1]*0)
cv2.imwrite('/tmp/v.jpg',np.vstack([np.hstack(out[i:i+2]) for i in range(0,len(out),2)]))
