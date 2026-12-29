"""Подключает кипу к js/people.js и обновляет размеры в js/files.js: python3 wire.py каталог_игры"""
import sys,re,os
G=sys.argv[1]+'/';f=G+'js/people.js';s=open(f).read()
def R(a,b):
    global s
    if b in s:return
    assert s.count(a)==1,(s.count(a),a[:80]);s=s.replace(a,b)
R("if(aM.x>9.5)return fract(","if(aM.x>10.5)return fract(fract(iA.w)*17.)<.5?a:vec3(0.);if(aM.x>9.5)return fract(")
R("vMt=vec2(aM.x>9.5?1.:aM.x,","vMt=vec2(aM.x>10.5?0.:aM.x>9.5?1.:aM.x,")
R("// пейсы (aM.x 10)","// кипа солдата (aM.x 11, build/v33-kippa): видна у того, чьё число подобрала kipT\n// пейсы (aM.x 10)")
R("/** Находит пейсы по","/** Солдат без берета и кипы (idf4) на площади у Стены Плача надевает кипу и дальше её не снимает. Число человека почти не меняется, поэтому и оттенок одежды прежний. */\nconst kipT = a => { if (a.av.id !== 'idf4') return a.t; if (a.x > 540 && a.z > -60 && a.z < 110) a.kip = true; return (Math.floor(a.t * 17) + (a.kip ? .25 : .75)) / 17 };\n/** Находит пейсы по")
R("a.tr === 1 ? a.t + 10 : a.t); L.M","a.tr === 1 ? kipT(a) + 10 : kipT(a)); L.M")
R("a.ph = R(); a.t = R(); a.x = T.x;","a.ph = R(); a.t = R(); a.kip = false; a.x = T.x;")
open(f,'w').write(s);f=G+'js/files.js';s=open(f).read()
for n in('people/idf2.z.json','people/idf4.z.json','people/idf4.webp','people/idf4_m.webp','people/people.json'):s,k=re.subn(r'(\["%s",)\d+'%re.escape(n),lambda m:m[1]+str(os.path.getsize(G+n)),s);print(n,k)
open(f,'w').write(s)
