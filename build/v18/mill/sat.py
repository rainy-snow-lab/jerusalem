import rasterio,numpy as np,sys,os
from rasterio.windows import from_bounds
from math import *
class _T:
    def transform(self,lon,lat):
        a,f,k0=6378137.0,1/298.257223563,.9996;e2=f*(2-f);ep=e2/(1-e2);p=radians(lat);l=radians(lon-33)
        N=a/sqrt(1-e2*sin(p)**2);T=tan(p)**2;C=ep*cos(p)**2;A=l*cos(p)
        M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*sin(2*p)+(15*e2**2/256+45*e2**3/1024)*sin(4*p)-(35*e2**3/3072)*sin(6*p))
        return (k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120)+500000,k0*(M+N*tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720)))
os.environ['AWS_NO_SIGN_REQUEST']='YES'
from PIL import Image
T=_T()
lo0,lo1,la0,la1=35.2278-7300/94740,35.2278+7300/94740,31.7767-7300/110870,31.7767+7300/110870
xs,ys=zip(*[T.transform(a,b) for a in(lo0,lo1) for b in(la0,la1)])
B=(min(xs),min(ys),max(xs),max(ys))
def rd(n,b):
    y,m=int(n.split('_')[2][:4]),int(n.split('_')[2][4:6])
    u=f"https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/36/S/YA/{y}/{m}/{n}/{b}.tif"
    with rasterio.open(u) as f:
        w=from_bounds(*B,f.transform).round_offsets().round_lengths();return f.read(window=w),f.window_transform(w)
if __name__=='__main__':
    for n in sys.argv[1:]:
        try:
            a,t=rd(n,'TCI');im=Image.fromarray(a.transpose(1,2,0));im.save(n+'.png');print(n,a.shape,a.mean())
        except Exception as e:print(n,str(e)[:150])
