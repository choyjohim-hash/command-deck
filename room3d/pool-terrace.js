import { basinTrim } from "./close-detail.js";
import { emitter } from "./luminaires.js";
import { poolTrim,finish } from "./campus-detail.js";
import { CatmullRomCurve3, DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, TubeGeometry, Vector3, Vector4 } from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { buildTerraceLounger } from "./seating.js";
import { makePoolParticles } from "./pool-particles.js";
import { workshopMasonry } from "./workshop-entrance.js";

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
const towelStand = { x: -9.18, z: 8.25, width: .71, depth: .58 };
export const terraceObstacles = [basin, ...loungers, towelStand];

export function buildPoolTerrace({ scene, box, lamp, pbr, interactables }) {
  const stone = pbr("concrete", { color: 0x9f9a89, roughnessRange: [0.71, 0.96], relief: 0.43, repeats: [3, 2] });
  const coping = pbr("concrete", { color: 0xd7cbb6, roughnessRange: [0.49, 0.76], relief: 0.26, repeats: [2, 2] });
  poolTrim(scene,basin,ladderX);
  const tile=finish(3).clone();
  tile.color.setHex(0x75abb3);
  tile.emissive.setHex(0x08212a);
  const metal = new MeshStandardMaterial({ color: 0x364149, metalness: 0.48, roughness: 0.42 });
  const cloth = pbr("wool", { color: 0x877d69, roughness: 0.9, relief: 0.3, repeats: [2, 1] });
  const light = emitter(0xffbc76,4.8);
  const { x, z, width, depth } = basin;
  const { end, threshold, minZ, maxZ } = poolTerrace;
  basinTrim(scene,x,z,width,depth);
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
      totalEmissiveRadiance += vec3(.052, .164, .192) * caustic * lampFalloff;
    `).replace("#include <map_fragment>", `
      vec3 tileAxes = abs(normalize(cross(dFdx(tileWorld), dFdy(tileWorld))));
      vec2 tileUV = tileAxes.y > .5 ? tileWorld.xz
        : vec2(tileAxes.x > .5 ? tileWorld.z : tileWorld.x, tileWorld.y);
      diffuseColor *= texture2D(map,tileUV / 1.65);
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
  for (const item of loungers) buildTerraceLounger({ scene, box, item, cloth, metal });
  const { x: towelX, z: towelZ, width: towelWidth, depth: towelDepth } = towelStand;
  for (const x of [towelX - .30, towelX + .30]) {
    for (const z of [towelZ - .23, towelZ + .23]) {
      box(.038, .90, .038, x, .455, z, metal, scene, .007).castShadow = true;
    }
  }
  const shelfWood = pbr("walnut", { color: 0xa0805d, roughness: .74, relief: .24 });
  for (const y of [.22, .51, .865]) {
    box(towelWidth, .044, towelDepth, towelX, y, towelZ, shelfWood, scene, .010).receiveShadow = true;
  }
  const towelFabric = pbr("wool", { color: 0xe9e6d4, repeats: [2, 2], roughness: .93, relief: .30 });
  for (const [offset, y] of [[-.13, .57], [.13, .57], [-.13, .629], [-.13, .925], [.13, .925], [.13, .984]]) {
    const towel = box(.24, .058, .33, towelX + offset, y, towelZ + .012, towelFabric, scene, .026);
    towel.castShadow = towel.receiveShadow = true;
  }
  for (const bx of [-19.6, -11.8]) {
    box(.19,.655,.19,bx,.327,8.64,metal,scene,.016);
    for(const y of [.657,.704,.751,.798]) box(.19,.012,.19,bx,y,8.64,metal,scene,.005);
    box(.2,.036,.2,bx,.822,8.64,metal,scene,.012);
    box(0.16, 0.15, 0.16, bx, 0.73, 8.64, light, scene, 0.018);
    lamp(0xffc789, 16, bx, 0.82, 8.51, 4.8);
  }
  lamp(0x92cde8, 24, -12, 2.8, 4.6, 7.5);

  const facade = workshopMasonry(pbr);
  const wallX = threshold - .126;
  for (const [from, to] of [[-9.2, poolTerrace.center - 2.57], [poolTerrace.center + 2.57, 9.22]]) {
    const middle = (from + to) / 2;
    box(.095, 4.64, to - from - .04, wallX, 2.30, middle, facade);
    box(.13, .09, to - from, wallX - .016, 4.62, middle, metal);
  }
  for (const fixtureZ of [2.70, 8.68]) {
    box(.15, .44, .14, wallX - .12, 2.52, fixtureZ, metal, scene, .012);
    box(.13, .027, .11, wallX - .13, 2.30, fixtureZ, light);
    lamp(0xffcd98, 23, wallX - .38, 2.26, fixtureZ, 4.5);
  }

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
