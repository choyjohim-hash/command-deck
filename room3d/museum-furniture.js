import { caseHardware } from "./close-detail.js";
import { CylinderGeometry, ExtrudeGeometry, Mesh, MeshStandardMaterial, Shape } from "three";
import { architecturalGlass } from "./architectural-materials.js";
import { buildDrawer } from "./drawers.js";

export function buildExhibitCase({ box, parent, veneer, frame, base, fabric, light }) {
  const blackenedMetal = new MeshStandardMaterial({ color: 0x252624, metalness: 0.52, roughness: 0.42 });
  const glass = architecturalGlass({ roughness: 0.10 });
  const lower = box(1.59, 0.068, 0.99, 0, 0.055, 0, blackenedMetal, parent, 0.015);
  lower.castShadow = lower.receiveShadow = true;
  const pedestal = box(1.51, 1.01, 0.91, 0, 0.618, 0, veneer, parent, 0.036);
  pedestal.castShadow = pedestal.receiveShadow = true;
  box(1.37, .087, .824, 0, .129, 0, blackenedMetal, parent, .012).receiveShadow = true;
  box(1.46, .72, .013, 0, .522, .456, blackenedMetal, parent, .008);
  box(1.414, .682, .023, 0, .522, .465, veneer, parent, .013).receiveShadow = true;
  for (const x of [-.73,.73]) box(.008, .718, .017, x, .522, .463, frame, parent, .002);
  box(1.538, .029, .934, 0, 1.115, 0, blackenedMetal, parent, .005);
  box(1.43, 0.77, 0.022, 0, 0.711, -0.481, base, parent, 0.013);
  box(1.56, 0.015, 0.96, 0, 1.13, 0, blackenedMetal, parent, 0.004);
  box(1.64, 0.086, 1.01, 0, 1.189, 0, frame, parent, 0.022);
  box(1.50, 0.045, 0.88, 0, 1.255, 0, fabric, parent, 0.016).receiveShadow = true;
  caseHardware(parent);
  const bottom = 1.243;
  const top = 2.047;
  const width = 1.54;
  const depth = 0.92;
  const height = top - bottom;
  const middle = (top + bottom) / 2;
  for (const side of [-1, 1]) {
    box(width, height, 0.008, 0, middle, side * depth / 2, glass, parent, 0.003);
    box(0.008, height, depth, side * width / 2, middle, 0, glass, parent, 0.003);
    box(width + 0.026, 0.017, 0.028, 0, top, side * depth / 2, frame, parent, 0.004);
    box(0.027, 0.017, depth, side * width / 2, top, 0, frame, parent, 0.004);
    for (const end of [-1, 1]) {
      box(0.014, height, 0.014, side * width / 2, middle, end * depth / 2, frame, parent, 0.003);
      box(0.032, 0.055, 0.032, side * width / 2, top - 0.025, end * depth / 2, blackenedMetal, parent, 0.005);
    }
  }
  box(width, 0.009, depth, 0, top - 0.007, 0, glass, parent, 0.004);
  box(1.39, 0.007, 0.014, 0, top - 0.014, 0.405, light, parent, 0.003);
  const lock = new Mesh(new CylinderGeometry(0.022, 0.022, 0.016, 24), frame);
  lock.rotation.x = Math.PI / 2;
  lock.position.set(0.625, 1.19, 0.511);
  parent.add(lock);
  box(0.014, 0.003, 0.003, 0.625, 1.19, 0.521, blackenedMetal, parent);
}

export function buildFluteCase({ box, cabinet, lid, wood, metal, dark, fabric, light, interactables, drawers }) {
  const glass = architecturalGlass({ roughness: 0.12 });
  box(4.21, 0.084, 0.83, 0, -0.839, -0.014, dark, cabinet, 0.020);
  box(4.19, 0.624, 0.075, 0, -0.46, -0.385, wood, cabinet, 0.024).castShadow = true;
  box(4.19, 0.242, 0.815, 0, -0.641, -0.021, wood, cabinet, 0.019).castShadow = true;
  for (const x of [-2.043, -0.657, 0.657, 2.043]) {
    box(0.047, 0.375, 0.815, x, -0.333, -0.021, wood, cabinet, 0.010).castShadow = true;
  }
  box(4.21, 0.044, 0.848, 0, -0.134, -0.017, wood, cabinet, 0.017);
  for (const [x, title, contents] of [[-1.35, "sheet music", "music"], [0, "flute care kit", "care"], [1.35, "practice notes", "notes"]]) {
    buildDrawer({ box, parent: cabinet, drawers, interactables, x, y: -0.333, z: 0.398,
      width: 1.253, height: 0.345, depth: 0.64, front: wood, handle: metal, title, contents });
  }
  box(3.98, 0.075, 0.83, 0, -0.05, 0, dark, cabinet, 0.025);
  box(3.83, 0.029, 0.705, 0, 0.014, 0, fabric, cabinet, 0.009).receiveShadow = true;
  for (const x of [-1.365, 1.365]) {
    box(0.085, 0.055, 0.195, x, 0.063, 0.05, fabric, cabinet, 0.018);
    box(0.20, 0.078, 0.044, x, 0.215, -0.408, metal, cabinet, 0.015);
    const pin = new Mesh(new CylinderGeometry(0.016, 0.016, 0.172, 20), metal);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(x, 0.248, -0.413);
    cabinet.add(pin);
  }
  box(3.82, 0.009, 0.023, 0, 0.11, -0.358, light, cabinet, 0.004);
  box(3.91, 0.009, 0.791, 0, 0, 0.397, glass, lid, 0.003);
  for (const x of [-1.949, 1.949]) box(0.027, 0.033, 0.832, x, 0, 0.404, metal, lid, 0.008);
  for (const z of [0.014, 0.809]) box(3.93, 0.031, 0.027, 0, 0, z, metal, lid, 0.008);
  box(0.227, 0.020, 0.038, 0, -0.006, 0.829, metal, lid, 0.009);
}

export function buildAudioHousing({ box, parent, metal, dark, inner }) {
  const outline = new Shape();
  outline.moveTo(-1.27, -0.33);
  outline.lineTo(1.27, -0.33);
  outline.quadraticCurveTo(1.34, -0.33, 1.34, -0.25);
  outline.lineTo(1.34, 0.24);
  outline.quadraticCurveTo(1.34, 0.32, 1.27, 0.32);
  outline.lineTo(-1.27, 0.32);
  outline.quadraticCurveTo(-1.34, 0.32, -1.34, 0.24);
  outline.lineTo(-1.34, -0.25);
  outline.quadraticCurveTo(-1.34, -0.33, -1.27, -0.33);
  const rack = new Mesh(new ExtrudeGeometry(outline, {
    depth: 0.41, bevelSize: 0.009, bevelThickness: 0.011, bevelSegments: 3, curveSegments: 10
  }), [dark, inner]);
  rack.position.z = -0.31;
  rack.castShadow = rack.receiveShadow = true;
  parent.add(rack);
  box(2.61, 0.565, 0.048, 0, -0.018, 0.123, metal, parent, 0.017);
  box(2.42, 0.494, 0.062, 0, -0.013, 0.151, dark, parent, 0.012);
  for (const x of [-1.235, 1.235]) {
    for (const y of [-0.216, 0.186]) {
      const screw = new Mesh(new CylinderGeometry(0.014, 0.014, 0.011, 16), inner);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(x, y, 0.155);
      parent.add(screw);
    }
    for (let y = -0.18; y < 0.24; y += 0.06) {
      box(0.011, 0.014, 0.19, x * 1.088, y, -0.079, dark, parent, 0.004);
    }
  }
}
