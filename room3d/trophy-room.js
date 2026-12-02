import {
  CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, SphereGeometry, TorusGeometry
} from "three";
import { installAreaLight, installShadowLight } from "./architectural-lighting.js";
import { buildExhibitCase } from "./museum-furniture.js";

export const trophyRoom = {
  threshold: 7.75, center: 5.7, end: 16.65, halfWidth: 4.65, doorHalfWidth: 2.25,
  entry: { x: 8.76, y: 1.72, z: 5.7 }
};

const exhibits = [
  { id: "echo", label: "EchoFlow", kind: "loop", category: "GLOBAL CHALLENGE LAB", color: 0x62e1d4 },
  { id: "acoustic", label: "Acoustic Flow Monitor", kind: "spectrum", category: "153 LABELLED RECORDINGS", color: 0x80bcff },
  { id: "academics", label: "Academic milestones", kind: "molecule", category: "CHEMICAL ENGINEERING", color: 0xf6ca81 },
  { id: "music", label: "ABRSM Grade 6", kind: "medal", category: "FLUTE PERFORMANCE", color: 0xeeb3eb }
];

export const trophyFurniture = exhibits.map((_, i) => ({
  x: trophyRoom.threshold + 7.05, z: trophyRoom.center - (i - 1.5) * 1.96, width: 1.04, depth: 1.65
}));

export function buildTrophyRoom({ scene, box, lamp, texture, pbr, interactables }) {
  const room = new Group();
  room.position.set(trophyRoom.threshold, 0, trophyRoom.center);
  room.rotation.y = Math.PI / 2;
  scene.add(room);
  const body = (color, roughness = 0.63, metalness = 0.18) => new MeshStandardMaterial({ color, roughness, metalness });
  const shell = pbr("plaster", { color: 0x737673, relief: 0.32, repeats: [5.6, 2.8], roughnessRange: [0.72, 0.90] });
  const fabric = pbr("wool", {
    color: 0x53647a, roughnessRange: [0.80, 0.99], relief: 0.46, repeats: [12, 15], sheen: 0.31, sheenRoughness: 0.88
  });
  const slate = pbr("concrete", {
    color: 0x828992, roughnessRange: [0.64, 0.90], relief: 0.36, repeats: [3.8, 4.1], clearcoat: 0.07
  });
  const veneer = pbr("walnut", {
    color: 0xa18367, roughnessRange: [0.40, 0.70], relief: 0.27, clearcoat: 0.17, clearcoatRoughness: 0.39
  });
  const frame = body(0xc5a677, 0.34, 0.76);
  const glow = new MeshBasicMaterial({ color: 0xffd599, toneMapped: false });
  const cyan = new MeshBasicMaterial({ color: 0xa0c4cc, toneMapped: false });
  lamp(0xf0e8da, 20, 13.6, 3.48, 5.7, 7.5);

  box(9.46, 0.16, 9, 0, -0.09, 4.47, slate, room).receiveShadow = true;
  box(5, 0.028, 6.8, 0, 0.018, 3.89, fabric, room, 0.012).receiveShadow = true;
  box(9.5, 0.16, 8.99, 0, 4.28, 4.48, shell, room);
  box(9.52, 4.42, 0.24, 0, 2.17, 9, shell, room);
  for (const sign of [-1, 1]) {
    box(0.22, 4.3, 9.1, sign * 4.7, 2.15, 4.48, shell, room);
    box(2.22, 4.3, 0.18, sign * 3.71, 2.15, 0.11, shell, room);
    box(0.055, 0.018, 8.19, sign * 2.76, 0.025, 4.08, glow, room);
    box(0.048, 0.037, 8.83, sign * 4.55, 3.86, 4.5, cyan, room);
    box(0.068, 0.164, 8.75, sign * 4.555, 0.088, 4.52, veneer, room, 0.008);
    for (let z = 0.45; z < 8.9; z += 0.22) {
      box(0.072, 3.36, 0.051, sign * 4.54, 1.99, z, z % 0.66 < 0.3 ? slate : fabric, room);
    }
  }
  for (const z of [1.52, 4.05, 6.52]) {
    box(8.8, 0.20, 0.34, 0, 4.05, z, slate, room, 0.035);
    box(5.85, 0.032, 0.048, 0, 3.94, z, glow, room);
    const x = trophyRoom.threshold + z;
    if (z === 6.52) installAreaLight(scene, [x, 3.89, trophyRoom.center], [x, 0, trophyRoom.center], [0.18, 5.85], 0xffe3c4, 9);
  }
  installShadowLight(scene, {
    color: 0xffe8d0, intensity: 75, origin: [13.95, 3.92, 5.7], aim: [15.08, 0.36, 5.7],
    angle: Math.PI / 3.1, distance: 9, mapSize: 1536
  });

  const heading = plaque(texture, "TROPHY ROOM", "PROJECTS  /  ACADEMICS  /  MUSIC", 5.8, 0.89);
  heading.position.set(0, 3.32, 8.845);
  heading.rotation.y = Math.PI;
  room.add(heading);
  for (const [index, exhibit] of exhibits.entries()) {
    const x = (index - 1.5) * 1.96;
    const pedestal = new Group();
    pedestal.position.set(x, 0, 7.05);
    pedestal.rotation.y = Math.PI;
    room.add(pedestal);
    buildExhibitCase({ box, parent: pedestal, veneer, frame, base: slate, fabric, light: glow });
    addObject(exhibit, pedestal, box, frame);
    const sign = plaque(texture, exhibit.label, exhibit.category, 1.54, 0.46);
    sign.position.set(0, 0.95, 0.505);
    pedestal.add(sign);
    const hit = box(1.65, 1.38, 1.03, 0, 1.37, 0.015, new MeshBasicMaterial({ visible: false }), pedestal);
    hit.userData.exhibit = { id: exhibit.id, title: exhibit.label };
    interactables.push(hit);
  }
}

