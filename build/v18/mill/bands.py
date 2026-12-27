import sys;from sat import *
import concurrent.futures as c
n='S2C_36SYA_20260424_0_L2A'
def one(b):
    a,t=rd(n,b);np.save(b+'.npy',a[0]);return b,a.shape,a.min(),np.percentile(a,[1,50,99]).tolist(),list(t)[:6]
def wide(b):
    y,m=2026,4
    with rasterio.open(f"https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/36/S/YA/{y}/{m}/{n}/{b}.tif") as f:
        a=f.read(1,out_shape=(1373,1373));np.save('w_'+b+'.npy',a);return b,f.bounds,f.shape
for r in c.ThreadPoolExecutor(8).map(lambda q:q[0](q[1]),[(one,b) for b in('B02','B03','B04','B08')]+[(wide,b) for b in('B02','B03','B04')]):print(r)
