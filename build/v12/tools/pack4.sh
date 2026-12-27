cd ~/work/av/tools; timeout 100 node av.mjs $1 2>&1 | grep -v "^joints\|stride" | grep "extra\|rror" | cut -c1-90
cd ../out;python3 - <<'P'
import base64,json,os
for f in os.listdir('.'):
    if f.endswith('.bin'): json.dump(base64.b64encode(open(f,'rb').read()).decode(),open(f[:-4]+'.b64.json','w'));os.remove(f)
P
cp *.b64.json people.json *.webp ~/work/game/people/
