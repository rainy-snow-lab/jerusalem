P=$1;X=$2
while read -r n x z a ; do
echo "await at({x:$x,z:$z,t:2});const y=G.gy($x,$z);const [p,t]=$a;p[1]+=y;t[1]+=y;return pic({at:p,to:t})" | curl -s "localhost:$((P+1000))/run?f=${X}$n.jpg" --data-binary @-
done
