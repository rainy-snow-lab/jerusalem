import re,json,sys
t=open('/home/user/w/game/js/signart.js').read();g=lambda n:json.loads(re.search(n+r' = (\[.*?\]);\n',t,16).group(1))
P,B,S,R=g('POSTS'),g('BOARDS'),g('STOPS'),g('ROWS')
if __name__=='__main__':
    for k in sys.argv[1:]: print(k,[(p[0],p[1],p[2],p[3]) for p in P if k in p[3].split()][:3])
