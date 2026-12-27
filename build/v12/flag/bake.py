# Петля и сжатие: главные компоненты движения, 16 бит
import numpy as np,base64,json
FPS=20;OUT='/root/work/game/data/flag.b64.json';NX,NY=33,25;head=[];blob=b''
for f in('/tmp/fa.bin','/tmp/fb.bin'):
    A=np.fromfile(f,'f4').reshape(-1,49,65,3)[FPS*4:];S=A[:,::6,::8].reshape(len(A),-1);X=8;V=S[1:]-S[:-1]
    best=(1e9,)
    for a in range(X,len(S)-FPS*10,1):
        for L in range(FPS*10,min(FPS*15,len(S)-a-1)):
            b=a+L;e=((S[a]-S[b])**2).mean()+6*((V[a]-V[b])**2).mean()
            if e<best[0]:best=(e,a,L)
    e,a,L=best;C=A[a:a+L,::2,::2].copy()
    for k in range(X):  # конец плавно переходит в начало
        w=(k+1)/(X+1);w=w*w*(3-2*w);C[L-X+k]=A[a+L-X+k,::2,::2]*(1-w)+A[a-X+k,::2,::2]*w
    M=C.reshape(L,-1);mu=M.mean(0);U,s,Vt=np.linalg.svd(M-mu,full_matrices=False);K=56;co=U[:,:K]*s[:K];R=co@Vt[:K]+mu;err=np.linalg.norm((R-M).reshape(L,-1,3),axis=2)
    print(f,'кадров',L,'разрыв',e**.5,'ошибка средняя/макс',err.mean(),err.max())
    m0,m1,m2=abs(mu).max(),abs(co).max(0),abs(Vt[:K]).max(1);h=dict(L=L,K=K,mu=float(m0),c=[float(v) for v in m1*m2]);head.append(h)
    blob+=np.round(mu/m0*32767).astype('<i2').tobytes()+np.round(co/m1*32767).astype('<i2').tobytes()+np.round(Vt[:K]/m2[:,None]*127).astype('i1').tobytes()
    np.save(f.replace('.bin','.npy'),R.reshape(L,NY,NX,3).astype('f4'))
json.dump(dict(nx=NX,ny=NY,fps=FPS,s=head,d=base64.b64encode(blob).decode()),open(OUT,'w'),separators=(',',':'));print(len(blob)*4/3)
