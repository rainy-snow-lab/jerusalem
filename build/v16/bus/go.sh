cd /tmp; python3 $1; cd /root/work/test; (P=8131 timeout 110 node shot.mjs /tmp/va.json /tmp/v_ 1200 700 > /tmp/va.log 2>&1 & P=8132 timeout 110 node shot.mjs /tmp/vb.json /tmp/v_ 1200 700 > /tmp/vb.log 2>&1 & wait); grep -h "shader\|err\|ERR\|ms$" /tmp/va.log /tmp/vb.log | cut -c1-600;  cd /tmp; python3 -c "
from PIL import Image
o=Image.new('RGB',(2000,1168))
for i,k in enumerate('abcd'):
  try:o.paste(Image.open(f'/tmp/v_{k}.jpg').resize((1000,584)),(i%2*1000,i//2*584))
  except Exception as e:print(e)
o.save('/tmp/v.jpg',quality=88)"
