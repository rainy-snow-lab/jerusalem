cd /root/work/bus/gen && node mesh.mjs && cd /root/work/game && python3 - <<'P'
import sys,os;sys.path.insert(0,'/root/work/opt');import pack
for k in('bus','bus2a','bus2b'):pack.job(('obj','veh/%s.b64.json'%k));os.remove('veh/%s.b64.json'%k)
P
