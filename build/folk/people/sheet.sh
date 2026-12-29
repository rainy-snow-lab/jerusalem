# sheet.sh out ids angles extra cw ch
cd /root/work/av/tools; node -e "" ; cd ../view; I=$2; A=${3:-0,40,180}; timeout 100 node v.mjs $1 ${5:-330} ${6:-560} ${7:-$(( $(echo $I|tr , '\n'|wc -l)*$(echo $A|tr , '\n'|wc -l)/2 ))} "'$I'.split(',').flatMap(id=>[$A].map(a=>({id,a,${4:-full:1}})))"
