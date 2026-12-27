import json,base64,sys;sys.path.insert(0,'/mnt/project-files/jerusalem-walk/build/v13');import pack,os
d=json.load(open('walk.json'));json.dump(pack.z([(base64.b64decode(d['b']),[(1,1,0),(319,1,0)][:1])]),open('/root/work/game/data/walk.z.json','w'),separators=(',',':'));print(d['n'],d['c'],os.path.getsize('/root/work/game/data/walk.z.json'))
