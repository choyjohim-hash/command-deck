import {textile as hangBanner,glazing,plate} from './installed-art.js';
import { loungeObjects } from "./close-detail.js";
import { linearLight, emitter } from "./luminaires.js";
import { monitors } from "./campus-detail.js";
import {
  BoxGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, TorusGeometry
} from "three";
import { installAreaLight, installShadowLight } from "./architectural-lighting.js";
import { installFurniture } from "./furniture-assets.js";
import { buildAudioHousing, buildFluteCase } from "./museum-furniture.js";
import { buildDrawer } from "./drawers.js";
import { buildLoungeChair } from "./seating.js";

export const listeningRoom = {
  threshold: 9.15, doorHalfWidth: 2.25, halfWidth: 5.95, end: 18.2,
  entry: { x: 0, y: 1.72, z: 10 }
};

const sofa = { x: -3.67, z: 14.25, width: 1.43, depth: 3.6 };
const loungeChair = { x: -2.37, z: 11.71, width: .98, depth: .98 };
const coffeeTable = { x: -1.78, z: 14.25, width: .76, depth: 1.50 };
const casework = { x: 0, z: 17.34, width: 4.35, depth: 0.94 };
const consoleDesk = { x: 3.86, z: 15.76, width: 2.68, depth: 0.94 };
export const loungeFurniture = [sofa, loungeChair, coffeeTable, casework, consoleDesk];

