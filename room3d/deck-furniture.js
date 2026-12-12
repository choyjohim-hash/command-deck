import { emitter } from "./luminaires.js";
import {
  CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Shape, TubeGeometry, Vector3
} from "three";
import { installFurniture } from "./furniture-assets.js";
import { consoleHardware } from "./campus-detail.js";
import { buildDrawer } from "./drawers.js";

export const chairFootprints = [0.12, -3.65, -6.65].map((z) => ({ x: 4.13, z, width: 0.87, depth: 0.94 }));

export function buildOperatorDesk({ scene, box, texture, desk, steel, rib, rubber, pbr, interactables, drawers, shiftSeat, redraw }) {
  const console = new Group();
  console.position.set(desk.x, 0, desk.z);
  console.rotation.y = -Math.PI / 2;
  scene.add(console);
  const laminate = new MeshStandardMaterial({ color: 0x535651, roughness: 0.49 });
  const wristRest = pbr("leather", { color: 0x62605e, relief: 0.32, repeats: [2, 1], roughnessRange: [0.46, 0.82] });
  const front = desk.width / 2;
  const section = new Shape();
  section.moveTo(-front, 0.978);
  section.lineTo(front - 0.14, 0.978);
  section.quadraticCurveTo(front - 0.03, 0.978, front - 0.013, 1.014);
  section.quadraticCurveTo(front, 1.05, front - 0.052, 1.059);
  section.lineTo(-front, 1.059);
  section.closePath();
  const workSurface = steel.clone();
  workSurface.color.setHex(0x8e8981);
  workSurface.roughness = 0.31;
  const topMesh = new Mesh(new ExtrudeGeometry(section, {
    depth: desk.depth - 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3,
    curveSegments: 14
  }), [laminate, workSurface]);
  topMesh.position.x = (desk.depth - 0.02) / 2;
  topMesh.rotation.y = -Math.PI / 2;
  console.add(topMesh);
  topMesh.castShadow = topMesh.receiveShadow = true;

  const slat = texture(520, 112, (ctx, w, h) => {
    ctx.fillStyle = "#1c2227";
    ctx.fillRect(0, 0, w, h);
    for (let i = 9; i < h; i += 9) {
      ctx.fillStyle = i % 18 ? "#262c2f" : "#525c5e";
      ctx.fillRect(8, i, w - 16, 1);
    }
  });
  const inset = new MeshStandardMaterial({ color: 0x9ba4a9, map: slat, bumpMap: slat, bumpScale: 0.009, roughness: 0.73 });
  box(desk.depth - 0.24, 0.09, 0.58, 0, 0.909, -0.45, rib, console, 0.019);
  for (const offset of [-4.9, -2.2, 0.58, 3.3, 4.95]) {
    // Recessed plinth and continuous load-bearing top rail.
    box(.615,.15,.815,offset,.075,-.20,rubber,console,.013);
    box(.648,.019,.842,offset,.128,-.20,steel,console,.004);
    box(.615,.105,.83,offset,.929,-.20,rib,console,.008);
    if (offset === 4.95 || offset === 0.58) {
      for (const x of [-0.315, 0.315]) box(0.059, 0.74, 0.91, offset + x, 0.51, -0.20, rib, console, 0.015).castShadow = true;
      for (const y of [0.164, 0.845]) box(0.63, 0.061, 0.90, offset, y, -0.20, rib, console, 0.015);
      box(0.64, 0.68, 0.044, offset, 0.51, -0.635, rib, console, 0.01);
      buildDrawer({ box, parent: console, drawers, interactables, x: offset, y: 0.660, z: 0.269,
        width: 0.556, height: 0.280, depth: 0.69, front: rib, handle: steel, title: "operator logbook", contents: "notes" });
      buildDrawer({ box, parent: console, drawers, interactables, x: offset, y: 0.351, z: 0.269,
        width: 0.556, height: 0.306, depth: 0.69, front: inset, handle: steel, title: "instrument kit", contents: "cables" });
      continue;
    }
    const cabinet = box(0.69, 0.74, 0.91, offset, 0.51, -0.20, rib, console, 0.032);
    cabinet.castShadow = cabinet.receiveShadow = true;
    box(0.61, 0.64, 0.035, offset, 0.50, 0.264, rubber, console, 0.012);
    box(0.575, 0.61, 0.037, offset, 0.50, 0.278, inset, console, 0.011);
    for (const side of [-1, 1]) {
      box(0.051, 0.036, 0.065, offset + side * 0.145, 0.725, 0.327, steel, console, 0.009);
      box(0.105, 0.077, 0.54, offset + side * 0.228, 0.061, -0.20, rubber, console, 0.018);
    }
    box(0.338, 0.019, 0.027, offset, 0.725, 0.36, steel, console, 0.009);
    box(0.58, 0.056, 0.66, offset, 0.126, -0.20, steel, console, 0.014);
  }
  const banks = [[-4.35, 6], [-2.63, 7], [-0.88, 6], [0.83, 6]];
  consoleHardware(console,banks);
  for (const [offset] of banks) {
    box(0.79, 0.036, 0.45, offset, 1.082, 0.28, rubber, console, 0.015);
    box(0.73, 0.022, 0.084, offset, 1.11, 0.472, wristRest, console, 0.010);
  }
  // Continuous nosing protects the edge of the machined worktop.
  box(11.12,.049,.04,0,1.016,.814,rubber,console,.016);
  box(11.11,.009,.008,0,1.03,.835,steel,console,.004);
  for (const offset of [-5.23, 5.43]) installTaskLamp(console, box, offset);
  installFurniture({
    scene, file: "operator-chair", redraw,
    placements: [
      ...chairFootprints.map(({ x, z }) => ({ x, z, yaw: Math.PI / 2 + 0.09 })),
      { ...shiftSeat, yaw: Math.PI, height: .95 }
    ]
  });
  return topMesh;
}

