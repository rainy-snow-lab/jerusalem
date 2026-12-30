# li.sh ПОРТ ПРЕФИКС : места и часы
P=$1;X=$2
while read -r n go t p; do echo "G.setTime('$t');await at({go:'$go',t:8,pitch:$p});G.post.reset();for(let i=0;i<30;i++)G.frame(.016,true);return pic()" | curl -s "localhost:$((P+1000))/run?f=${X}$n.jpg" --data-binary @- | grep -v '"pic","log":\[\]'; done <<'L'
jd jaffa day .06
jg jaffa gold .06
zm zion morning .03
dd dolorosa day .05
kd kotel day .08
kn kotel night .08
md mahane day .0
od olives day -.05
og olives gold -.05
L
W=$3;H=$4 python - $X $3 $4 <<'E2'
import sys
from PIL import Image
X,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
N=['jd','jg','zm','dd','kd','kn','md','od','og'];c=3 if W>H else 5
o=Image.new('RGB',(W*c,H*-(-len(N)//c)))
for i,n in enumerate(N):o.paste(Image.open(X+n+'.jpg').resize((W,H),3),(i%c*W,i//c*H))
o.save(X+'sheet.jpg',quality=90)
E2
