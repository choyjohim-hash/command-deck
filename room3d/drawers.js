import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry } from "three";

const surface = (color, roughness = 0.68, metalness = 0) =>
  new MeshStandardMaterial({ color, roughness, metalness });

const liner = surface(0x252427, 0.90);
const paper = surface(0xd7d0bd, 0.87);
const cover = surface(0x285755);
const redCover = surface(0x664034);
const metal = surface(0x969ba0, 0.36, 0.72);
const black = surface(0x15191c, 0.66);

export function buildDrawer({ box, parent, drawers, interactables, x, y, z, width, height, depth, front, handle, title, contents }) {
  const drawer = new Group();
  drawer.position.set(x, y, z);
  parent.add(drawer);
  const fascia = box(width, height, 0.029, 0, 0, 0, front, drawer, 0.008);
  fascia.castShadow = fascia.receiveShadow = true;
  const trayY = -height / 2 + Math.min(0.105, height * 0.32);
  box(width - 0.045, 0.022, depth, 0, trayY, -depth / 2, liner, drawer, 0.006);
  const railHeight = Math.min(0.105, height * 0.65);
  const railY = trayY + railHeight / 2;
  for (const side of [-1, 1]) {
    box(0.018, railHeight, depth, side * (width / 2 - 0.033), railY, -depth / 2, liner, drawer, 0.005);
    box(0.013, 0.012, depth * 0.89, side * (width / 2 - 0.02), railY - 0.013, -depth / 2, metal, drawer);
  }
  box(width - 0.058, railHeight, 0.018, 0, railY, -depth + 0.012, liner, drawer, 0.004);
  const pullY = height * 0.23;
  const pullWidth = Math.min(0.216, width * 0.35);
  for (const side of [-1, 1]) {
    box(0.027, 0.016, 0.042, side * pullWidth * 0.42, pullY, 0.03, handle, drawer, 0.005);
  }
  const pull = box(pullWidth, 0.017, 0.019, 0, pullY, 0.05, handle, drawer, 0.006);
  placeContents(box, drawer, contents, width, trayY + 0.012, depth);
  const state = { drawer, z, depth, title, open: false, progress: 0 };
  for (const mesh of [fascia, pull]) {
    mesh.userData.drawer = state;
    interactables.push(mesh);
  }
  drawers.push(state);
}

function placeContents(box, parent, contents, width, floor, depth) {
  const item = (x, z, angle = 0) => {
    const group = new Group();
    group.position.set(x * width, floor, (z - 0.105) * depth);
    group.rotation.y = angle;
    parent.add(group);
    return group;
  };
  const book = (group, binding, w, d) => {
    box(w, 0.014, d, 0, 0.016, 0, paper, group, 0.004);
    for (const y of [0.006, 0.026]) box(w + 0.012, 0.004, d + 0.012, 0, y, 0, binding, group, 0.002);
    box(0.009, 0.025, d, -w / 2, 0.015, 0, binding, group, 0.002);
    box(w * 0.64, 0.001, 0.043, 0, 0.029, -d * 0.21, paper, group, 0.001);
  };
  if (contents === "cables") {
    const cable = item(-0.19, -0.37);
    for (const radius of [0.051, 0.060, 0.069]) {
      const loop = new Mesh(new TorusGeometry(radius, 0.0045, 6, 24), black);
      loop.rotation.x = Math.PI / 2;
      loop.position.y = 0.009;
      cable.add(loop);
    }
    box(0.048, 0.018, 0.028, 0.065, 0.012, 0.048, metal, cable, 0.004);
    const meter = item(0.17, -0.29, -0.15);
    box(0.095, 0.032, 0.135, 0, 0.017, 0, redCover, meter, 0.009);
    box(0.061, 0.005, 0.044, 0, 0.035, -0.027, cover, meter, 0.003);
    box(0.028, 0.006, 0.025, 0, 0.036, 0.014, black, meter, 0.004);
  } else if (contents === "care") {
    const cloth = item(-0.20, -0.29, 0.10);
    for (const y of [0.006, 0.017, 0.027]) box(0.16, 0.012, 0.118, y * 0.3, y, 0, redCover, cloth, 0.005);
    const rod = item(0.13, -0.32, 0.12);
    box(0.26, 0.012, 0.012, 0, 0.009, 0, metal, rod, 0.005);
    box(0.040, 0.020, 0.023, 0.106, 0.012, 0, black, rod, 0.006);
  } else {
    book(item(-0.09, -0.34, -0.09), contents === "music" ? redCover : cover, 0.19, 0.17);
    const pen = item(0.23, -0.31, 0.21);
    const barrel = new Mesh(new CylinderGeometry(0.005, 0.005, 0.128, 10), black);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.y = 0.008;
    pen.add(barrel);
    box(0.022, 0.005, 0.002, 0.036, 0.012, 0.004, metal, pen);
  }
}
