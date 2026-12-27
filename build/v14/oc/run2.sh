# run2.sh <prefix> <listbase> W H : два процесса
for k in 0 1; do (cd /root/work/test; P=$((8300+k)) timeout ${TO:-560} node shot.mjs /root/work/oc/$2$k.json /root/work/oc/$1 ${3:-560} ${4:-360} > /root/work/oc/$1$k.log 2>&1) & done; wait
