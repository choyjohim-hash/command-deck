"""Estimate relative inverse depth. Run from repo root. No source images leave the machine."""
from pathlib import Path
import sys
sys.path.insert(0, '.openai/depth/runtime')
import numpy as np
import onnxruntime as ort
from PIL import Image
session=ort.InferenceSession(".openai/depth/model.onnx",providers=["CPUExecutionProvider"])
im=Image.open("dist/command-deck-photo.webp").convert("RGB")
x=np.asarray(im.resize((924,518)),dtype=np.float32)/255
x=(x-[.485,.456,.406])/[.229,.224,.225]
d=session.run(None,{session.get_inputs()[0].name:x.transpose(2,0,1)[None].astype('float32')})[0][0]
lo,hi=np.percentile(d,[.5,99.9])
d=np.clip((d-lo)/(hi-lo),0,1)
out=Path('dist/splat-lab')
out.mkdir(exist_ok=True)
np.round(d*65535).astype('<u2').tofile(out/'deck.depth')
print(d.shape,lo,hi)
for y in [0,100,180,210,240,270,320,410,460]:
 print(y, np.round(d[int(y*518/484),::54],2))
