#!/bin/sh
# run.sh [секунд]: четыре самых больших кафе, по одному процессу на место (по два сразу)
for i in "0 1" "2 3"; do for k in $i; do ONLY=$k node "$(dirname "$0")/${S:-stuck}.mjs" "${1:-40}" 4 > /tmp/st$TAG$k.txt & done; wait; done; cat /tmp/st$TAG?.txt