function installTaskLamp(parent, box, x) {
  const brass = new MeshStandardMaterial({ color: 0xa67641, metalness: 0.68, roughness: 0.37 });
  const light = emitter(0xffc78d,6);
  const base = new Mesh(new CylinderGeometry(0.13, 0.14, 0.032, 20), brass);
  base.position.set(x, 1.088, -0.63);
  parent.add(base);
  box(0.028, 0.57, 0.028, x, 1.39, -0.63, brass, parent, 0.01);
  box(0.029, 0.029, 0.25, x, 1.67, -0.51, brass, parent, 0.012);
  box(0.57, 0.063, 0.075, x - 0.16, 1.67, -0.39, brass, parent, 0.024);
  box(0.53, 0.016, 0.061, x - 0.16, 1.633, -0.39, light, parent, 0.006);
}

export function buildPlantModel({ scene, box, location, steel, rib, black }) {
  const group = new Group();
  group.position.set(location.x, 0, location.z);
  group.rotation.y = -0.15;
  scene.add(group);
  const stand = box(1.31, 0.81, 1.09, 0, 0.43, 0, black, group, 0.042);
  stand.castShadow = true;
  box(1.35, 0.052, 1.13, 0, 0.848, 0, steel, group, 0.022);
  box(1.18, 0.03, 0.98, 0, 0.889, 0, rib, group);
  const brass = new MeshStandardMaterial({ color: 0xb98d5b, metalness: 0.54, roughness: 0.33 });
  const amber = new MeshBasicMaterial({ color: 0xf5d2a6, toneMapped: false });
  const columns = [[-0.34, -0.19, 0.73], [0.03, -0.13, 0.6], [0.36, 0.04, 0.44]];
  for (const [x, z, height] of columns) {
    const cylinder = new Mesh(new CylinderGeometry(0.058, 0.062, height, 20), steel);
    cylinder.position.set(x, 0.908 + height / 2, z);
    group.add(cylinder);
    box(0.17, 0.02, 0.155, x, 0.911, z, black, group);
    for (let y = 1.005; y < 0.93 + height; y += 0.15) {
      const flange = new Mesh(new CylinderGeometry(0.073, 0.073, 0.019, 20), brass);
      flange.position.set(x, y, z);
      group.add(flange);
    }
  }
  for (const [left, right, y] of [[columns[0], columns[1], 1.38], [columns[1], columns[2], 1.19]]) {
    const run = new CatmullRomCurve3([
      new Vector3(left[0], y, left[1]),
      new Vector3(left[0], y, 0.26),
      new Vector3(right[0], y, 0.26),
      new Vector3(right[0], y, right[1])
    ], false, "centripetal");
    group.add(new Mesh(new TubeGeometry(run, 24, 0.018, 10, false), brass));
  }
  for (const s of [-1, 1]) {
    for (const z of [-0.49, 0.49]) box(0.018, 0.83, 0.018, s * 0.585, 1.31, z, steel, group);
  }
  box(1.19, 0.023, 0.993, 0, 1.726, 0, steel, group);
  box(1.13, 0.009, 0.035, 0, 1.705, 0.446, amber, group);
  return stand;
}
