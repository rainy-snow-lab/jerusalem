# движения людей: out/clips_*.bin и список движений -> game/people
import sys,json,shutil,os
sys.path.insert(0,'/root/work/opt');from pack import z,ALL
O='/root/work/av/out/';G='/root/work/game/people/'
for s in 'mf':
    b=open(O+f'clips_{s}.bin','rb').read();J=json.load(open(O+'people.json'));st=(len(J['joints'])*4+4)*2;assert len(b)==st*J['total']
    json.dump(z([(b,ALL+[(st,2,1),(st,2,0)])]),open(G+f'clips_{s}.z.json','w'),separators=(',',':'));print(s,os.path.getsize(G+f'clips_{s}.z.json'))
shutil.copy(O+'people.json',G)
