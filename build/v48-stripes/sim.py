import subprocess
s=open('jer-roofs/docs/js/post.js',encoding='utf8',newline='').read();old=subprocess.run(['git','-C','jer-roofs','show','HEAD:docs/js/post.js'],capture_output=True).stdout.decode('utf8')
# чтение глубины в проходе затенения: крошечная ошибка координаты, своя для каждого чтения (0.004 точки)
a="float Z(vec2 u){float n=texture2D(d,u).r*2.-1.;return pm[3][2]/(n+pm[2][2]);}\n  vec3 P"
b="float Z(vec2 u){vec2 e=fract(sin(floor(u/px*2.+.25)*vec2(12.9,78.2))*437.)-.5;float n=texture2D(d,u+e*px*.004).r*2.-1.;return pm[3][2]/(n+pm[2][2]);}\n  vec3 P"
for d,t in (('simo',old),('simn',s)):
    assert t.count(a)==1;open(d+'/js/post.js','w',encoding='utf8',newline='').write(t.replace(a,b))