export function buildListeningRoom({ scene, box, lamp, texture, photograph, pbr, interactables, drawers, redraw }) {
  const surface = (color, roughness = 0.82) => new MeshStandardMaterial({ color, roughness });
  const lacquer = surface(0x191323);
  const plum = pbr("plaster", { color: 0x62525b, relief: 0.32, repeats: [6.4, 3.2], roughnessRange: [0.74, 0.91] });
  const charcoal = surface(0x21192b);
  const textile = (color, repeats) => pbr("wool", {
    color, repeats, relief: 0.53, roughnessRange: [0.71, 0.98], sheen: 0.31, sheenRoughness: 0.83
  });
  const violet = textile(0x8b668f, [4, 5]);
  const linen = textile(0xd3a2ad, [1.5, 1.5]);
  const rug = textile(0x755479, [15, 11]);
  const brass = new MeshStandardMaterial({ color: 0xb98c69, roughness: 0.39, metalness: 0.48 });
  const platinum = new MeshStandardMaterial({ color: 0xf1ebea, roughness: 0.22, metalness: 0.87 });
  const softGlow = emitter(0xd6b2e3,1.85);
  const warmGlow = new MeshBasicMaterial({ color: 0xffca92, toneMapped: false });
  const wood = pbr("walnut", { color: 0xa49280, roughness: 0.77, relief: 0.48 });
  const floorWood = pbr("walnut", {
    repeats: [4.9, 3.7], color: 0xc1a68a, relief: 0.31, roughnessRange: [0.46, 0.76],
    clearcoat: 0.21, clearcoatRoughness: 0.36
  });
  const floor = box(11.98, 0.18, 9.03, 0, -0.094, 13.66, floorWood);
  floor.receiveShadow = true;
  const groove = surface(0x453328);
  const joints = [];
  for (let i = 0; i < 31; i += 1) {
    const x = -5.7 + i * 0.38;
    joints.push([x, 13.69, 0.004, 8.79]);
    for (let z = 9.9 + (i % 3) * 0.64; z < 17.95; z += 2.1) {
      joints.push([x - 0.19, z, 0.38, 0.004]);
    }
  }
  const seamMesh = new InstancedMesh(new BoxGeometry(1, 0.002, 1), groove, joints.length);
  const jointMatrix = new Matrix4();
  joints.forEach(([x, z, width, depth], index) => {
    seamMesh.setMatrixAt(index, jointMatrix.makeScale(width, 1, depth).setPosition(x, 0, z));
  });
  scene.add(seamMesh);
  box(12, 4.65, 0.24, 0, 2.325, 18.32, plum);
  box(12, 0.15, 9.05, 0, 4.63, 13.69, lacquer);
  for (const direction of [-1, 1]) {
    box(0.2, 4.65, 9.19, direction * 5.95, 2.325, 13.68, plum);
    box(0.12, 0.12, 8.9, direction * 5.83, 0.12, 13.71, wood);
    box(0.075, 0.055, 8.36, direction * 5.77, 4.37, 13.65, softGlow);
    for (let z = 9.6; z < 18; z += 0.23) {
      box(0.075, 4.21, 0.056, direction * 5.81, 2.27, z, z < 12.6 ? wood : charcoal);
    }
  }
  box(2.8, 4.65, 0.2, -4.54, 2.325, 9.25, plum);
  box(2.8, 4.65, 0.2, 4.54, 2.325, 9.25, plum);
  box(6.15, 0.032, 4.08, -0.9, 0.025, 13.83, rug, scene, 0.014).receiveShadow = true;
  for (const z of [11.84, 15.82]) box(6.12, 0.012, 0.03, -0.9, 0.047, z, linen);

  installAreaLight(scene, [0, 3.58, 15.1], [0, 2.2, 18.2], [5.0, 1.05], 0xffe9d8, 3.1);
  lamp(0xece0ee, 18, -3.7, 3.68, 14.46, 7.5);
  installShadowLight(scene, {
    color: 0xffe5d0, intensity: 95, origin: [-1.93, 4.44, 13.8], aim: [-1.7, 0, 15.0],
    angle: Math.PI / 3.1, distance: 10, mapSize: 1536
  });

  const label = (parent, words, width, height, x, y, z, color = "#f5dcf0") => {
    const map = texture(768, 160, (c, w, h) => {
      c.fillStyle = "#20172a";
      c.fillRect(0, 0, w, h);
      c.fillStyle = color;
      c.font = "bold 66px sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(words, w / 2, h / 2, w - 46);
    });
    const plane = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map, toneMapped: false }));
    plane.position.set(x, y, z);
    parent.add(plane);
    return plane;
  };
  const faceRoom = (x, y, z) => {
    const group = new Group();
    group.position.set(x, y, z);
    group.rotation.y = Math.PI;
    scene.add(group);
    return group;
  };
  function printFinish(map) {
    return new MeshStandardMaterial({map,roughness:.68,metalness:0,emissiveMap:map,
      emissive:0xffffff,emissiveIntensity:.13});
  }
  if(typeof CINEMA!=='undefined'&&CINEMA)faceRoom(0,4.31,18.14).add(plate(3.6,.29,'THE LISTENING ROOM'));
  else label(faceRoom(0, 4.31, 18.14), "THE LISTENING ROOM", 3.6, 0.29, 0, 0, 0);
  const exit = new Group();
  exit.position.set(0, 3.71, 9.46);
  scene.add(exit);
  if(typeof CINEMA!=='undefined'&&CINEMA)exit.add(plate(2.2,.28,'COMMAND DECK'));
  else label(exit, "CONTROL LAB" , 2.2, 0.28, 0, 0, 0, "#f7d6ab");

  for (const { x, photo, name, aspect } of [
    { x: 2.04, photo: "iu-poster.jpg", name: "IU", aspect: 391 / 502 },
    { x: -2.04, photo: "bruno-poster.jpg", name: "BRUNO MARS", aspect: 1568 / 1959 }
  ]) {
    const frame = faceRoom(x, 2.65, 18.13);
    const imageHeight = 1.82;
    const imageWidth = imageHeight * aspect;
    box(1.95, 2.47, 0.095, 0, 0, 0.02, wood, frame, 0.025);
    box(1.82, 2.34, 0.035, 0, 0, 0.082, charcoal, frame);
    const print = new Mesh(new PlaneGeometry(imageWidth, imageHeight),
      printFinish(photograph(photo)));
    print.position.set(0, 0.119, 0.106);
    frame.add(print);
    if(typeof CINEMA!=='undefined'&&CINEMA)glazing(frame,1.795,2.31,.126);
    label(frame, name, 1.57, 0.29, 0, -0.86, 0.11);
    for(const dx of [-.51,.51]) box(.022,.023,.32,dx,1.32,.16,charcoal,frame,.005);
    linearLight(frame,0,1.28,.32,1.32,.083,false,0xffd3a7,4.3);
    installAreaLight(scene,[x,3.90,17.77],[x,2.76,18.08],[1.33,.09],0xffdfbf,8);
  }

  function galleryPrint(frame, map, aspect, height) {
    const width = height * aspect;
    box(width + 0.13, height + 0.13, 0.072, 0, 0, 0.035, wood, frame, 0.017);
    box(width + 0.042, height + 0.042, 0.02, 0, 0, 0.076, charcoal, frame, 0.006);
    const print = new Mesh(new PlaneGeometry(width, height), printFinish(map));
    print.position.z = 0.089;
    frame.add(print);
    if(typeof CINEMA!=='undefined'&&CINEMA)glazing(frame,width,height,.105);
  }

  for (const { x, file, aspect, title } of [
    { x: 4.09, file: "iu-love-poem.webp", aspect: 800 / 1066, title: "LOVE POEM · SEOUL" },
    { x: -4.09, file: "bruno-houston.webp", aspect: 1678 / 1991, title: "BRUNO MARS · HOUSTON" }
  ]) {
    const poster = faceRoom(x, 2.91, 18.13);
    galleryPrint(poster, photograph(file), aspect, 1.58);
    if(typeof CINEMA!=='undefined'&&CINEMA){const badge=plate(1.52,.16,title);badge.position.set(0,-.94,.089);poster.add(badge);continue;}
    label(poster, title, 1.52, 0.15, 0, -0.93, 0.085, "#f7d6ab");
  }

  for (const { side, title, artist, background, ink } of [
    { side: 1, title: ["THROUGH", "THE NIGHT"], artist: "IU", background: "#242239", ink: "#d1cbe2" },
    { side: -1, title: ["LOCKED OUT", "OF HEAVEN"], artist: "BRUNO MARS", background: "#422025", ink: "#ead1a2" }
  ]) {
    const frame = new Group();
    frame.position.set(side * 5.71, 2.52, 13.94);
    frame.rotation.y = -side * Math.PI / 2;
    scene.add(frame);
    if(typeof CINEMA!=='undefined'&&CINEMA){hangBanner(frame,title,artist,side);continue;}
    const print = texture(660, 880, (c, w, h) => {
      c.fillStyle = background;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = ink;
      c.fillStyle = ink;
      c.globalAlpha = 0.55;
      c.lineWidth = 1.5;
      c.strokeRect(30, 30, w - 60, h - 60);
      for (let ring = 0; ring < 12; ring += 1) {
        c.beginPath();
        c.ellipse(w / 2, 333, 230 - ring * 15, 199 - ring * 13, side * 0.25, 0, 2 * Math.PI);
        c.stroke();
      }
      c.globalAlpha = 1;
      c.textAlign = "center";
      c.font = "72px Georgia, serif";
      title.forEach((line, i) => c.fillText(line, w / 2, 641 + 78 * i, w - 100));
      c.font = "24px monospace";
      c.fillText(artist, w / 2, 793);
    });
    galleryPrint(frame, print, 0.75, 1.58);
  }

  installFurniture({
    scene, file: "lounge-sofa", redraw, tint: 0x8d6e8b,
    placements: [{ x: sofa.x, z: sofa.z, yaw: Math.PI / 2, width: 3.49, depth: 1.27 }]
  });
  buildLoungeChair({ scene, box, item: loungeChair, timber: wood, fabric: violet });
  const { x: tableX, z: tableZ, width: tableWidth, depth: tableDepth } = coffeeTable;
  const tabletop = box(tableWidth, .062, tableDepth, tableX, .42, tableZ, wood, scene, .03);
  tabletop.castShadow = tabletop.receiveShadow = true;
  for (const z of [tableZ - .57, tableZ + .57]) {
    for (const x of [tableX - .26, tableX + .26]) {
      box(.038, .37, .039, x, .20, z, brass, scene, .009).castShadow = true;
    }
    box(.57, .034, .038, tableX, .115, z, brass, scene, .007);
  }
  loungeObjects(scene,tableX,tableZ);

  const caseBase = faceRoom(0, 0.93, casework.z);
  const lid = new Group();
  lid.position.set(0, 0.27, -0.413);
  caseBase.add(lid);
  buildFluteCase({ box, cabinet: caseBase, lid, wood, metal: brass, dark: lacquer, fabric: violet, light: warmGlow, interactables, drawers });
  label(caseBase, "PLATINUM FLUTE", 1.57, 0.101, 0, -0.095, 0.444, "#f7d6ab");
  const flute = buildFlute(caseBase, platinum, brass);
  const pickup = box(4.05, 0.47, 0.79, 0, 0.045, 0.08,
    new MeshBasicMaterial({ visible: false }), caseBase);
  pickup.userData.flute = true;
  interactables.push(pickup);

  const consoleFace = faceRoom(consoleDesk.x, 1.13, consoleDesk.z);
  box(2.65, 0.545, 0.08, 0, -0.694, -0.42, wood, consoleFace, 0.018).castShadow = true;
  for (const x of [-1.29, 0, 1.29]) {
    box(0.065, 0.545, 0.85, x, -0.694, -0.03, wood, consoleFace, 0.015).castShadow = true;
  }
  box(2.68, 0.064, 0.92, 0, -0.388, -0.015, wood, consoleFace, 0.014);
  box(2.48, 0.12, 0.69, 0, -1.016, -0.037, lacquer, consoleFace, 0.016);
  for (const [x, title, contents] of [[-0.645, "listening notes", "music"], [0.645, "audio accessories", "cables"]]) {
    buildDrawer({ box, parent: consoleFace, drawers, interactables, x, y: -0.686, z: 0.413,
      width: 1.21, height: 0.44, depth: 0.66, front: wood, handle: brass, title, contents });
  }
  monitors(consoleFace);
  buildAudioHousing({ box, parent: consoleFace, metal: brass, dark: lacquer, inner: charcoal });
  label(consoleFace, "SOUNDTRACK", 1.38, 0.14, 0, 0.143, 0.195);
  for (const [index, [action, title]] of [["previous", "PREV"], ["toggle", "PLAY / PAUSE"], ["next", "NEXT"], ["load", "LOAD"]].entries()) {
    const x = (index - 1.5) * 0.56;
    const cap = new Group();
    cap.position.set(x, -0.071, 0.2);
    consoleFace.add(cap);
    box(0.53, 0.185, 0.047, x, -0.071, 0.189, brass, consoleFace, 0.014);
    box(0.497, 0.154, 0.058, 0, 0, 0, lacquer, cap, 0.013);
    box(0.019, 0.011, 0.008, -0.198, 0.043, 0.04, index === 3 ? warmGlow : softGlow, cap, 0.004);
    const graphic = label(cap, title, 0.47, 0.133, 0, 0, 0.034);
    graphic.userData.music = { action, title, cap, rest: cap.position.z };
    interactables.push(graphic);
  }
  return { flute, lid };
}

