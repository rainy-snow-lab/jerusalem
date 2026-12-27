import json,sys;sys.path.insert(0,'/root/work/opt')
from pack import z
for k in('city','buildings'):
    json.dump(z([(open(f'/root/work/oc/out/{k}.json','rb').read(),[(1,1,0)])]),open(f'/root/work/game/data/{k}.z.json','w'),separators=(',',':'))
from pack import sections
import base64
json.dump(z(sections(base64.b64decode(json.load(open('/root/work/oc/out/terrain.b64.json'))),[])),open('/root/work/game/data/terrain.z.json','w'),separators=(',',':'))
