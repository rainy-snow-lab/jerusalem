# out/clips_*.bin и people.json -> игра: python3 pack.py каталог_out каталог_игры
import sys,json,shutil,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../../v13');sys.path.insert(0,'/mnt/project-files/jerusalem-walk/build/v13');from pack import z,ALL
O,G=sys.argv[1]+'/',sys.argv[2]+'/people/'
for s in 'mf':
    b=open(O+f'clips_{s}.bin','rb').read();J=json.load(open(O+'people.json'));st=(len(J['joints'])*4+4)*2;assert len(b)==st*J['total']
    json.dump(z([(b,ALL+[(st,2,1),(st,2,0)])]),open(G+f'clips_{s}.z.json','w'),separators=(',',':'));print(s,os.path.getsize(G+f'clips_{s}.z.json'))
shutil.copy(O+'people.json',G)
