cd /root/work/tram && node mesh.mjs && cd /root/work/game && python3 - <<'P'
import sys,os;sys.path.insert(0,'/root/work/opt');import pack
for k in('tram_a','tram_b','tram_c','tram_j'):pack.job(('obj','veh/%s.b64.json'%k));os.remove('veh/%s.b64.json'%k)
P
ls -la veh/tram_*
