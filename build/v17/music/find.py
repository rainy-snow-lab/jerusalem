import json,re,multiprocessing as mp
D=[e['abc notation'] for e in json.load(open('irish.json'))]
T={'C':0,'G':1,'D':2,'A':3,'E':4,'B':5,'F':-1};N=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def pc(a):
    body=re.sub(r'"[^"]*"|\{[^}]*\}|![^!]*!|\[[A-Z]:[^\]]*\]','','\n'.join(l for l in a.split('\n') if not re.match(r'^[A-Za-z]:|^%',l)));o=[]
    ks=re.search(r'K:\s*([A-G])([#b]?)\s*(\w*)',a);sh=0
    if ks:
        sh=T[ks[1]]+(7 if ks[2]=='#' else -7 if ks[2]=='b' else 0);sh+={'m':-3,'min':-3,'aeo':-3,'dor':-2,'phr':-4,'mix':-1,'lyd':1}.get(ks[3].lower()[:3],0)
    acc={'FCGDAEB'[i] if sh>0 else 'BEADGCF'[i]:1 if sh>0 else -1 for i in range(min(7,abs(sh)))};bar={}
    for m in re.finditer(r"([_^=]*)([A-Ga-g])([,']*)|(\|)",body):
        if m[4]:bar={};continue
        n=m[2].upper()
        if m[1]:bar[n]=m[1].count('^')-m[1].count('_')
        v=N[n]+(12 if m[2].islower() else 0)+12*m[3].count("'")-12*m[3].count(',')+bar.get(n,acc.get(n,0))
        if not o or o[-1]!=v:o.append(v)
    return o
def s(q):
    o=[]
    for a in q:
        if not o or o[-1]!=a:o.append(a)
    return ','.join(str(b-a) for a,b in zip(o,o[1:]))+','
Q={k:s(v) for k,v in {'hava':[4,8,5,4,8,11,9,8,9,12,11,9],'heveynu':[4,9,12,16,14,12],'heveynu2':[-1,4,7,11,9,7],'pripet':[9,2,9,8,9,11,9],'artza':[9,7,9,5,4,2],'hatikva':[2,4,5,7,9,10,9,10,14,9],'galigali':[4,7,11,4,7,11],'mantov':[0,5,9,12,9,5,9]}.items()}
def go(a):
    try:v=','+s(pc(a))
    except Exception:return []
    return [(k,v.find(','+q),a) for k,q in Q.items() if ','+q in v]
if __name__=='__main__':
    with mp.Pool(4) as p:R=[r for l in p.imap_unordered(go,D,2000) for r in l]
    import collections;c=collections.Counter(r[0] for r in R);print(c)
    for k in Q:
        if k=='mantov':continue
        for r in sorted([r for r in R if r[0]==k],key=lambda r:r[1])[:4]:print('##',k,r[1]);print(r[2][:900])
