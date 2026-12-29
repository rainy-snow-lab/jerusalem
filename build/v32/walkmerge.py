# walk.json (build/v27/walk/walk.js) -> data/walk.z.json, но только вокруг Батей-Махсе
import json,base64,gzip,sys,numpy as np;sys.path.insert(0,'/mnt/project-files/jerusalem-walk/build/v13');import pack
p=sys.argv[2]+'/data/walk.z.json';_,N,P,b=json.load(open(p));raw=gzip.decompress(base64.b64decode(b));o=b'';i=0
for q in P: o+=pack.dec(raw[i:i+q[0]],*q[1:]);i+=q[0]
W=2550;f=lambda b:np.unpackbits(np.frombuffer(b,np.uint8),bitorder='little')
a=f(o)[:W*1850].reshape(1850,W).copy();n=f(base64.b64decode(json.load(open(sys.argv[1]))['b']))[:W*1850].reshape(1850,W)
print('всего отличий',(a!=n).sum());s=np.s_[232+1120:285+1120,400+1560:465+1560];print('в площади было',a[s].sum(),'стало',n[s].sum());a[s]=n[s]
r=np.packbits(a.ravel(),bitorder='little').tobytes();r+=o[len(r):];json.dump(pack.z([(r,[(1,1,0)])]),open(p,'w'),separators=(',',':'))
