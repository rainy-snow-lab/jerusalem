import numpy as np,cv2,sys
def draw(P,cx,cy,S,im,yaw):
    c,s=np.cos(yaw),np.sin(yaw);X=P[...,0]*c+P[...,2]*s;Z=-P[...,0]*s+P[...,2]*c;Y=P[...,1]
    n=np.cross(P[:-1,1:]-P[:-1,:-1],P[1:,:-1]-P[:-1,:-1]);n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-9;L=np.array([.5,.6,.62]);sh=.35+.65*np.abs(n@L)
    q=[];H,W=n.shape[:2]
    for j in range(H):
        for i in range(W):q.append((Z[j,i],j,i))
    q.sort()
    for z,j,i in q:
        v=abs((j+.5)/H-.5);col=np.array([184,56,0.]) if abs(v-.328)<.078 or abs(np.hypot(((i+.5)/W-.5)*1.375,(j+.5)/H-.5)-.2)<.03 else np.array([245,245,245.])
        pts=np.array([[cx+X[a,b]*S,cy-Y[a,b]*S] for a,b in((j,i),(j,i+1),(j+1,i+1),(j+1,i))]).astype(int);cv2.fillConvexPoly(im,pts,(col*sh[j,i]).tolist())
f,out=sys.argv[1:3];A=np.fromfile(f,'f4').reshape(-1,49,65,3);im=np.full((900,1600,3),(200,170,130),'u1');n=len(A)
for k in range(8):draw(A[int(n*(.3+.7*k/8))],40+(k%4)*400,(250 if 'fa' in f else 330)+(k//4)*430,210,im,-.35 if 'fa' in f else -.6)
cv2.imwrite(out,im);e=np.linalg.norm(A[-1][:,1:]-A[-1][:,:-1],axis=2);print(e.mean()*64/1.375,e.max()*64/1.375,np.isnan(A).sum())
