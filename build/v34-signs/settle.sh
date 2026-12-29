cd /home/user/w/sg; python3 - <<'P'
import sys,json;sys.path.insert(0,'/home/user/w')
from run import ev
r=ev('const CAND='+open('cand.json').read()+',BC='+open('bcand.json').read()+';\n'+open('settle.js').read())
if r.startswith('ERR'): print(r);sys.exit()
j=json.loads(r);json.dump(j,open('set.json','w'));print(json.dumps(j['stat'],ensure_ascii=False));print(len(j['bans']))
P
