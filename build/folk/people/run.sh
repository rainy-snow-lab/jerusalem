# run.sh id,id...: по одному процессу на фигуру, потом общий people.json
cd /root/work/av/tools; echo "$1" | tr , '\n' | xargs -P4 -I{} sh -c 'OUTN=1 timeout 300 node av30.mjs {} > /tmp/l_{}.txt 2>&1 || echo FAIL {}; grep -v extra /tmp/l_{}.txt | grep -v цицит | cut -c1-260 | tail -4'
