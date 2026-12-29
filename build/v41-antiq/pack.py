import json,base64,sys,os
sys.path.insert(0,'/mnt/project-files/jerusalem-walk/build/v13');import pack
o='/home/user/w/game/data/walk.z.json';d=json.load(open('/home/user/w/wk/walk.json'));old=os.path.getsize(o)
json.dump(pack.z([(base64.b64decode(d['b']),[(1,1,0)])]),open(o,'w'),separators=(',',':'));print(d['n'],d['c'],old,os.path.getsize(o))
