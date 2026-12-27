cd /root/work/av/view; timeout 100 node v.mjs a.jpg ${3:-230} ${4:-560} ${2:-9} "'$1'.split(',').flatMap(id=>[${5:-0,45,180}].map(a=>({id,a,full:1${6:+,$6}})))"
