import json,base64,zlib,sys;sys.path.insert(0,'/mnt/project-files/jerusalem-walk/build/v13');import pack
def unz(z):
    b=zlib.decompress(base64.b64decode(z[3]),31);o=0;r=b''
    for n,s,w,d in z[2]:r+=pack.dec(b[o:o+n],s,w,d);o+=n
    return r
P='/mnt/project-files/jerusalem-walk/game/data/';S='/mnt/project-files/jerusalem-walk/build/v14/src/'
for f in('city','buildings'):print(f,json.loads(unz(json.load(open(P+f+'.z.json'))))==json.load(open(S+f+'.json')))
print('terr',unz(json.load(open(P+'terrain.z.json')))==base64.b64decode(json.load(open(S+'terrain.b64.json'))))
