"""One diffuse bounce from the campus light list and opaque world-space triangles."""
import gzip, json, sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from numba import njit,prange

@njit
def voxelize(tris,occ):
    for t in tris:
        a,b,c=t
        if not np.isfinite(t).all():continue
        n=int(max(np.linalg.norm(a-b),np.linalg.norm(b-c),np.linalg.norm(c-a))*1.6)+1
        if n>650:continue
        for i in range(n+1):
            for j in range(n+1-i):
                x,y,z=a+((b-a)*i+(c-a)*j)/n
                if 0<=x<168 and 0<=y<32 and 0<=z<192:
                    occ[int(z),int(y),int(x)]=1

@njit(parallel=True)
def illuminate(occ,lights):
    surface=np.zeros((192,32,168,3),np.float32)
    for z in prange(192):
        for y in range(32):
            for x in range(168):
                if not occ[z,y,x]:continue
                for lamp in lights:
                    dx,dy,dz=lamp[0]-x-.5,lamp[1]-y-.5,lamp[2]-z-.5
                    d2=(dx*dx+dy*dy+dz*dz)/16
                    if d2>81:continue
                    n=int(np.sqrt(d2)*4)
                    blocked=False
                    for k in range(2,n-1):
                        i,j,h=int(x+.5+dx*k/n),int(y+.5+dy*k/n),int(z+.5+dz*k/n)
                        if 0<=i<168 and 0<=j<32 and 0<=h<192 and occ[h,j,i]:
                            blocked=True
                            break
                    if blocked:continue
                    gain=min(5.,lamp[6]/(1.25+d2))
                    for k in range(3):
                        surface[z,y,x,k]+=lamp[3+k]*gain
    return surface

@njit(parallel=True)
def gather(occ,surface,rays):
    field=np.zeros_like(surface)
    for z in prange(192):
        for y in range(32):
            for x in range(168):
                if occ[z,y,x]:continue
                for ray in rays:
                    for dx,dy,dz in ray:
                        i,j,h=x+dx,y+dy,z+dz
                        if i<0 or i>=168 or j<0 or j>=32 or h<0 or h>=192:break
                        if occ[h,j,i]:
                            for k in range(3):field[z,y,x,k]+=min(8.,surface[h,j,i,k])
                            break
    return field/len(rays)

base=np.array([21,2,28],np.float32)
tri=np.fromfile(sys.argv[1],np.float32).reshape(-1,3,3)
occ=np.zeros((192,32,168),np.uint8)
voxelize((tri+base)*4,occ)
lights=np.array(json.loads(Path(sys.argv[2]).read_text()),float)
lights[:,:3]=(lights[:,:3]+base)*4
lights[:,6]*=np.where(lights[:,7]>0,np.minimum(lights[:,7]*lights[:,8],4.),1.)
i=np.arange(64)
v=1-2*(i+.5)/len(i)
r=np.sqrt(1-v*v)
dirs=np.stack([np.sin(i*2.399963)*r,v,np.cos(i*2.399963)*r],axis=-1)
rays=np.rint(dirs[:,None,:]*np.arange(1,26)[None,:,None]).astype(np.int32)
field=gather(occ,illuminate(occ,lights),rays)
field=gaussian_filter(field,(.86,.86,.86,0))/np.maximum(.25,gaussian_filter(1.-occ,.86))[...,None]
print('RGB irradiance percentiles',np.percentile(field,[5,50,90,99]))
out=Path(__file__).resolve().parents[1]/'dist/materials/campus-bounce.gz'
with gzip.GzipFile(out,'wb',mtime=0) as f:
    f.write(np.uint8(np.clip(np.round(field*16),0,63)*4).tobytes())

