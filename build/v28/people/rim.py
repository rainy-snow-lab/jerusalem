import json,sys,numpy as np
O='/root/work/av/out/';J=json.load(open(O+'people.json'))
def load(a):
    b=open(O+a['id']+'.bin','rb').read();o=0;n=a['nv'];r=[]
    for t,c in(('<i2',n*4),('i1',n*4),('<u2',n*2),('u1',n*4),('u1',n*4),('<u2',a['i1']),('<u2',a['i2']),('<u2',a['i3'])):
        v=np.frombuffer(b,t,c,o).copy();o+=(v.nbytes+3)//4*4;r.append(v)
    for k,w in((0,4),(1,4),(2,2),(3,4),(4,4)):r[k]=r[k].reshape(-1,w)
    return r
def loops(d,I):
    P=d[0];uv=d[2]/65535;head=(uv[:,0]>=.5)&(uv[:,1]<.5)&(P[:,3]==0)
    key={};w=np.array([key.setdefault(tuple(p[:3]//6),i) for i,p in enumerate(P)])
    T=I.reshape(-1,3);T=T[head[T].all(1)];E={}
    for t in T:
        for k in range(3):
            a,b=t[k],t[(k+1)%3];E.setdefault(tuple(sorted((w[a],w[b]))),[]).append((a,b))
    B={}
    for e,l in E.items():
        if len(l)==1 and e[0]!=e[1]:
            for x,y in(e,e[::-1]):B.setdefault(x,[]).append(y)
    seen=set();R=[]
    for s in B:
        if s in seen:continue
        L=[s];seen.add(s)
        while 1:
            q=[x for x in B[L[-1]] if x not in seen]
            if not q:break
            L.append(q[0]);seen.add(q[0])
        R.append((L,s in B[L[-1]]))
    return R,head
if __name__=='__main__':
    for a in J['avatars']:
        if len(sys.argv)>1 and a['id'] not in sys.argv[1].split(','):continue
        d=load(a);top=d[0][:,1].max()/12000
        for l in(5,6,7):
            R,h=loops(d,d[l]);
            for L,c in R:
                p=d[0][L,:3]/12000
                if len(L)>5 and np.ptp(p[:,0])>.08 and p[:,1].mean()<top-.17:print(a['id'],l-4,len(L),c,'y',p[:,1].min().round(3),p[:,1].max().round(3),'x',p[:,0].min().round(3),p[:,0].max().round(3),'z',p[:,2].min().round(3),p[:,2].max().round(3),'top',top.round(3))
