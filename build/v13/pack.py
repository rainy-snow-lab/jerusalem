# сжатие моделей: столбцы байтов, разности соседних записей, gzip. Формат: ["z", длина, [[байт, шаг, ширина, разность]...], base64]
import json,base64,zlib,numpy as np,sys,os
from concurrent.futures import ProcessPoolExecutor
G='/root/work/game/'
def gz(b):
    c=zlib.compressobj(9,zlib.DEFLATED,31);return c.compress(b)+c.flush()
def enc(b,s,w,d):
    a=np.frombuffer(b,np.uint8);n=len(a)//s
    r=a[:n*s].reshape(n,s)
    if w==2:
        v=r.copy().view('<u2').astype(np.int32)
        if d:v=np.diff(v,axis=0,prepend=0)
        v=(v&0xffff).astype(np.uint16);o=np.concatenate([np.concatenate([v[:,c]&255,v[:,c]>>8]) for c in range(v.shape[1])]).astype(np.uint8)
    else:
        v=r.astype(np.int16)
        if d:v=np.diff(v,axis=0,prepend=0)
        o=(v&255).astype(np.uint8).T.ravel()
    return o.tobytes()+a[n*s:].tobytes()
def dec(b,s,w,d):
    a=np.frombuffer(b,np.uint8);n=len(a)//s;t=a[n*s:]
    if w==2:
        k=a[:n*s].reshape(s//2,2,n).astype(np.uint32);v=(k[:,0]|k[:,1]<<8)
        if d:v=np.cumsum(v,axis=1)
        o=(v&0xffff).astype('<u2').T.tobytes()
    else:
        v=a[:n*s].reshape(s,n).astype(np.uint32)
        if d:v=np.cumsum(v,axis=1)
        o=(v&255).astype(np.uint8).T.tobytes()
    return o+t.tobytes()
def best(b,opts):
    r=[]
    for o in opts:
        e=enc(b,*o);assert dec(e,*o)==b;r.append((len(zlib.compress(e,6)),e,o))
    return min(r,key=lambda x:x[0])
ALL=[(1,1,0),(2,2,0),(2,2,1),(4,1,0),(4,1,1),(4,2,0),(4,2,1),(6,2,1),(6,2,0),(8,2,1),(8,2,0)]
def z(parts): # [(bytes, варианты)]
    P=[best(b,o) for b,o in parts];return ["z",sum(len(b) for b,_ in parts),[[len(b),*p[2]] for (b,_),p in zip(parts,P)],base64.b64encode(gz(b''.join(p[1] for p in P))).decode()]
def sections(b,L):
    o=0;r=[]
    for n in L:r.append((b[o:o+n],ALL));o+=n
    if o<len(b):r.append((b[o:],ALL))
    return r
pad=lambda n:(n+3)//4*4
def job(a):
    kind,f=a;src=G+f;j=json.load(open(src));n0=os.path.getsize(src)
    if kind=='av':
        A=[q for q in json.load(open(G+'people/people.json'))['avatars'] if f=='people/%s.b64.json'%q['id']];b=base64.b64decode(j)
        if A:
            q=A[0];v=q['nv'];L=[v*8,v*4,v*4,v*4,v*4,pad(q['i1']*2),pad(q['i2']*2),pad(q['i3']*2)];assert sum(L)==len(b),(f,sum(L),len(b))
        else:L=[]
        r=z(sections(b,L))
    elif kind=='txt':
        r=z([(open(src,'rb').read(),[(1,1,0)])])
    elif kind=='bin':r=z(sections(base64.b64decode(j),[]))
    else:
        r={k:(z([(base64.b64decode(v),ALL)]) if isinstance(v,str) and len(v)>999 else [z([(base64.b64decode(q),ALL)]) if isinstance(q,str) and len(q)>999 else q for q in v] if isinstance(v,list) else v) for k,v in j.items()}
    out=src.replace('.b64.json','.z.json') if '.b64.' in src else src.replace('.json','.z.json');json.dump(r,open(out,'w'),separators=(',',':'));return f,n0,os.path.getsize(out)
if __name__=='__main__':
    J=[('av','people/'+f) for f in os.listdir(G+'people') if f.endswith('.b64.json')]+[('obj','veh/'+f) for f in os.listdir(G+'veh') if f.endswith('.b64.json')]+[('bin','data/terrain.b64.json'),('bin','data/far.b64.json'),('obj','data/flag.b64.json'),('txt','data/city.json'),('txt','data/buildings.json')]
    with ProcessPoolExecutor(4) as p:R=list(p.map(job,J,chunksize=2))
    T={}
    for f,a,b in R:
        k=f.split('/')[0];t=T.setdefault(k,[0,0]);t[0]+=a;t[1]+=b
    print(T);print([r for r in R if r[1]>5e5 or 'clips' in r[0]])
