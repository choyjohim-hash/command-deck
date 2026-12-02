import { CatmullRomCurve3, DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, TubeGeometry, Vector3, Vector4 } from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { makePoolParticles } from "./pool-particles.js";

export const poolTerrace = {
  threshold: -7.75, center: 5.7, end: -20.25, minZ: 0.6, maxZ: 9.0, doorHalfWidth: 2.25,
  entry: { x: -9.55, y: 1.72, z: 5.7 }
};

export const basin = { x: -15.1, z: 4.33, width: 7.75, depth: 4.47, waterY: -0.13 };
const ladderX = -11.95;
const farEdge = basin.z + basin.depth / 2;
export const poolLadder = {
  deck: { x: ladderX, y: 1.72, z: farEdge + 0.51 },
  top: { x: ladderX, y: 1.50, z: farEdge - 0.14 },
  bottom: { x: ladderX, y: 0.11, z: farEdge - 0.14 },
  water: { x: ladderX, y: 0.11, z: farEdge - 0.53 }
};
const loungers = [-16.44, -13.45].map((x) => ({ x, z: 7.66, width: 2.02, depth: 0.78 }));
export const terraceObstacles = [basin, ...loungers];

export function buildPoolTerrace({ scene, box, lamp, pbr, texture, interactables }) {
  const stone = pbr("concrete", { color: 0x9f9a89, roughnessRange: [0.71, 0.96], relief: 0.43, repeats: [3, 2] });
  const coping = pbr("concrete", { color: 0xd7cbb6, roughnessRange: [0.49, 0.76], relief: 0.26, repeats: [2, 2] });
  const tile = new MeshStandardMaterial({ color: 0x286671, roughness: 0.35, emissive: 0x17637a, emissiveIntensity: 0.22 });
  const metal = new MeshStandardMaterial({ color: 0x364149, metalness: 0.48, roughness: 0.42 });
  const cloth = pbr("wool", { color: 0x877d69, roughness: 0.9, relief: 0.3, repeats: [2, 1] });
  const light = new MeshBasicMaterial({ color: 0xffcf94, toneMapped: false });
  const { x, z, width, depth } = basin;
  const { end, threshold, minZ, maxZ } = poolTerrace;
  const left = x - width / 2;
  const right = x + width / 2;
  const near = z - depth / 2;
  const far = z + depth / 2;
  const clock = { value: 0 };
  const waves = Array.from({ length: 8 }, () => new Vector4());
  let nextWave = 0;
  let lastStroke;
  let wasUnderwater = false;

  for (const bx of [x - 2.3, x, x + 2.3]) {
    const lens = new MeshBasicMaterial({ color: 0xaeeaff });
    box(0.18, 0.075, 0.035, bx, -0.47, far - 0.085, lens, scene, 0.014);
    lamp(0x63cfff, 1.6, bx, -0.46, far - 0.24, 3.45);
  }
  tile.onBeforeCompile = (shader) => {
    shader.uniforms.poolClock = clock;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 tileWorld;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\ntileWorld = (modelMatrix * vec4(transformed, 1.)).xyz;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `
      #include <common>
      varying vec3 tileWorld;
      uniform float poolClock;
    `).replace("#include <emissivemap_fragment>", `
      #include <emissivemap_fragment>
      vec2 p = tileWorld.xz * 6.5 + tileWorld.y * vec2(2.5, -3.);
      float t = poolClock * .75;
      float a = sin(p.x + sin(p.y * 1.43 + t) * 1.26 - t);
      float b = sin(p.y - cos(p.x * 1.21 - t) * 1.12 + t);
      float caustic = pow(1. - smoothstep(.01, .50, abs(a + b)), 4.);
      float lampFalloff = exp(-.48 * abs(${far.toFixed(3)} - tileWorld.z));
      totalEmissiveRadiance += vec3(.041, .24, .30) * caustic * lampFalloff;
    `).replace("#include <color_fragment>", `
      #include <color_fragment>
      vec3 tileAxes = abs(normalize(cross(dFdx(tileWorld), dFdy(tileWorld))));
      vec2 tileUV = tileAxes.y > .5 ? tileWorld.xz
        : vec2(tileAxes.x > .5 ? tileWorld.z : tileWorld.x, tileWorld.y);
      vec2 grid = abs(fract(tileUV * 5. + .5) - .5);
      vec2 aa = max(fwidth(tileUV * 5.), vec2(.001));
      vec2 seams = smoothstep(vec2(.48) - aa, vec2(.48) + aa, grid);
      diffuseColor.rgb *= 1. - .25 * max(seams.x, seams.y);
    `).replace("#include <opaque_fragment>", `
      if (cameraPosition.y < ${basin.waterY.toFixed(3)}) {
        float visibility = exp(-.29 * distance(tileWorld, cameraPosition));
        outgoingLight = mix(vec3(.013, .086, .108), outgoingLight, visibility);
      }
      #include <opaque_fragment>
    `);
  };
  const slab = (xmin, xmax, zmin, zmax) => {
    box(xmax - xmin, 0.24, zmax - zmin, (xmin + xmax) / 2, -0.12, (zmin + zmax) / 2, stone).receiveShadow = true;
  };
  slab(end, left, minZ, maxZ);
  slab(right, threshold + 0.08, minZ, maxZ);
  slab(left, right, minZ, near);
  slab(left, right, far, maxZ);
  box(width, 0.13, depth, x, -1.14, z, tile);
  for (const side of [-1, 1]) {
    box(0.14, 1.23, depth, x + side * width / 2, -0.55, z, tile);
    box(width, 1.23, 0.14, x, -0.55, z + side * depth / 2, tile);
    box(0.22, 0.092, depth + 0.22, x + side * width / 2, 0.024, z, coping, scene, 0.016);
    box(width - 0.14, 0.092, 0.22, x, 0.024, z + side * depth / 2, coping, scene, 0.016);
  }
  const waterShader = {
    uniforms: {
      ...Reflector.ReflectorShader.uniforms,
      seconds: clock, waves: { value: waves }, hasReflection: { value: false }
    },
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec2 poolUV;
      varying vec3 world;
      varying vec4 reflection;
      void main() {
        poolUV = uv;
        reflection = textureMatrix * vec4(position, 1.);
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }
    `,
    fragmentShader: `
      uniform float seconds;
      uniform vec4 waves[8];
      uniform sampler2D tDiffuse;
      uniform bool hasReflection;
      varying vec2 poolUV;
      varying vec3 world;
      varying vec4 reflection;
      void main() {
        vec2 p = poolUV * vec2(13., 8.);
        float a = sin(dot(p, vec2(2.5, 1.9)) + seconds * .91);
        float b = sin(dot(p, vec2(-1.4, 3.1)) - seconds * 1.18);
        float c = cos(dot(p, vec2(2.9, -.8)) + seconds * .72 + b * .6);
        vec2 wakeSlope = vec2(0.);
        float wakeGlint = 0.;
        for (int i = 0; i < 8; i++) {
          vec4 wave = waves[i];
          float age = max(seconds - wave.z, 0.);
          vec2 offset = world.xz - wave.xy;
          float distanceToStroke = length(offset);
          float phase = distanceToStroke - age * 1.25;
          float envelope = exp(-7. * phase * phase - age * 1.13) * wave.w;
          float rings = sin(phase * 23.);
          wakeSlope += offset / max(distanceToStroke, .06) * rings * envelope * .135;
          wakeGlint += max(rings, 0.) * envelope;
        }
        vec2 capillary = vec2(sin(dot(world.xz, vec2(28., 15.)) - seconds * 2.2),
          cos(dot(world.xz, vec2(-14., 25.)) + seconds * 2.7)) * .012;
        vec2 slope = vec2(.035 * (a - b), .041 * (c + b)) + wakeSlope + capillary;
        vec3 n = normalize(vec3(slope.x, 1., slope.y));
        if (!gl_FrontFacing) n = -n;
        vec3 eye = normalize(cameraPosition - world);
        float facing = max(dot(n, eye), 0.);
        float fresnel = .0204 + .9796 * pow(1. - facing, 5.);
        float transmittedY = max(.40, abs(refract(-eye, n, .75).y));
        float waterPath = 1. / transmittedY;
        float absorption = 1. - exp(-.19 * waterPath);
        vec3 scatter = vec3(.017, .109, .136);
        vec3 reflected = vec3(.012, .036, .058);
        if (gl_FrontFacing && hasReflection) {
          vec2 uv = reflection.xy / reflection.w;
          vec2 uvOffset = slope * vec2(.16, .25);
          vec2 sampleUV = clamp(uv + uvOffset, vec2(.01), vec2(.99));
          vec2 blur = vec2(.0024, .0016);
          reflected = texture2D(tDiffuse, sampleUV).rgb * .60
            + texture2D(tDiffuse, sampleUV + blur).rgb * .20
            + texture2D(tDiffuse, sampleUV - blur).rgb * .20;
          reflected *= vec3(.81, .94, .98);
        }
        float edge = min(min(poolUV.x, 1. - poolUV.x) * 1.7, min(poolUV.y, 1. - poolUV.y));
        float glint = min(wakeGlint, 1.) * .12 + exp(-edge * 105.) * .028;
        float opacity = fresnel + (1. - fresnel) * absorption;
        vec3 color = (reflected * fresnel + scatter * absorption * (1. - fresnel)) / opacity;
        if (!gl_FrontFacing) {
          float reflectBack = 1. - smoothstep(.61, .72, facing);
          opacity = mix(.16, .68, reflectBack);
          color = mix(scatter, vec3(.022, .19, .215), reflectBack);
        }
        gl_FragColor = vec4(color + vec3(.6, .92, 1.) * glint, opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  };
  const surface = new Reflector(new PlaneGeometry(width - 0.12, depth - 0.12), {
    shader: waterShader, textureWidth: 440, textureHeight: 248, multisample: 0, clipBias: 0.002
  });
  const water = surface.material;
  Object.assign(water, { transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true });
  water.uniforms.seconds = clock;
  water.uniforms.waves.value = waves;
  const captureReflection = surface.onBeforeRender;
  let lastCapture = -Infinity;
  surface.onBeforeRender = function (renderer, worldScene, camera) {
    if (camera.parent !== scene || camera.position.y < basin.waterY + .035) return;
    const now = performance.now();
    if (!renderer.extensions.has("EXT_color_buffer_float") || now - lastCapture < 48) return;
    captureReflection.call(this, renderer, worldScene, camera);
    lastCapture = now;
    water.uniforms.hasReflection.value = true;
  };
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(x, basin.waterY, z);
  scene.add(surface);
  const updateParticles = makePoolParticles(scene, basin);

  const ladder = new MeshStandardMaterial({ color: 0xa3bac3, metalness: 0.8, roughness: 0.26 });
  for (const offset of [-0.24, 0.24]) {
    const railX = ladderX + offset;
    const profile = [
      [railX, 0.015, far + 0.32], [railX, 0.6, far + 0.26], [railX, 0.77, far + 0.075],
      [railX, 0.64, far - 0.15], [railX, 0.12, far - 0.19], [railX, -0.79, far - 0.19]
    ];
    const rail = new CatmullRomCurve3(profile.map((point) => new Vector3(...point)));
    scene.add(new Mesh(new TubeGeometry(rail, 24, 0.029, 8, false), ladder));
  }
  for (const y of [-0.04, -0.27, -0.5, -0.73]) box(0.5, 0.031, 0.10, ladderX, y, far - 0.19, ladder);
  const ladderHit = box(0.73, 1.72, 0.64, ladderX, 0.04, far + 0.045, new MeshBasicMaterial({ visible: false }));
  ladderHit.userData.ladder = true;
  interactables.push(ladderHit);

  for (const edge of [minZ, maxZ]) {
    box(threshold - end, 0.19, 0.22, (end + threshold) / 2, 0.07, edge, stone);
    box(threshold - end, 0.045, 0.045, (end + threshold) / 2, 1.08, edge, metal);
    for (let post = end; post < threshold - 0.4; post += 1.72) box(0.044, 1.04, 0.044, post, 0.57, edge, metal);
  }
  box(0.23, 0.19, maxZ - minZ, end, 0.07, (minZ + maxZ) / 2, stone);
  box(0.045, 0.045, maxZ - minZ, end, 1.08, (minZ + maxZ) / 2, metal);
  for (let post = minZ; post < maxZ; post += 1.4) box(0.044, 1.04, 0.044, end, 0.57, post, metal);
  for (const { x: lx, z: lz } of loungers) {
    box(1.9, 0.095, 0.73, lx, 0.24, lz, metal, scene, 0.025);
    box(1.19, 0.12, 0.71, lx + 0.30, 0.34, lz, cloth, scene, 0.042);
    const backrest = box(0.75, 0.13, 0.71, lx - 0.57, 0.49, lz, cloth, scene, 0.042);
    backrest.rotation.z = -0.57;
    for (const dx of [-0.69, 0.68]) box(0.07, 0.24, 0.64, lx + dx, 0.12, lz, metal, scene, 0.014);
  }
  for (const bx of [-19.6, -11.8]) {
    box(0.19, 0.83, 0.19, bx, 0.41, 8.64, metal, scene, 0.025);
    box(0.16, 0.15, 0.16, bx, 0.73, 8.64, light, scene, 0.018);
    lamp(0xffc789, 16, bx, 0.82, 8.51, 4.8);
  }
  lamp(0x92cde8, 24, -12, 2.8, 4.6, 7.5);

  const skyline = new Mesh(new PlaneGeometry(79, 40), new MeshBasicMaterial({
    map: texture(1600, 810, drawSkyline), toneMapped: false, fog: false
  }));
  skyline.position.set(-44, 5, 4.4);
  skyline.rotation.y = Math.PI / 2;
  scene.add(skyline);

  return (seconds, swimmer, reducedMotion, yaw) => {
    if (reducedMotion) {
      for (const wave of waves) wave.w = 0;
    } else {
      clock.value = seconds;
    }
    if (!swimmer) {
      updateParticles(seconds);
      lastStroke = undefined;
      wasUnderwater = false;
      return 0;
    }
    const underwater = swimmer.y < basin.waterY + (wasUnderwater ? 0.024 : -0.024);
    const surfaced = wasUnderwater && !underwater;
    updateParticles(seconds, reducedMotion ? undefined : swimmer, yaw, surfaced);
    const moved = lastStroke && Math.hypot(swimmer.x - lastStroke.x, swimmer.z - lastStroke.z) >= 0.55;
    const strength = !lastStroke || wasUnderwater !== underwater ? 1 : moved ? (underwater ? 0.17 : 0.58) : 0;
    wasUnderwater = underwater;
    if (!strength) return 0;
    lastStroke = { x: swimmer.x, z: swimmer.z };
    if (!reducedMotion) {
      waves[nextWave].set(swimmer.x, swimmer.z, seconds, strength);
      nextWave = (nextWave + 1) % waves.length;
    }
    return strength;
  };
}

function drawSkyline(c, w, h) {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#060b17");
  sky.addColorStop(0.45, "#121f33");
  sky.addColorStop(0.66, "#384455");
  sky.addColorStop(1, "#101b29");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const haze = c.createRadialGradient(820, 515, 30, 820, 515, 420);
  haze.addColorStop(0, "rgba(186,142,107,.26)");
  haze.addColorStop(1, "rgba(186,142,107,0)");
  c.fillStyle = haze;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i += 1) {
    const x = (i * 177.19) % w;
    const y = ((i * i + 13) * 23.21) % 345;
    c.fillStyle = i % 12 === 0 ? "#8f9bac" : "#546171";
    c.fillRect(x, y, i % 12 === 0 ? 1.45 : 0.8, 0.8);
  }
  for (const [base, step, color] of [[537, 33, "#243340"], [581, 47, "#13212b"]]) {
    for (let i = 0; i * step < w; i += 1) {
      const height = 10 + ((i * 73 + i * i * 3) % 91);
      const x = i * step;
      c.fillStyle = color;
      c.fillRect(x, base - height, step - 3, h - base + height);
      c.fillRect(x + 4, base - height - 4, step * 0.52, 5);
      for (let y = base - height + 10; y < base - 4; y += 10) {
        for (let col = 6; col < step - 6; col += 8) {
          if ((i + y + col * col) % 11 > 3) continue;
          c.fillStyle = (i + y) % 3 ? "#957e62" : "#788b96";
          c.globalAlpha = 0.61;
          c.fillRect(x + col, y, 2.5, 1.8);
          c.globalAlpha = 1;
        }
      }
    }
  }
}
