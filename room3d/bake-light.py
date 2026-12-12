"""Offline scene bake. Run after node bake-scene.mjs <triangles> with same input path."""
import gzip,sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter, maximum_filter
from numba import njit,prange
from PIL import Image

# Units are metres. Storage is ordered z,y,x for a WebGL 3D texture.
@njit
def raster(tris,vox,ground):
    for tri in tris:
        a,b,c=tri
        if not np.all(np.isfinite(tri)):continue
        n=max(1,int(max(np.linalg.norm(a-b),np.linalg.norm(a-c),np.linalg.norm(b-c))*55)+1)
        if n>3600:continue
        for i in range(n+1):
            for j in range(n+1-i):
                x=a[0]+(b[0]-a[0])*i/n+(c[0]-a[0])*j/n+21
                y=a[1]+(b[1]-a[1])*i/n+(c[1]-a[1])*j/n
                z=a[2]+(b[2]-a[2])*i/n+(c[2]-a[2])*j/n+28
                if 0<=x<42 and 0<=z<48 and -2<=y<6:
                    vox[int(z*10),int((y+2)*10),int(x*10)]=1
                    if .065<y<2.8:
                        k=0 if y<.21 else (1 if y<.68 else 2)
                        ground[k,int(z*48),int(x*48)]=1

@njit(parallel=True)
def visibility(vox,near,rays):
    out=np.full(vox.shape,255,np.uint8)
    for z in prange(2,vox.shape[0]-2):
        for y in range(2,vox.shape[1]-2):
            for x in range(2,vox.shape[2]-2):
                if not near[z,y,x]:continue
                blocked=0.
                for ray in rays:
                    for i in range(len(ray)):
                        dx,dy,dz=ray[i]
                        if not (0<=x+dx<vox.shape[2] and 0<=y+dy<vox.shape[1] and 0<=z+dz<vox.shape[0]):break
                        if vox[z+dz,y+dy,x+dx]:
                            blocked+=1/(1+.14*i)
                            break
                # Allow for the occluding surface itself behind a probe.
                out[z,y,x]=int(255*min(1,max(.18,1.30-1.42*blocked/len(rays))))
    return out

vox=np.zeros((480,80,420),np.uint8)
ground=np.zeros((3,2304,2016),np.uint8)
raster(np.fromfile(sys.argv[1],np.float32).reshape(-1,3,3),vox,ground)
print('Occupied cells',vox.sum(),flush=True)
root=Path(__file__).resolve().parents[1]/'dist'/'materials'
shade=0
for layer,sigma,w in zip(ground,[2,6,14],[.55,.33,.27]):
    shade+=gaussian_filter(maximum_filter(layer,3).astype(np.float32),sigma)*w
Image.fromarray(np.uint8(255*np.clip(1-shade,.12,1))).save(root/'floor-transfer.png',optimize=True)
i=np.arange(48)
v=1-2*(i+.5)/len(i)
r=np.sqrt(1-v*v)
dirs=np.stack([np.sin(i*2.399963)*r,v,np.cos(i*2.399963)*r],axis=-1)
rays=np.rint(dirs[:,None,:]*np.arange(1,15)[None,:,None]).astype(np.int32)
ao=visibility(vox,maximum_filter(vox,9),rays)
ao=gaussian_filter(ao,.62)
with gzip.GzipFile(root/'campus-visibility.gz','wb',mtime=0) as f:
    f.write(((ao//4)*4+3).tobytes())
