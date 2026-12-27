# обычный вид и вид с изнанкой: two.sh споты
bash /root/work/test/pair.sh "$@"; cp /tmp/pair.jpg /tmp/pa.jpg; sed 's#ROOT=/root/work/gb#ROOT=/root/work/game#' /root/work/test/pair.sh > /tmp/pair0.sh; bash /tmp/pair0.sh "$@"; python3 -c "
from PIL import Image
a=Image.open('/tmp/pa.jpg');b=Image.open('/tmp/pair.jpg');o=Image.new('RGB',(a.width,a.height*2));o.paste(b,(0,0));o.paste(a,(0,a.height));o.save('/tmp/two.jpg')"
