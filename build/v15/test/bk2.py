import json
exec(open('/tmp/bk.py').read().split("json.dump([")[0].replace("len(sys.argv)<2","False").replace("eval(sys.argv[1])","None"))
def T(n,ids,mob=0):
    global D
    D=[(i,'pray',.2+.1*k,.45) for k,i in enumerate(ids)];s=S(n,(0,1.55,2.3));return s
A=[T('0',['rabbi1','rabbi3','haredi2','haredi3','dati1']),T('1',['dati3','idf2','idf4','kid1','mom2']),T('2',['mom3','fem2','girl1','girl2','girl3'])]
json.dump(A,open('/tmp/bk2.json','w'))
json.dump([dict(n='k%d'%i,go='kotel',x=618.6,z=-9,yaw=y,t=3) for i,y in enumerate((-1.2,-2.3))]+[dict(n='k2',go='kotel',x=622.5,z=20,yaw=-1.0,t=3)],open('/tmp/bk3.json','w'))
