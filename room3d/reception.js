import { CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry } from "three";
import { installAreaLight, installShadowLight } from "./architectural-lighting.js";
import { installFurniture } from "./furniture-assets.js";
import { buildReceptionBench } from "./seating.js";

export const reception = {
  threshold: -9.15, center: -4.65, end: -18.15, halfWidth: 4.46, doorHalfWidth: 2.25,
  entry: { x: -4.65, y: 1.72, z: -15.70, yaw: Math.PI - 0.21 }
};

const desk = { x: -7.27, z: -12.12, width: 1.04, depth: 2.90 };
const bench = { x: -1.20, z: -13.95, width: 0.76, depth: 2.40 };
const staff = { x: -8.10, z: -11.87, width: .56, depth: .60 };
export const receptionFurniture = [desk, bench, staff];

export function buildReception({ scene, staffScene, box, lamp, texture, pbr, redraw }) {
  const { threshold, end, center, halfWidth } = reception;
  const midpoint = (threshold + end) / 2;
  const depth = threshold - end;
  const width = halfWidth * 2;
  const height = 4.32;
  const stone = pbr("concrete", {
    color: 0xc7c5bd, repeats: [2.75, 2.55], relief: 0.21, roughnessRange: [0.46, 0.74]
  });
  const plaster = pbr("plaster", {
    color: 0xb6b7ad, repeats: [5.20, 2.55], relief: 0.39, roughnessRange: [0.76, 0.91]
  });
  const walnut = pbr("walnut", {
    color: 0xbfa386, relief: 0.29, roughnessRange: [0.47, 0.73]
  });
  const upholstery = pbr("leather", {
    color: 0x8e8072, relief: 0.25, roughnessRange: [0.52, 0.80]
  });
  const runner = pbr("wool", {
    color: 0x3f6767, repeats: [8.0, 13.0], relief: .48, roughnessRange: [.71, .96], sheen: .30
  });
  const frame = new MeshStandardMaterial({ color: 0x252a2c, roughness: 0.55, metalness: 0.46 });
  const bronze = new MeshStandardMaterial({ color: 0xa47b57, roughness: 0.44, metalness: 0.64 });
  const opal = new MeshBasicMaterial({ color: 0xffe1b5, toneMapped: false });
  const solid = (w, h, d, x, y, z, material, edge = 0.014) => {
    const mesh = box(w, h, d, x, y, z, material, scene, edge);
    mesh.receiveShadow = mesh.castShadow = true;
    return mesh;
  };

  box(width, 0.12, depth, center, -0.06, midpoint, stone).receiveShadow = true;
  for (let x = center - 3.7; x < center + 4; x += 1.47) box(0.008, 0.002, depth, x, 0.001, midpoint, frame);
  for (let z = end + 0.92; z < threshold; z += 1.52) box(width, 0.002, 0.008, center, 0.001, z, frame);
  box(2.45, .019, 5.2, center, .014, -14.0, runner, scene, .008).receiveShadow = true;
  for (const side of [-1, 1]) {
    const x = center + side * halfWidth;
    box(0.18, height, depth, x, height / 2, midpoint, plaster).receiveShadow = true;
    box(0.12, 0.13, depth, x - side * 0.12, 0.065, midpoint, frame);
    for (let z = -16.88; z < -10.47; z += 0.31) {
      if (side > 0 && z > -13.5) continue;
      box(0.096, 3.82, 0.069, x - side * 0.15, 2.10, z, walnut, scene, 0.009);
    }
  }
  box(width, 0.12, depth, center, height, midpoint, plaster);
  box(width, height, 0.18, center, height / 2, end, plaster).receiveShadow = true;
  for (const [x, w] of [[center - 3.50, 1.88], [center + 3.50, 1.88]]) {
    box(w, height, 0.18, x, height / 2, threshold - 0.15, plaster).receiveShadow = true;
  }
  for (const x of [center - 2.12, center + 2.12]) {
    box(0.16, 0.036, 7.65, x, height - 0.09, midpoint, frame, scene, 0.007);
    box(0.067, 0.013, 7.53, x, height - 0.113, midpoint, opal, scene, 0.005);
  }
  installAreaLight(scene, [center - 2.12, height - 0.13, midpoint], [center - 2.12, 0, midpoint],
    [0.11, 7.53], 0xffe9d3, 5.8);
  for (const z of [-16.45, -11.37]) lamp(0xffe9d4, 22, center + 1.85, 3.88, z, 6.5);
  const pendantZ = -13.15;
  for (const [radius, drop] of [[.92, 3.59], [.59, 3.47]]) {
    const ring = new Mesh(new TorusGeometry(radius, .022, 12, 64), bronze);
    const lens = new Mesh(new TorusGeometry(radius, .012, 10, 64), opal);
    ring.rotation.x = lens.rotation.x = Math.PI / 2;
    ring.position.set(center, drop, pendantZ);
    lens.position.copy(ring.position);
    lens.position.y -= .018;
    scene.add(ring, lens);
    for (const side of [-1, 1]) box(.007, height - drop, .007, center + side * radius * .71, (height + drop) / 2, pendantZ + radius * .70, frame);
  }
  lamp(0xffe4bf, 16, center, 3.41, pendantZ, 5.7);
  installShadowLight(scene, {
    color: 0xffe8d2, intensity: 56, origin: [-4.8, 4.08, -14.85],
    aim: [desk.x, 0.55, desk.z], angle: 1.03, distance: 8, mapSize: 1024
  });

  solid(0.81, 0.75, desk.depth - .14, desk.x - .035, 0.477, desk.z, walnut, 0.041);
  solid(0.99, 0.062, 2.98, desk.x, 0.93, desk.z, stone, 0.024);
  solid(0.75, 0.091, 2.73, desk.x - .072, 0.055, desk.z, frame, .021);
  box(0.024, 0.036, 2.73, desk.x + 0.503, 0.883, desk.z, opal, scene, 0.006);
  solid(0.035, 0.64, 2.63, desk.x + 0.471, 0.48, desk.z, walnut);
  for (let z = desk.z - 1.17; z <= desk.z + 1.19; z += 0.12) {
    box(0.032, 0.63, 0.026, desk.x + 0.496, 0.48, z, bronze, scene, 0.004);
  }
  solid(0.22, .022, .33, desk.x - .19, .979, desk.z + .66, frame);
  solid(0.055, .19, .155, desk.x - .19, 1.074, desk.z + .66, bronze, .012);
  const terminal = solid(.05, .35, .62, desk.x - .22, 1.28, desk.z + .66, frame, .013);
  terminal.rotation.z = .08;
  solid(.016, .301, .565, desk.x - .249, 1.283, desk.z + .66, frame, .007).rotation.z = .08;
  solid(.066, .013, .02, desk.x - .198, 1.114, desk.z + .91, bronze, .004);
  solid(0.22, 0.025, 0.18, desk.x + 0.13, 0.98, desk.z - 0.56, frame);
  solid(0.19, 0.018, 0.155, desk.x + 0.13, 0.996, desk.z - 0.56, plaster, 0.005);
  const bell = new Mesh(new SphereGeometry(.068, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), bronze);
  bell.position.set(desk.x + .26, .987, desk.z - .89);
  bell.scale.y = .67;
  scene.add(bell);
  const bellBase = new Mesh(new CylinderGeometry(.077, .082, .012, 24), frame);
  bellBase.position.copy(bell.position);
  bellBase.position.y -= .009;
  scene.add(bellBase);
  const plunger = new Mesh(new CylinderGeometry(.017, .010, .013, 20), bronze);
  plunger.position.copy(bell.position);
  plunger.position.y += .048;
  scene.add(plunger);
  // Start the character download after the entrance frame has been displayed.
  document.addEventListener("portfolio-first-frame", () => {
    requestAnimationFrame(() => installFurniture({
      scene: staffScene,
      file: "receptionist",
      placements: [{ x: staff.x, z: staff.z, yaw: 2.19, height: 1.67 }],
      redraw,
    }));
  }, { once: true });
  buildReceptionBench({ scene, box, item: bench, upholstery, timber: walnut, metal: frame });

  function sign(w, h, x, y, z, angle, draw) {
    box(w + 0.04, h + 0.04, 0.038, x, y, z, frame, scene, 0.009).rotation.y = angle;
    const screen = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({
      map: texture(940, Math.round(940 * h / w), draw), toneMapped: false
    }));
    screen.rotation.y = angle;
    screen.position.set(x + Math.sin(angle) * 0.024, y, z + Math.cos(angle) * 0.024);
    scene.add(screen);
  }
  sign(2.64, .43, -8.88, 2.52, desk.z, Math.PI / 2, (ctx, w, h) => {
    ctx.fillStyle = "#332d28";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ebcda0";
    ctx.font = "62px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.letterSpacing = "8px";
    ctx.fillText("RECEPTION", w / 2, h / 2);
  });
  sign(3.65, 0.55, center, 3.66, threshold - 0.26, Math.PI, (ctx, w, h) => {
    ctx.fillStyle = "#222a2b";
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e8d9bf";
    ctx.font = "600 64px sans-serif";
    ctx.fillText("COMMAND DECK", w / 2, h / 2);
  });
  sign(1.54, 1.98, center + 3.42, 1.72, threshold - 0.26, Math.PI, (ctx, w, h) => {
    ctx.fillStyle = "#252c2c";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#dfc8a6";
    ctx.font = "500 67px sans-serif";
    ctx.fillText("RECEPTION", 68, 144);
    ctx.fillStyle = "#a39d8c";
    ctx.fillRect(68, 208, w - 136, 3);
    ctx.fillStyle = "#f2eee4";
    ctx.font = "500 56px sans-serif";
    ctx.fillText("Command deck  ↑", 68, 341);
    ctx.font = "42px sans-serif";
    ctx.fillStyle = "#d2d5d0";
    ctx.fillText("Via the command deck", 68, 495);
    for (const [index, label] of ["Music lounge", "Trophy room", "Pool terrace"].entries()) {
      ctx.fillText(label, 68, 633 + index * 123);
    }
  });
}
