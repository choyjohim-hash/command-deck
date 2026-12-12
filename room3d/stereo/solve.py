"""Triangulate corresponding pixels in a vertically stacked synthetic stereo plate.
The baseline and focal length are illustrative. Never rectify or resample the source."""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import uniform_filter, median_filter
root=Path(__file__).parent
im=np.asarray(Image.open(root/'pair.png').convert('RGB'))
a,b=np.split(im.astype(np.float32).mean(2),2)
h,w=a.shape
# Matching via normalized cross-correlation. Both endpoints must choose one another.
def stats(x):
    avg=uniform_filter(x,17)
    return avg,np.sqrt(np.maximum(1.,uniform_filter(x*x,17)-avg*avg))
ma,sa=stats(a)
mb,sb=stats(b)
l,r=[np.zeros((h,w),np.float32) for _ in range(2)]
dl,dr=[np.zeros((h,w),np.int16) for _ in range(2)]
# Search small vertical offsets directly on the original pixel grids.
vl,vr=[np.zeros((h,w),np.int16) for _ in range(2)]
for v in [0,-2,-4,-6,-8,2,4,6,8]:
 for d in range(12,121):
    ys=slice(max(0,-v),min(h,h-v))
    yt=slice(max(0,v),min(h,h+v))
    sc=(uniform_filter(a[ys,d:]*b[yt,:-d],17)-ma[ys,d:]*mb[yt,:-d])/(sa[ys,d:]*sb[yt,:-d])
    sc[:,:6]=sc[:,-6:]=0
    for best,dx,dy in [(l[ys,d:],dl[ys,d:],vl[ys,d:]),(r[yt,:-d],dr[yt,:-d],vr[yt,:-d])]:
        dy[sc>best]=v
        dx[sc>best]=d
        np.maximum(best,sc,out=best)
y,x=np.indices(a.shape)
ok=(sa>3)&(l>.86)&(np.abs(dl-dr[y+vl,x-dl])<=1)&(np.abs(vl-vr[y+vl,x-dl])<=2)&(np.abs(dl-median_filter(dl,5))<=2)&(y>7)&(y<h-8)
y,x=np.nonzero(ok)
d=dl[y,x]
print('Retained',len(x), 'of',a.size,'pixels')
for label,x0,x1,y0,y1 in [('sign',260,452,234,270),('console',550,1110,290,361),('chair',669,827,399,615)]:
    v=d[(x>x0)&(x<x1)&(y>y0)&(y<y1)]
    print(label,len(v),np.median(v) if v.size else '-')
# Save XYZ and original left RGB colours without image projection in the viewer.
f=790.
z=f*.20/d
pts=np.column_stack([(x-w/2)*z/f,(h/2-y)*z/f,-z,im[y,x],np.full(len(x),255)])
out=root.parents[1]/'dist'/'deck-world'/'stereo'
out.mkdir(exist_ok=True)
buf=np.empty(len(x),dtype=[('xyz','<f4',3),('rgba','u1',4)])
buf['xyz']=pts[:,:3]
buf['rgba']=pts[:,3:]
buf.tofile(out/'matched.bin')

