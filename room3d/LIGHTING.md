# Campus lighting

The website serves the built files from dist. Use npm run build in room3d for source changes. No Python or baking tools are required by visitors.

## Rebuilding the baked shadows

After moving static geometry, run these from room3d in PowerShell with the project dependencies, Playwright, Chrome, and Python with numpy, numba, scipy and Pillow available. If Playwright is installed elsewhere, set PLAYWRIGHT_PATH to the absolute path of the playwright package. The extraction step uses locally routed assets and writes a temporary raw mesh file.

```powershell
$triangles = Join-Path $env:TEMP 'command-deck-triangles.bin'
node bake-scene.mjs $triangles
python bake-light.py $triangles
```

The result is a 420 × 80 × 480 single-channel visibility volume with 10 cm cells and a 48 pixels/metre floor contact map. Both use a world origin of (−21, −2, −28) metres. The volume samples 48 directions per near-surface cell. Its values approximate ambient occlusion. The shader attenuates indirect light in recesses and adds a small warm floor bounce based on height and surface direction. This is an approximation of diffuse lighting. Planar reflections use filtered mip levels for softer floor highlights. The floor is a separate height-weighted projection for finer features such as chair bases. Doors are open during the bake. Dynamic props can move away from their resting shadows.

## Rendering

Opaque standard and physical materials receive the baked field. The monitor graphics and transparent surfaces retain their original shaders. Devices with insufficient 3D texture size or no gzip decoding use floor contact shadows alone. Room lighting and image-based specular highlights remain during navigation. Desktop devices with float rendering add contact detail and selected planar reflections while stationary indoors. Pool water has its own rendering path. At rest the desktop compositor also scatters HDR highlights above 1.32 at reduced resolution. Movement, mobile, the forecourt and the pool use direct rendering with the same light fixtures. Verify changes at the room shortcuts, at the local dial and while crossing a doorway. Check the browser console for shader errors and ensure the two baked assets load from materials/.
