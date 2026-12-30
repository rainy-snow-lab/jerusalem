# lids.sh x z префикс время высота : все рисунки на одном месте
echo "G.setTime('$4');await at({x:$1,z:$2,t:2});let b=null;for(const q of G.D.lids){const d=Math.hypot(q[0]-($1),q[1]-($2));if(!b||d<b[0])b=[d,q]}window.lq=b[1];G.scene.traverse(o=>{const a=o.geometry?.attributes?.la;if(!a)return;for(let i=0;i<a.count;i+=16)if(Math.hypot((o.geometry.attributes.position.getX(i)+o.geometry.attributes.position.getX(i+15))/2-lq[0],(o.geometry.attributes.position.getZ(i)+o.geometry.attributes.position.getZ(i+15))/2-lq[1])<.05)window.la=[a,i]});return [b[0],lq]" | ./ev 9400 run
for t in "0 2" "1 0" "2 0" "3 2" "4 0" "5 0" "6 0" "7 1"; do set -- $1 $2 $3 $4 $5 $t; echo "const [a,i]=la;for(let k=i;k<i+16;k++){a.setX(k,$6);a.setY(k,$7);a.setW(k,Math.PI*2-.2)}a.needsUpdate=true;const y=G.gy(lq[0],lq[1]);return pic({at:[lq[0]+.15,y+($5),lq[1]+${8:-.95}],to:[lq[0],y,lq[1]+.05]})" | ./ev 9400 run $3$6.jpg | grep -v '"pic","log":\[\]'; done
python3 - $3 <<'P'
import sys
from PIL import Image
o=Image.new('RGB',(1920,960))
for i in range(8):o.paste(Image.open(f'{sys.argv[1]}{i}.jpg').crop((240,0,860,620)).resize((480,480),3),(i%4*480,i//4*480))
o.save(sys.argv[1]+'sheet.jpg',quality=92)
P
