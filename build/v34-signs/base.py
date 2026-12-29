import json,zlib,base64,math,gzip
G='/home/user/w/game/'
LON0,LAT0=35.2278,31.7767; KX=111320*math.cos(math.radians(LAT0))*1.00112; KY=110870
xy=lambda lo,la:((lo-LON0)*KX,-(la-LAT0)*KY); ll=lambda x,z:(x/KX+LON0,-z/KY+LAT0)
def jz(f):
    p=json.load(open(G+f)); assert all(q[1]==1 for q in p[2]); return json.loads(gzip.decompress(base64.b64decode(p[3])))
