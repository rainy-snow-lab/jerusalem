cd /home/user/w; for p in $(pgrep -f "srv.mjs 8200"); do kill -9 $p; done; sleep 1; NOCAR=$1 nohup node srv.mjs 8200 > srv.log 2>&1 &
sleep 3; cd /home/user/w; timeout 90 bash -c 'until grep -qE "boot|rror" srv.log; do sleep 1; done'; head -c 400 srv.log
python3 -c "
import urllib.request,json
l=urllib.request.urlopen(urllib.request.Request('http://localhost:8200/log',b'x')).read().decode()
print([q for q in json.loads(l) if 'SIGN' in q or 'rror' in q or '[err' in q or 'CARS' in q])"
