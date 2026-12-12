# Local single-view command deck study

From the joel-portfolio directory, run `python serve-room.py --no-browser --port 8721` and open http://127.0.0.1:8721/splat-lab/. This is independent of the normal tour bundle. The runtime uses only local assets, including the tour's command-deck-photo.webp and TankModel. No account or network API is needed.

Drag and scroll to frame the shot. WASD gives small viewpoint shifts. Click the right display to inspect. Freeze report, raise SP by 5%, wait at least 1.5 simulation seconds, compare the local gauge, acknowledge and restore. Restart resets the model.

The reference photo is sampled into a Gaussian cloud using an estimated inverse depth map, approximate focal length and arbitrary scale. This is a single view, without trained multi-view appearance or hidden surfaces. Do not use its positions for engineering measurements or walkable collision. The local file picker can preview SPZ, Gaussian PLY or SPLAT from the origin with Y flipped, without collisions or screen registration. Reload to return.

## Rebuild

Use npm ci in room3d and room3d/splat-lab, then from the project root run

```
room3d/node_modules/.bin/esbuild.cmd room3d/splat-lab/main.js --bundle --minify --format=esm --outfile=dist/splat-lab/lab.js
```

The included deck.depth file is 924 × 518 unsigned little-endian 16-bit inverse depth samples. Only to regenerate, use Python with Pillow, numpy and onnxruntime, and download the [quantized Depth Anything V2 Small model](https://huggingface.co/onnx-community/depth-anything-v2-small/blob/main/onnx/model_quantized.onnx) to .openai/depth/model.onnx. Run python room3d/splat-lab/depth.py. Neither the weights nor the Python runtime belong in dist.
