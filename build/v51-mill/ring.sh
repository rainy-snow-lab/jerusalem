#!/bin/bash
# ring.sh префикс
i=0; for a in "14 3 22" "-22 3 14" "-16 4 -20" "18 4 -16"; do set -- $1 $a; ./look.sh $1_r$i $2 $3 $4 0 8 0 >/dev/null; i=$((i+1)); done
./look.sh $1_c0 -9 16 3 0 14.8 0 >/dev/null; ./look.sh $1_c1 8 16.5 -3 0 15 0 >/dev/null; ./look.sh $1_c2 1 14 -9 0 14.5 0 >/dev/null; ./look.sh $1_c3 5 11.2 8 0 13.6 0 >/dev/null; ./look.sh $1_d0 -4.2 2.0 8.6 -1.9 2.5 3.8 >/dev/null
python3 -I -c "
from PIL import Image
S=Image.new('RGB',(3000,2250))
for k,n in enumerate('r0 r1 r2 r3 c0 c1 c2 c3 d0'.split()): S.paste(Image.open('/tmp/w/o_$1_'+n+'.jpg'),(k%3*1000,k//3*750))
S.resize((2000,1500)).save('/tmp/w/sheet_$1.jpg',quality=88)"
