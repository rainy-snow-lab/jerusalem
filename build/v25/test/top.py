import json,glob,sys,collections
sys.path.insert(0,'/root/work/test')
H=[];T=[]
for f in sorted(glob.glob('/tmp/b[ABCD].*.json')):
    r=json.load(open(f));print(f,r['done'],r['of']);H+=r['h'];T+=r['t']
n=int(sys.argv[1]) if len(sys.argv)>1 else 25
def merge(L,k):
    L=sorted(L,key=lambda h:-h['best']);O=[]
    for h in L:
        for o in O:
            if abs(o['x']-h['x'])<k and abs(o['z']-h['z'])<k:o['c']+=1;break
        else:h['c']=1;O.append(h)
    return O
print('изнанка вертикальная');
for h in merge([h for h in H if not h.get('hor') and h['best']>=12],12)[:n]:print(h['best'],'x%d'%h['c'],(h['x'],h['z']),h['y'],h['at'],list(h['ids'])[:2])
print('изнанка гориз')
for h in merge([h for h in H if h.get('hor') and h['best']>=25],12)[:n//2]:print(h['best'],'x%d'%h['c'],(h['x'],h['z']),h['y'],h['at'])
print('тонкие')
for h in merge([h for h in T if h['best']>=.5],8)[:n]:print(h['best'],'x%d'%h['c'],(h['x'],h['z']),h['y'],h['th'],h['at'])
