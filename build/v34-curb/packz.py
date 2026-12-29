import sys,json;sys.dont_write_bytecode=True;sys.path.insert(0,'/mnt/project-files/jerusalem-walk/build/v13')
import pack
json.dump(pack.z([(open('/root/w/curb.json','rb').read(),[(1,1,0)])]),open('/root/w/game/data/curb.z.json','w'),separators=(',',':'))