function plaque(texture, title, subtitle, width, height) {
  const map = texture(768, 210, (ctx, w, h) => {
    ctx.fillStyle = "#101b27";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#bda67b";
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f7ebcf";
    ctx.font = "bold 64px sans-serif";
    ctx.fillText(title, w / 2, 94, w - 55);
    ctx.fillStyle = "#b4c8d4";
    ctx.font = "29px monospace";
    ctx.fillText(subtitle, w / 2, 155, w - 58);
  });
  return new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map, toneMapped: false }));
}

function addObject(exhibit, pedestal, box, metal) {
  const tint = new MeshStandardMaterial({
    color: exhibit.color, metalness: 0.67, roughness: 0.32
  });
  function mount(geometry, material, x, y, z) {
    const piece = new Mesh(geometry, material);
    piece.position.set(x, y, z);
    piece.castShadow = piece.receiveShadow = true;
    pedestal.add(piece);
    return piece;
  }
  if (exhibit.kind === "loop") {
    const loop = mount(new TorusGeometry(0.257, 0.042, 16, 48), tint, 0, 1.699, 0);
    loop.rotation.z = -0.28;
    loop.scale.x = 1.85;
    for (const x of [-0.4, 0.4]) box(0.16, 0.21, 0.13, x, 1.7, 0.006, metal, pedestal, 0.03);
  } else if (exhibit.kind === "spectrum") {
    for (const [i, height] of [0.15, 0.26, 0.34, 0.53, 0.39, 0.18, 0.30, 0.16].entries()) {
      const bar = box(0.093, height, 0.16, (i - 3.5) * 0.145, 1.34 + height / 2, 0, tint, pedestal, 0.022);
      bar.castShadow = bar.receiveShadow = true;
    }
  } else if (exhibit.kind === "molecule") {
    mount(new SphereGeometry(0.138, 18, 12), tint, 0, 1.84, 0);
    for (const side of [-1, 1]) {
      const bond = mount(new CylinderGeometry(0.024, 0.024, 0.35, 12), metal, side * 0.13, 1.72, 0);
      bond.rotation.z = side * 0.8;
      mount(new SphereGeometry(0.112, 18, 12), tint, side * 0.27, 1.61, 0);
    }
    box(0.19, 0.34, 0.16, 0, 1.48, 0, metal, pedestal, 0.015);
  } else {
    const disc = mount(new CylinderGeometry(0.241, 0.241, 0.06, 48), tint, 0, 1.58, 0.027);
    disc.rotation.x = Math.PI / 2;
    mount(new TorusGeometry(0.203, 0.017, 10, 48), metal, 0, 1.58, 0.067);
    for (const sign of [-1, 1]) {
      const ribbon = box(0.16, 0.29, 0.049, sign * 0.1, 1.876, -0.01, tint, pedestal, 0.012);
      ribbon.rotation.z = sign * -0.41;
    }
  }
}
