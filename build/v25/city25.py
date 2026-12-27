# дописывает в data/city.z.json замкнутые дворовые стены (infill.json от infill.py)
import sys,json,base64,gzip;sys.path.insert(0,'/root/work/opt')
from pack import z,dec
f='/root/work/game/data/city.z.json';_,n,P,b=json.load(open(f));raw=gzip.decompress(base64.b64decode(b));o=b''
i=0
for l,s,w,d in P:o+=dec(raw[i:i+l],s,w,d);i+=l
c=json.loads(o);N=json.load(open('/tmp/infill.json'));print(len(c['infill']),len(N['infill']),len(N['posts']))
n0=c.get('infill0',len(c['infill']));c['infill']=c['infill'][:n0]+N['infill'][n0:];c['infill0']=n0;c['posts']=N['posts']
b=json.dumps(c,ensure_ascii=False,separators=(',',':')).encode();json.dump(z([(b,[(1,1,0)])]),open(f,'w'),separators=(',',':'))
