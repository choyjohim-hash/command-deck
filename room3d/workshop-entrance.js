import { BackSide, Color, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from "three";
import { reception } from "./reception.js";

export const workshopEntrance = {
  threshold: reception.end,
  center: reception.center,
  halfWidth: 4.46,
  end: reception.end - 8.4,
  doorHalfWidth: 2.25,
  entry: { x: reception.center, y: 1.72, z: reception.end - 4.15, yaw: 0 },
};

export function workshopMasonry(pbr) {
  return pbr("concrete", { color: 0xaaa49a, repeats: [2, 1.4], relief: .16, roughnessRange: [.56, .77] });
}

export function buildWorkshopSky(photograph) {
  const material = new MeshBasicMaterial({
    map: photograph("workshop-campus.webp?v=clear"), side: BackSide, fog: false, toneMapped: false, depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dusk = { value: new Color(0x283b57) };
    shader.uniforms.ground = { value: new Color(0x262e2a) };
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `
      #include <common>
      uniform vec3 dusk;
      uniform vec3 ground;
    `).replace("#include <map_fragment>", `
      // Spend more of the panorama's texels on the north and west views.
      // Keep the mapping continuous where the panorama closes behind the workshop.
      float around = vMapUv.x + .125 * (sin((vMapUv.x - .37) * 6.2831853) + .7289686);
      vec2 uv = vec2(around, clamp((vMapUv.y - .5) * 1.52 + .48, 0., 1.));
      vec3 landscape = texture2D(map, uv).rgb;
      vec2 texel = 1. / vec2(textureSize(map, 0));
      vec3 neighbours = (
        texture2D(map, uv - vec2(texel.x, 0.)).rgb + texture2D(map, uv + vec2(texel.x, 0.)).rgb
        + texture2D(map, uv - vec2(0., texel.y)).rgb + texture2D(map, uv + vec2(0., texel.y)).rgb
      ) * .25;
      landscape += clamp((landscape - neighbours) * .55, vec3(-.043), vec3(.043));
      float edge = min(uv.x, 1. - uv.x);
      vec3 opposite = texture2D(map, vec2(1. - uv.x, uv.y)).rgb;
      landscape = mix(landscape, opposite, .5 * (1. - smoothstep(0., .032, edge)));
      landscape = mix(ground, landscape, smoothstep(.0, .13, uv.y));
      diffuseColor.rgb *= mix(landscape, dusk, smoothstep(.84, 1., uv.y));
    `);
  };
  // Fixed world coordinates keep the same campus landmarks aligned across rooms.
  const sky = new Mesh(new SphereGeometry(53, 80, 28), material);
  sky.position.set(-8, 1, -10);
  sky.rotation.y = Math.PI;
  sky.renderOrder = -100;
  sky.userData.outdoorSky = true;
  return sky;
}

export function buildWorkshopEntrance({ scene, box, lamp, pbr, texture }) {
  const { threshold, center, end, halfWidth } = workshopEntrance;
  const depth = threshold - end;
  const mid = (threshold + end) / 2;
  const pavers = pbr("concrete", { color: 0x777c82, repeats: [2.8, 3.8], relief: .24, roughnessRange: [.68, .84] });
  const masonry = workshopMasonry(pbr);
  const steel = new MeshStandardMaterial({ color: 0x333a3d, metalness: .62, roughness: .49 });
  const opal = new MeshBasicMaterial({ color: 0xffcf93, toneMapped: false });
  const joint = new MeshBasicMaterial({ color: 0x333f49 });
  box(halfWidth * 2, .18, depth + .08, center, -.09, mid, pavers);
  for (let offset = -3.84; offset <= 3.85; offset += 1.28) {
    box(.012, .003, depth, center + offset, .002, mid, joint);
  }
  for (let z = end + .96; z < threshold; z += .96) {
    box(halfWidth * 2, .003, .012, center, .002, z, joint);
  }
  box(halfWidth * 2.14, .51, .28, center, .255, end, masonry, scene, .04);
  box(halfWidth * 2.14, .065, .35, center, .546, end, steel, scene, .014);
  for (const side of [-1, 1]) {
    const x = center + side * halfWidth;
    box(.23, .51, depth, x, .255, mid, masonry, scene, .03);
    box(.32, .065, depth + .1, x, .546, mid, steel, scene, .012);
    box(.034, .027, depth - .5, x - side * .14, .304, mid, opal);
    box(2.70, 4.30, .48, center + side * 3.94, 2.15, threshold - .14, masonry, scene, .012);
    box(.32, 3.89, .33, x - side * .23, 1.94, threshold - 2.44, steel, scene, .025);
  }
  box(9.4, .27, 2.75, center, 4.04, threshold - 1.24, steel, scene, .04);
  box(5.05, .86, .24, center, 3.77, threshold - .078, steel);
  for (const x of [center - 2.97, center + 2.97]) {
    box(1.12, .024, .09, x, 3.89, threshold - 1.53, opal, scene, .009);
    lamp(0xffd5a0, 35, x, 3.74, threshold - 1.85, 7.25);
  }
  lamp(0xa2c1e8, 70, center, 4.4, end + 1.7, 11);
  const plaque = new Mesh(new PlaneGeometry(4.9, .55), new MeshBasicMaterial({
    map: texture(980, 110, (ctx, w, h) => {
      ctx.fillStyle = "#252b2b";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#e8d7b7";
      ctx.font = "600 49px sans-serif";
      ctx.letterSpacing = "8px";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("COMMAND DECK WORKSHOP", w / 2, h / 2);
    }), toneMapped: false,
  }));
  plaque.position.set(center, 3.78, threshold - .207);
  plaque.rotation.y = Math.PI;
  scene.add(plaque);
}
