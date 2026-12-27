import sys,json,glob,numpy as np
from scipy.spatial.transform import Rotation as R
# мир игры: x восток, y вверх, z юг.  Mapillary: ENU
E2G=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
def run(S,verb=1):
    M=json.load(open(S+'/meta.json'));n=len(M);W=[np.load(f'{S}/w{k}.npz') for k in range(len(glob.glob(S+'/w*.npz')))];best={}
    Rm=[(E2G@R.from_rotvec(m['rot']).as_matrix().T) for m in M] # камера->мир
    off=None;out=[]
    for k,w in enumerate(W):
        a=int(w['a']);N=w['d'].shape[0];Rd=[w['E'][j,:,:3].T for j in range(N)];C=np.array([-Rd[j]@w['E'][j,:,3] for j in range(N)]);Q=R.from_matrix([Rm[a+j]@Rd[j].T for j in range(N)])
        q=Q.mean()
        for _ in range(5):
            e=(q.inv()*Q).magnitude();wt=1/(.02+e);q=Q.mean(wt)
        # наклон берём из вращений, курс доворачиваем по пути
        P=C@q.as_matrix().T;G=np.array([[M[a+j]['x'],M[a+j]['z']] for j in range(N)])
        p=P[:,[0,2]]-P[:,[0,2]].mean(0);g=G-G.mean(0);zc=(p[:,0]+1j*p[:,1]);gc=(g[:,0]+1j*g[:,1]);s=(np.conj(zc)@gc)/(np.conj(zc)@zc)
        yaw=np.angle(s);sc=abs(s);Ry=np.array([[np.cos(yaw),0,-np.sin(yaw)],[0,1,0],[np.sin(yaw),0,np.cos(yaw)]]);A=Ry@q.as_matrix();T=np.zeros(3);PP=sc*C@A.T;T[[0,2]]=G.mean(0)-PP[:,[0,2]].mean(0)
        res=np.linalg.norm(PP[:,[0,2]]+T[[0,2]]-G,axis=1)
        if off is not None:
            c=[j for j in range(N) if a+j in off];T[1]=np.mean([off[a+j]-PP[j,1] for j in c])
        off={**(off or {}),**{a+j:PP[j,1]+T[1] for j in range(N)}}
        if verb:print(k,a,'масштаб',sc.round(2),'довор',np.degrees(yaw).round(1),'разброс вращ',np.degrees(e).max().round(1),'ошибка м',res.max().round(2),'y',(PP[:,1]+T[1]).round(2).tolist())
        for j in range(N):
            cen=min(j,N-1-j)+(0 if a+j not in best else 0)
            if a+j not in best or cen>best[a+j]['cen']:best[a+j]=dict(cen=cen,k=k,j=j,s=sc,R=A@Rd[j],t=PP[j]+T,K=w['K'][j])
    return M,W,best
if __name__=='__main__':run(sys.argv[1])
