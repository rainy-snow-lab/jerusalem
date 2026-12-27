# упаковка людей: out/*.bin -> game/people/*.z.json, картинки; python3 pack15.py [id,...]
import sys,json,shutil,os
sys.path.insert(0,'/root/work/opt');from pack import z,sections,pad
O='/root/work/av/out/';G='/root/work/game/people/';J=json.load(open(O+'people.json'));ids=sys.argv[1].split(',') if len(sys.argv)>1 else [a['id'] for a in J['avatars']]
from concurrent.futures import ThreadPoolExecutor,ProcessPoolExecutor
def job(q):
    b=open(O+q['id']+'.bin','rb').read();v=q['nv'];L=[v*8,v*4,v*4,v*4,v*4,pad(q['i1']*2),pad(q['i2']*2),pad(q['i3']*2)];assert sum(L)==len(b),q['id']
    json.dump(z(sections(b,L)),open(G+q['id']+'.z.json','w'),separators=(',',':'))
    for s in('','_m','_n'):shutil.copy(O+q['id']+s+'.webp',G)
    return os.path.getsize(G+q['id']+'.z.json')
if __name__=='__main__':
    with ProcessPoolExecutor(4) as p:R=list(p.map(job,[a for a in J['avatars'] if a['id'] in ids]))
    shutil.copy(O+'people.json',G);print(len(R),sum(R)/1e6,max(R)/1e3)
