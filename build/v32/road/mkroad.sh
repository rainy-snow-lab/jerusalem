# делает копию игры, которая запоминает имена предметов (window.PUT)
cd /home/user/w; rm -rf rgame; mkdir rgame; for f in game/*; do [ $f = game/js ] || ln -s ../$f rgame/; done; cp -r game/js rgame/js
python3 - <<'P'
import re
s=open('rgame/js/street.js').read()
m=re.search(r"(?:const |, |function )put\b.{0,160}",s);print(m.group(0))
s=re.sub(r"\bput\(((?:pk\(\w+\))|(?:\w+))(?=, *[A-Za-z(])",lambda m:f"put(NM_('{m.group(1)}',{m.group(1)})",s)
s=s.replace("c.it.push([t, x, gy(x, z), z, a, c1, c2, s, cl])","c.it.push([t, x, gy(x, z), z, a, c1, c2, s, cl])")
s="globalThis.PUT=[];const NM_=(n,t)=>{globalThis.LAST=n;return t};\n"+s
open('rgame/js/street.js','w').write(s)
f=open('rgame/js/fill.js').read()
f=f.replace("for (const [t, x, z, a, s] of F.items) {","for (const [t, x, z, a, s] of F.items) { globalThis.PUT.push(['f-'+t,x,z]);",1);open('rgame/js/fill.js','w').write(f)
P
python3 - <<'P'
p='rgame/js/street.js';s=open(p).read()
a="g(x, z).it.push([t, x, gy(x, z), z, a, c1, c2, s, cl]);";assert s.count(a)==1
s=s.replace(a,"globalThis.PUT.push([globalThis.LAST,x,z]); globalThis.LAST='?'; g(x, z).it.push([t, x, gy(x, z), z, a, c1, c2, s, cl]);");open(p,'w').write(s)
P
