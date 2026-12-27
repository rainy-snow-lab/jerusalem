# run1.sh имя порт часть шаг: повторяет с места остановки
cd /root/work/test; k=0; sk=0
while [ $k -lt 6 ]; do SK=$sk P=$2 node back.mjs /tmp/$1.$k.json $4 $3 5000 >> /tmp/$1.log 2>&1 && break
 sk=$(python3 -c "import json;print(json.load(open('/tmp/$1.$k.json'))['done']+1)" 2>/dev/null || echo $sk); k=$((k+1)); sleep 3; done; echo КОНЕЦ >> /tmp/$1.log