function buildFlute(parent, metal, accents) {
  const flute = new Group();
  flute.position.set(0, 0.126, 0.052);
  flute.rotation.y = -0.09;
  parent.add(flute);
  const metalTube = (radius, length, x, y = 0, z = 0, surface = metal) => {
    const tube = new Mesh(new CylinderGeometry(radius, radius, length, 24), surface);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(x, y, z);
    flute.add(tube);
  };
  const ring = (radius, thickness, x) => {
    const band = new Mesh(new TorusGeometry(radius, thickness, 10, 28), metal);
    band.rotation.y = Math.PI / 2;
    band.position.x = x;
    flute.add(band);
  };
  metalTube(0.053, 3.45, 0);
  metalTube(0.065, 0.108, -1.24);
  metalTube(0.017, 2.32, 0.46, 0.043, -0.068);
  metalTube(0.013, 0.39, 1.49, 0.033, -0.067);
  for (const x of [-1.716, -0.86, -0.8, 1.21, 1.26, 1.715]) ring(0.055, 0.007, x);

  const dark = new MeshBasicMaterial({ color: 0x292333 });
  const lip = new Mesh(new CylinderGeometry(0.115, 0.093, 0.02, 28), metal);
  lip.scale.z = 0.61;
  lip.position.set(-1.37, 0.047, 0.022);
  flute.add(lip);
  const hole = new Mesh(new CylinderGeometry(0.04, 0.04, 0.005, 24), dark);
  hole.scale.z = 0.68;
  hole.position.set(-1.37, 0.059, 0.027);
  flute.add(hole);
  for (const [index, x] of [-0.64, -0.47, -0.28, -0.08, 0.15, 0.37, 0.59, 0.81, 1.06, 1.30, 1.47, 1.62].entries()) {
    const radius = index < 9 ? 0.061 : 0.041;
    const cup = new Mesh(new CylinderGeometry(radius, radius * 0.92, 0.029, 24), metal);
    cup.rotation.x = -0.28;
    cup.position.set(x, 0.056, index % 3 === 0 ? 0.004 : 0.032);
    flute.add(cup);
    metalTube(0.009, 0.094, x, 0.051, -0.063, accents);
  }
  return flute;
}
