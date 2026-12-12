import {plate} from './installed-art.js';
import { linearLight } from "./luminaires.js";
import { gallery,finish } from "./campus-detail.js";
import { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from "three";
import { installAreaLight, installShadowLight } from "./architectural-lighting.js";
import { buildExhibitCase } from "./museum-furniture.js";
import { addExhibitObject } from "./exhibit-objects.js";
import { plantWalk } from "./plant-walk.js";

export const trophyRoom = {
  threshold: 7.75, center: 5.7, end: 16.65, halfWidth: 4.65, doorHalfWidth: 2.25,
  entry: { x: 8.76, y: 1.72, z: 5.7 }
};

const exhibits = [
  { id: "echo", label: "EchoFlow", category: "GLOBAL CHALLENGE LAB" },
  { id: "acoustic", label: "Acoustic Flow Monitor", category: "153 LABELLED RECORDINGS" },
  { id: "academics", label: "Academic milestones", category: "CHEMICAL ENGINEERING" },
  { id: "music", label: "ABRSM Grade 6", category: "FLUTE PERFORMANCE" }
];

export const trophyFurniture = exhibits.map((_, index) => {
  const sideBay = index === 0 || index === exhibits.length - 1;
  return {
    x: trophyRoom.threshold + (sideBay ? 4.05 : 7.05),
    z: trophyRoom.center - (index - 1.5) * 1.96,
    width: 1.04, depth: 1.65,
  };
});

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
  gallery(room);
  const frame = finish(2);
  const glow = new MeshBasicMaterial({ color: 0xffd599, toneMapped: false });
  const cyan = new MeshBasicMaterial({ color: 0xa0c4cc, toneMapped: false });
  lamp(0xf0e8da, 20, 13.6, 3.48, 5.7, 7.5);

  box(9.46, 0.16, 9, 0, -0.09, 4.47, slate, room).receiveShadow = true;
  box(5, 0.028, 6.8, 0, 0.018, 3.89, fabric, room, 0.012).receiveShadow = true;
  box(9.5, 0.16, 8.99, 0, 4.28, 4.48, shell, room);
  box(9.52, 4.42, 0.24, 0, 2.17, 9, shell, room);
  const plantDoorZ = plantWalk.center - trophyRoom.threshold;
  const opening = [plantDoorZ - 1.14, plantDoorZ + 1.14];
  for (const sign of [-1, 1]) {
    const spans = sign > 0 ? [[-.07, opening[0]], [opening[1], 9.03]] : [[-.07, 9.03]];
    for (const [start, end] of spans) {
      box(.22, 4.3, end - start, sign * 4.7, 2.15, (start + end) / 2, shell, room);
      box(.068, .164, end - start, sign * 4.555, .088, (start + end) / 2, veneer, room, .008);
    }
    box(2.22, 4.3, 0.18, sign * 3.71, 2.15, 0.11, shell, room);
    box(0.055, 0.018, 8.19, sign * 2.76, 0.025, 4.08, glow, room);
    box(0.048, 0.037, 8.83, sign * 4.55, 3.86, 4.5, cyan, room);
    for (let z = 0.45; z < 8.9; z += 0.22) {
      if (sign > 0 && z > opening[0] - .08 && z < opening[1] + .08) continue;
      box(0.072, 3.36, 0.051, sign * 4.54, 1.99, z, z % 0.66 < 0.3 ? slate : fabric, room);
    }
  }
  box(.25, .83, opening[1] - opening[0], 4.7, 3.885, plantDoorZ, shell, room);
  box(.33, .13, 2.38, 4.65, 3.47, plantDoorZ, frame, room, .012);
  for (const z of opening) box(.34, 3.49, .10, 4.65, 1.745, z, frame, room, .011);
  const plantSign = plaque(texture, "PLANT WALK", "INSPECTION ACCESS", 2.04, .41);
  plantSign.position.set(4.56, 3.75, plantDoorZ);
  plantSign.rotation.y = -Math.PI / 2;
  room.add(plantSign);
  const returnSign = plaque(texture, "TROPHY ROOM", "RETURN TO COMMAND DECK", 2.04, .41);
  returnSign.position.set(4.84, 3.75, plantDoorZ);
  returnSign.rotation.y = Math.PI / 2;
  room.add(returnSign);
  for (const z of [1.52, 4.05, 6.52]) {
    box(8.8, 0.20, 0.34, 0, 4.05, z, slate, room, 0.035);
    linearLight(room,0,3.925,z,5.85,.064);
    const x = trophyRoom.threshold + z;
    if (z !== 1.52) installAreaLight(scene, [x, 3.89, trophyRoom.center], [x, 0, trophyRoom.center],
      [0.18, 5.85], 0xffe3c4, z === 4.05 ? 7 : 9);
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
    const placement = trophyFurniture[index];
    const pedestal = new Group();
    pedestal.position.set(trophyRoom.center - placement.z, 0, placement.x - trophyRoom.threshold);
    pedestal.rotation.y = Math.PI;
    room.add(pedestal);
    buildExhibitCase({ box, parent: pedestal, veneer, frame, base: slate, fabric, light: glow });
    addExhibitObject({ id: exhibit.id, pedestal, box, texture });
    installAreaLight(scene,[placement.x-.36,2.015,placement.z],[placement.x,1.46,placement.z],
      [.98,.061],0xffe3c3,9.5);
    const sign = plaque(texture, exhibit.label, exhibit.category, 1.54, 0.46);
    sign.position.set(0, 0.95, 0.505);
    pedestal.add(sign);
    const hit = box(1.65, 1.38, 1.03, 0, 1.37, 0.015, new MeshBasicMaterial({ visible: false }), pedestal);
    hit.userData.exhibit = { id: exhibit.id, title: exhibit.label };
    interactables.push(hit);
  }
}

function plaque(texture, title, subtitle, width, height) {
  if(typeof CINEMA!=='undefined'&&CINEMA)return plate(width,height,title,subtitle);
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
  return new Mesh(new PlaneGeometry(width, height),new MeshStandardMaterial({
    map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.54,roughness:.48,metalness:.18
  }));
}
