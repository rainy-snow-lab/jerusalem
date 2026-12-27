import sys;sys.path.insert(0,'/root/work/scripts')
from geo import *
import rasterio,numpy as np
from rasterio.windows import from_bounds
from scipy import ndimage as N
f=rasterio.open('/root/work/dem/cop.tif')
a=xy(0,0)
def win(x0,z0,x1,z1):
    lo0,la1=ll(x0,z0);lo1,la0=ll(x1,z1)
    w=from_bounds(lo0,la0,lo1,la1,f.transform).round_offsets().round_lengths()
    return f.read(1,window=w),f.window_transform(w)
if __name__=='__main__':
    A,T=win(-2000,-1600,1400,1200);print(A.shape)
    op=N.gaussian_filter(N.grey_opening(A,size=(4,4)),1.0)
    def at(M,x,z):
        lo,la=ll(x,z);c,r=~T*(lo,la);return N.map_coordinates(M,[[r-.5],[c-.5]],order=1)[0]
    for n,x,z in [('mahane yehuda',-1450,-1010),('davidka',-1200,-900),('jaffa center',-880,-680),('zion sq',-770,-580),('city hall',-330,-310),('jaffa gate',-20,0),('david st mid',150,-5),('david/cardo',310,-10),('chain st',500,-30),('kotel plaza',600,20),('kotel plaza far',560,60),('dome rock',735,-150),('esplanade s',760,0),('damascus gate',240,-540),('windmill',-341,554),('sultan pool',-180,560),('king david',-480,280),('olives',1700,-200)]:
        try: print(n,round(at(A,x,z),1),round(at(op,x,z),1))
        except Exception as e: print(n,e)
