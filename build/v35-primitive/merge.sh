#!/bin/bash
# сливает свежую общую папку в рабочую копию: base/js (как было) + мои правки + чужие правки
S=/mnt/project-files/jerusalem-walk/game; cd /root/w; rm -rf new; cp -r $S/ new || exit 1
for f in new/js/*.js; do b=$(basename $f)
 if [ ! -f base/js/$b ]; then [ -f game/js/$b ] && cmp -s $f game/js/$b || { echo "новый $b"; cp $f game/js/$b; }; cp $f base/js/$b; continue; fi
 cmp -s $f base/js/$b && continue
 if cmp -s game/js/$b base/js/$b; then cp $f game/js/$b; echo "взят $b"; else git merge-file -p game/js/$b base/js/$b $f > /tmp/m.js; r=$?; echo "слит $b конфликтов $r"; [ $r = 0 ] && cp /tmp/m.js game/js/$b || cp /tmp/m.js /tmp/conf_$b; fi
 [ "${r:-0}" = 0 ] && cp $f base/js/$b; r=0; done
(cd new; find . -type f ! -path "./js/*" | while read f; do cmp -s "$f" "/root/w/game/$f" || { mkdir -p "$(dirname /root/w/game/$f)"; cp "$f" "/root/w/game/$f"; echo "данные $f"; }; done)
