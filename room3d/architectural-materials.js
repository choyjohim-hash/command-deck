import { MeshPhysicalMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector2 } from "three";

export function makeMaterialLibrary(redraw) {
  const loader = new TextureLoader();
  const textures = new Map();

  function mapFor(name, type, repeats) {
    const id = `${name}-${type}`;
    const variant = `${id}:${repeats.join(",")}`;
    if (!textures.has(variant)) {
      const map = loader.load(`materials/${id}.webp`, redraw);
      if (type === "diff") map.colorSpace = SRGBColorSpace;
      map.wrapS = map.wrapT = RepeatWrapping;
      map.repeat.set(...repeats);
      map.anisotropy = 8;
      textures.set(variant, map);
    }
    return textures.get(variant);
  }

  return (name, { repeats = [1, 1], relief = 0.61, roughnessRange, ...parameters } = {}) => {
    const material = new MeshPhysicalMaterial({
      map: mapFor(name, "diff", repeats),
      normalMap: mapFor(name, "nor_gl", repeats),
      normalScale: new Vector2(relief, relief),
      roughnessMap: mapFor(name, "rough", repeats),
      ...parameters
    });
    // Metres covered by one swatch. Furniture and panels use this instead
    // of stretching the same image from edge to edge on every part.
    material.userData.swatch = {concrete:3.1, plaster:2.1, walnut:1.32, leather:.62, wool:.36}[name];
    if (roughnessRange) {
      const [minimum, maximum] = roughnessRange;
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
          float roughnessFactor = mix(${minimum.toFixed(3)}, ${maximum.toFixed(3)},
            texture2D(roughnessMap, vRoughnessMapUv).g);
        `);
      };
      material.customProgramCacheKey = () => `scanned-roughness:${minimum},${maximum}`;
    }
    return material;
  };
}

export function dressPanel(geometry,mat,w,h,d,x,y,z) {
  const scale = mat.userData.swatch;
  if (!scale || !mat.map) return;
  const uv = geometry.attributes.uv;
  // Both Three box layouts have six consecutive faces, each with its own UVs.
  const stride = uv.count/6;
  const u0 = (x*.317+y*.713+z*.421)%1, v0=(z*.52-y*.29+x*.11)%1;
  for(let i=0;i<uv.count;i++){
    const axis = Math.floor(i/(stride*2));
    const width = axis===0?d:w, height=axis===1?d:h;
    uv.setXY(i,(u0+uv.getX(i)*width/scale)/mat.map.repeat.x,
               (v0+uv.getY(i)*height/scale)/mat.map.repeat.y);
  }
}

export function architecturalGlass({ roughness = 0.11 } = {}) {
  const pane = new MeshPhysicalMaterial({
    color: 0xdbe8e5, roughness, ior: 1.5, envMapIntensity: 0.8,
    transparent: true, opacity: 0.045, depthWrite: false, forceSinglePass: true
  });
  pane.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float grazing = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0);
      diffuseColor.a = opacity + 0.43 * pow(grazing, 4.0);
      outgoingLight = totalDiffuse * 0.045 + totalSpecular * 2.7;
      #include <opaque_fragment>
    `);
  };
  return pane;
}

export function monitorGlass() {
  return new MeshPhysicalMaterial({
    color: 0x182327, roughness: 0.27, ior: 1.47, specularIntensity: 0.45,
    transparent: true, opacity: 0.035, depthWrite: false, envMapIntensity: 0.7
  });
}
