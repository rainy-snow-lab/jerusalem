"""Чтение и запись моделей людей прямо из каталога игры (people/<id>.z.json)."""
import json,base64,zlib,sys,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../v13')
import pack
def unz(f):
    _,n,S,b=json.load(open(f));raw=zlib.decompress(base64.b64decode(b),31);o=0;r=b''
    for l,*k in S:r+=pack.dec(raw[o:o+l],*k);o+=l
    assert len(r)==n;return r
def load(a,G):
    b=unz(G+'/people/%s.z.json'%a['id']);v=a['nv'];o=0;R=[]
    for t,n,w in(('<i2',v*4,4),('i1',v*4,4),('<u2',v*2,2),('u1',v*4,4),('u1',v*4,4),('<u2',a['i1'],0),('<u2',a['i2'],0),('<u2',a['i3'],0)):
        q=np.frombuffer(b,t,n,o).copy();o+=pack.pad(q.nbytes);R.append(q.reshape(-1,w) if w else q)
    assert o==len(b);return R
def save(a,d,G):
    a['nv']=len(d[0]);assert a['nv']<65536
    for k in(1,2,3):a['i%d'%k]=len(d[4+k])
    P=[]
    for t,x in zip(('<i2','i1','<u2','u1','u1','<u2','<u2','<u2'),d):
        q=np.ascontiguousarray(x).astype(t).tobytes();P.append((q+b'\0'*(-len(q)%4),pack.ALL))
    json.dump(pack.z(P),open(G+'/people/%s.z.json'%a['id'],'w'),separators=(',',':'))
def joints(M,a):
    """Место каждой кости в позе модели."""
    def q2m(q):
        x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    W=[]
    for i,(r,q) in enumerate(zip(a['rest'],a['restq'])):
        m=np.eye(4);m[:3,:3]=q2m(q)*r[3];m[:3,3]=r[:3];p=M['parents'][i];W.append(m if p<0 else W[p]@m)
    return {n:W[i][:3,3] for i,n in enumerate(M['joints'])}
