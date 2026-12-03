import {
  BackSide, BoxGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, ShaderMaterial,
  SphereGeometry, Vector3
} from "three";

const ground = -.92;

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function skyMesh() {
  const sky = new Mesh(new SphereGeometry(62, 48, 20), new ShaderMaterial({
    side: BackSide, depthWrite: false,
    uniforms: {
      horizon: { value: new Color(0xc79a9c) },
      zenith: { value: new Color(0x2b436f) },
      below: { value: new Color(0x414b67) },
      cloud: { value: new Color(0x9d9cb4) }
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform vec3 horizon, zenith, below, cloud;
      varying vec3 direction;
      void main() {
        vec3 ray = normalize(direction);
        float h = ray.y;
        vec3 sky = mix(horizon, zenith, smoothstep(-.045, .38, h));
        vec3 p = vec3(ray.x * 10., h * 100., ray.z * 10.);
        float ribbons = sin(p.y + 2.2 * sin(p.z + p.x * .4))
          + .42 * sin(p.y * 1.65 - p.x + sin(p.z * 1.7))
          + .22 * sin(p.y * 3.1 + p.z * 1.6 - p.x * 2.);
        float clouds = smoothstep(.43, 1.6, ribbons) * smoothstep(.015, .08, h)
          * (1. - smoothstep(.21, .43, h));
        sky = mix(sky, cloud, clouds * .25);
        gl_FragColor = vec4(mix(below, sky, smoothstep(-.19, -.018, h)), 1.);
        #include <colorspace_fragment>
      }
    `
  }));
  sky.renderOrder = -100;
  sky.position.set(-10, 0, -14);
  sky.userData.outdoorSky = true;
  return sky;
}

// Baked facet and instance colours keep the outdoor light the same from either
// doorway. The campus does not add any lights to the walkable rooms.
function batch(geometry, parent, instances, properties = {}) {
  const material = new MeshBasicMaterial({ fog: false, toneMapped: false, ...properties });
  const mesh = new InstancedMesh(geometry, material, instances.length);
  for (let index = 0; index < instances.length; index++) {
    const { matrix, color } = instances[index];
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, color);
  }
  mesh.computeBoundingSphere();
  parent.add(mesh);
  return mesh;
}

function addBuildings(parent) {
  const body = [];
  const structure = [];
  const windows = [];
  const random = randomSequence(19);
  const item = new Object3D();
  const transform = new Object3D();
  const buildings = [
    { x: -3, z: -41, w: 16, d: 7, levels: 2, angle: -.18 },
    { x: 15.5, z: -48, w: 10, d: 8, levels: 1, angle: -.18 },
    { x: -20.5, z: -38, w: 12, d: 7, levels: 2, angle: .34 },
    { x: -34.5, z: -18, w: 14, d: 9, levels: 2, angle: 1.58 },
    { x: -38, z: 1, w: 13, d: 7, levels: 2, angle: 1.78 },
    { x: -32, z: 16, w: 10, d: 7, levels: 1, angle: 2.05 }
  ];
  for (const { x, z, w, d, levels, angle } of buildings) {
    transform.position.set(x, ground, z);
    transform.rotation.y = angle;
    transform.updateMatrix();
    const part = (collection, px, py, pz, sx, sy, sz, color, rotation = 0) => {
      item.position.set(px, py, pz);
      item.scale.set(sx, sy, sz);
      item.rotation.y = rotation;
      item.updateMatrix();
      collection.push({ matrix: item.matrix.clone().premultiply(transform.matrix), color: new Color(color) });
    };

    const height = levels * 2.5 + .36;
    part(body, 0, height / 2, 0, w, height, d, 0x6f5d56);
    part(structure, 0, height + .11, 0, w + .45, .29, d + .48, 0x46515c);
    part(structure, 0, .13, 0, w + .2, .26, d + .2, 0x55595a);
    part(structure, 0, height + .35, -d * .19, w * .56, .24, d * .33, 0x515864);

    for (const face of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const across = Math.abs(Math.cos(face)) > .5 ? w : d;
      const out = Math.abs(Math.cos(face)) > .5 ? d / 2 : w / 2;
      const bays = Math.max(3, Math.round(across / 1.17));
      const pitch = (across - 1.04) / bays;
      const facePart = (collection, u, y, v, sx, sy, sz, color) =>
        part(collection, u * Math.cos(face) + v * Math.sin(face), y,
          v * Math.cos(face) - u * Math.sin(face), sx, sy, sz, color, face);
      for (let level = 0; level < levels; level++) {
        const y = 1.36 + level * 2.5;
        facePart(structure, 0, y, out + .018, across - .95, 1.76, .06, 0x303b44);
        facePart(structure, 0, y - .9, out + .085, across - .72, .075, .14, 0x535961);
        for (let bay = 0; bay < bays; bay++) {
          const u = (bay + .5 - bays / 2) * pitch;
          const lit = random() > .21;
          const color = lit ? new Color(0xe8b477).lerp(new Color(0xffe4aa), random()) : new Color(0x525e6a);
          facePart(windows, u, y, out + .054, pitch - .049, 1.62, .018, color);
          facePart(structure, u, y + .49, out + .074, pitch, .043, .036, 0x323d46);
          const transomColor = lit ? 0xa48463 : 0x46535f;
          facePart(windows, u, y - .634, out + .067, pitch - .068, .30, .011, transomColor);
          if (lit && random() > .32) {
            facePart(structure, u + (random() - .5) * pitch * .52, y - .32,
              out + .071, .09 + random() * .27, .35 + random() * .38, .014, 0x9f8d76);
          }
        }
      }
      for (let u = .27 - across / 2; u < across / 2; u += .63) {
        facePart(structure, u, height + .11, out + .248, .013, .274, .016, 0x394550);
      }
    }
  }
  const cuboid = new BoxGeometry();
  batch(cuboid, parent, body);
  batch(cuboid, parent, structure);
  batch(cuboid, parent, windows);
}

function addTrees(parent) {
  const branches = [];
  const leaves = [];
  const random = randomSequence(107);
  const axis = new Vector3(0, 1, 0);
  const delta = new Vector3();
  const item = new Object3D();
  const palette = [0x39422c, 0x51513a, 0x61613e, 0x66684a, 0x767155].map(value => new Color(value));
  const trees = [
    [-9.3, -30.7, 5.4], [3.9, -34.5, 5.9], [13.9, -38.2, 6.2],
    [-15.1, -31.2, 4.6], [-25.6, -25.2, 5.4], [-26.8, -13.8, 5.7],
    [-25.6, -1, 5.3], [-28.6, 8.3, 6.3], [-23.9, 13.5, 4.1],
    [-33, 20.3, 5.2], [20.2, -47.2, 4.8]
  ];

  function limb(start, end, radius, color) {
    delta.subVectors(end, start);
    item.position.copy(start).lerp(end, .5);
    item.quaternion.setFromUnitVectors(axis, delta.clone().normalize());
    item.scale.set(radius, delta.length(), radius);
    item.updateMatrix();
    branches.push({ matrix: item.matrix.clone(), color });
  }

  for (const [x, z, h] of trees) {
    const base = new Vector3(x, ground, z);
    const trunkFork = base.clone().add(new Vector3(.1, .38 * h, -.06));
    const tip = base.clone().add(new Vector3(.23, .76 * h, -.15));
    limb(base, trunkFork, .039 * h, new Color(0x5a4d41));
    limb(trunkFork, tip, .024 * h, new Color(0x544b40));
    for (let bough = 0; bough < 16; bough++) {
      const azimuth = bough * 2.39996;
      const rise = bough / 15;
      const spread = h * (.33 - .22 * rise) * (.72 + .28 * random());
      const fork = trunkFork.clone().lerp(tip, rise * .92);
      const end = base.clone().add(new Vector3(Math.cos(azimuth) * spread,
        h * (.59 + .33 * rise), Math.sin(azimuth) * spread));
      limb(fork, end, h * (.013 - .007 * rise), new Color(0x625341));
      for (let stem = 0; stem < 3; stem++) {
        const direction = azimuth + (stem - 1) * .63;
        const cluster = end.clone().add(new Vector3(Math.cos(direction) * h * .09,
          h * (.025 + .08 * random()), Math.sin(direction) * h * .09));
        limb(fork.clone().lerp(end, .68), cluster, h * .0034, new Color(0x625441));
        for (let leaf = 0; leaf < 64; leaf++) {
          // Sample leaves throughout a small ellipsoid around each fine branch.
          const phi = random() * Math.PI * 2;
          const polar = random() * 2 - 1;
          const radius = Math.cbrt(random());
          const width = h * .135 * radius;
          const planar = Math.sqrt(1 - polar * polar);
          item.position.set(cluster.x + width * planar * Math.cos(phi),
            cluster.y + width * polar * .71, cluster.z + width * planar * Math.sin(phi));
          item.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
          const size = h * (.012 + random() * .018);
          item.scale.set(size, size * (.64 + random() * .68), size);
          item.updateMatrix();
          leaves.push({ matrix: item.matrix.clone(), color: palette[Math.floor(random() * palette.length)] });
        }
      }
    }
  }
  const twig = new CylinderGeometry(.66, 1, 1, 6);
  const leaf = new PlaneGeometry(1, 1);
  leaf.rotateX(Math.PI / 2);
  // Round the silhouette of the leaf planes in the fragment shader.
  const uvPatch = shader => {
    shader.vertexShader = "varying vec2 leafUV;\n" + shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nleafUV = uv;");
    shader.fragmentShader = "varying vec2 leafUV;\n" + shader.fragmentShader.replace("#include <alphatest_fragment>",
      "#include <alphatest_fragment>\nvec2 blade = 2. * leafUV - 1.;\nif (dot(blade, blade) > 1.) discard;");
  };
  batch(twig, parent, branches);
  batch(leaf, parent, leaves, { side: DoubleSide }).material.onBeforeCompile = uvPatch;
}

function addGround(parent) {
  const geometry = new PlaneGeometry(120, 120, 80, 80);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(-10, ground, -14);
  const position = geometry.getAttribute("position");
  const colors = [];
  const shade = new Color();
  const lawn = new Color(0x494e39);
  const meadow = new Color(0x62634a);
  const mist = new Color(0x57616b);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const radius = Math.hypot(x + 10, z + 14);
    const roll = .5 + .25 * Math.sin(x * .16 + z * .09) + .25 * Math.cos(z * .21 - x * .1);
    const distant = Math.max(0, (radius - 37) / 23);
    position.setY(i, ground + Math.min(1, distant) * (1.1 + roll * 3.2));
    const grassVariation = .5 + .26 * Math.sin(x * 1.83 + z * .58) + .12 * Math.cos(z * 1.3 - x * 1.7);
    shade.copy(lawn).lerp(meadow, .5 * grassVariation + .32 * roll)
      .lerp(mist, Math.min(1, distant) * .75);
    colors.push(shade.r, shade.g, shade.b);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  parent.add(new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })));
}

export function buildWorkshopCampus(pbr) {
  const campus = new Group();
  campus.add(skyMesh());
  addGround(campus);

  const walk = pbr("concrete", { color: 0x9a9790, repeats: [7, 1], roughnessRange: [.76, .89] });
  walk.fog = false;
  for (const [x, z, width, length] of [[-4.7, -33, 3.5, 14], [-10, -36.4, 44, 2.8], [-30, -10, 2.8, 52]]) {
    const path = new Mesh(new PlaneGeometry(width, length), walk);
    path.rotation.x = -Math.PI / 2;
    path.position.set(x, ground + .014, z);
    campus.add(path);
  }

  addBuildings(campus);
  addTrees(campus);
  return campus;
}
