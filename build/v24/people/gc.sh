# g.sh dist y ids rots
cd /root/work/test; for c in photo snap cam phone; do python3 /tmp/tz.py /tmp/z_$c.json $3 $c .1 $1 $2 $4 .55; done
for pr in "photo snap" "cam phone"; do i=8150; for c in $pr; do (P=$i timeout 105 node shot.mjs /tmp/z_$c.json /tmp/G_${c}_ 1000 600 | grep -iE "err|warn")& i=$((i+1)); done; wait; done
python3 -c "
from PIL import Image
R=len('$4'.split(','))
o=Image.new('RGB',(2000,1200))
for r in range(R):
  for i,f in enumerate(['photo','snap','cam','phone']):o.paste(Image.open(f'/tmp/G_{f}_z{r}.jpg'),(i%2*1000,i//2*600))
  o.save(f'/tmp/G{r}.jpg')"
