import {plate,collection} from './installed-art.js';
import { linearLight } from "./luminaires.js";
import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, Fog, Group,
  HemisphereLight, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight,
  Scene, RepeatWrapping, SRGBColorSpace, TextureLoader
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import gunmetalImage from "./materials/gunmetal.webp";
import coatedSteelImage from "./materials/coated-steel.webp";
import stainlessImage from "./materials/stainless.webp";
import { drawWallArt, wallPanels } from "./wall-art.js";
import { buildListeningRoom, listeningRoom } from "./listening-room.js";
import { buildSharedDoor } from "./shared-door.js";
import { buildTrophyRoom, trophyRoom } from "./trophy-room.js";
import { buildPoolTerrace, poolTerrace } from "./pool-terrace.js";
import { loadInstruments } from "./instrument-finish.js";
import { shiftSeat, buildCommandDeck, deckFurniture } from "./command-deck.js";
import { buildOperatorDesk, buildPlantModel, chairFootprints } from "./deck-furniture.js";
import { dressPanel, architecturalGlass, makeMaterialLibrary, monitorGlass } from "./architectural-materials.js";
import { installAreaLight, installShadowLight } from "./architectural-lighting.js";
import { buildPlantExterior } from "./plant-exterior.js";
import { buildLab } from "./research-lab.js";
import { buildPlantWalk, plantWalk } from "./plant-walk.js";
import { buildReception, reception } from "./reception.js";
import { buildWorkshopEntrance, workshopEntrance } from "./workshop-entrance.js";
import { buildWorkshopCampus } from "./workshop-campus.js";
import { buildCurvedDisplay } from "./control-display.js";
import { buildPilotRig, pilotRigFootprint } from "./pilot-rig.js";

export const plantWindow = { width: 11.42, height: 3.3, x: 7.30, y: 2.62, z: -3.11 };
export const spawn = { x: 1.85, y: 1.72, z: 6.50, yaw: -0.43 };
const workbench = { x: 5.62, z: -2.75, width: 1.65, depth: 11.22 };
export const deskPanel = { width: 3.47, height: 1.02 };
const modelStand = { x: -5.48, z: -7.12, width: 1.35, depth: 1.35 };
export const obstacles = [workbench, modelStand, ...chairFootprints, ...deckFurniture, pilotRigFootprint];

const stations = [
  { id: "research", title: "CO₂ Sampling", subtitle: "RESEARCH PROPOSAL", kind: "process", z: -7.48 },
  { id: "about", title: "About", subtitle: "JOEL CHOY", kind: "identity", z: -6.01 },
  { id: "ai-work", title: "AI Workflow", subtitle: "ENGINEERING WITH AGENTS", kind: "workflow", z: -4.54 },
  { id: "experiments", title: "Projects", subtitle: "STEWARD & TWO-TANK RESILIENCE", kind: "projects", z: -3.07 },
  { id: "work", title: "EchoFlow", subtitle: "ACOUSTIC FLOW MONITORING", kind: "wave", z: -1.60 },
  { id: "telemetry", title: "Process Monitor", subtitle: "T-101 / LIVE SIMULATION", kind: "trend", z: 1.04, w: 1.81, h: 0.78 }
].map((station) => ({ x: 5.89, y: 1.53, w: 1.29, h: 0.73, angle: -0.34, yaw: -Math.PI / 2, ...station }));

function texture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const result = new CanvasTexture(canvas);
  result.colorSpace = SRGBColorSpace;
  result.anisotropy = 4;
  return result;
}

function screenTexture(station) {
  return texture(1024, 420, (ctx, width, height) => {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#262e33");
    bg.addColorStop(1, "#171e24");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#adbec520";
    ctx.lineWidth = 1;
    for (let x = 16; x < width; x += 26) { ctx.beginPath(); ctx.moveTo(x, 115); ctx.lineTo(x, 394); ctx.stroke(); }
    for (let y = 115; y < 400; y += 24) { ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(1008, y); ctx.stroke(); }
    ctx.fillStyle = "#36474f";
    ctx.fillRect(0, 0, width, 56);
    ctx.strokeStyle = "#66777b";
    ctx.strokeRect(16, 115, width - 32, 270);
    ctx.fillStyle = "#c1cdd0";
    ctx.font = "24px monospace";
    ctx.fillText(station.subtitle, 34, 37);
    ctx.font = "600 36px sans-serif";
    ctx.fillStyle = "#e4faff";
    ctx.fillText(station.title, 33, 96);
    ctx.font = "20px monospace";
    ctx.fillStyle = "#d4dfdf";
    ctx.fillText("WORKSHOP  /  SIM", 798, 38);
    ctx.strokeStyle = "#b9cbce";
    ctx.fillStyle = "#60777d33";
    ctx.lineWidth = 3;
    if (station.kind === "process") {
      ctx.beginPath(); ctx.moveTo(90, 249); ctx.lineTo(901, 249); ctx.stroke();
      for (const x of [180, 445, 710]) {
        ctx.fillStyle = "#35444a";
        ctx.beginPath(); ctx.roundRect(x, 165, 105, 174, 28); ctx.fill(); ctx.stroke();
        for (const y of [202, 250, 295]) { ctx.beginPath(); ctx.arc(x + 105, y, 7, 0, Math.PI * 2); ctx.stroke(); }
      }
    } else if (station.kind === "wave" || station.kind === "trend") {
      ctx.beginPath();
      for (let x = 40; x < 989; x += 3) {
        const t = (x - 40) / 950;
        const y = station.kind === "wave"
          ? 264 + Math.sin(x * 0.084) * Math.cos(4 + t * 5.5) * (12 + 82 * t) + Math.sin(x * 0.31) * 13
          : 334 - 140 * (1 - Math.exp(-Math.max(0, t - 0.16) * 6)) + Math.sin(x * 0.029) * 3;
        if (x === 40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (station.kind === "workflow") {
      ctx.beginPath(); ctx.moveTo(112, 252); ctx.lineTo(897, 252); ctx.stroke();
      for (let i = 0; i < 4; i += 1) {
        const x = 118 + i * 215;
        ctx.fillStyle = "#34454a";
        ctx.fillRect(x, 198, 140, 108);
        ctx.strokeRect(x, 198, 140, 108);
        ctx.fillStyle = "#d2f9fe";
        ctx.font = "bold 24px monospace";
        ctx.fillText(["MODEL", "DESIGN", "SIM", "VERIFY"][i], x + 15, 260);
      }
    } else if (station.kind === "projects") {
      for (const x of [100, 551]) {
        ctx.strokeRect(x, 160, 375, 185);
        for (let y = 201; y < 310; y += 45) {
          ctx.beginPath(); ctx.moveTo(x + 39, y); ctx.lineTo(x + 310 - (y - 200) * 0.6, y); ctx.stroke();
        }
      }
    } else {
      ctx.font = "24px monospace";
      for (const [i, label] of ["OPERATOR PROFILE", "DOCUMENT REGISTER", "PROJECT REFERENCES"].entries()) {
        const row = 156 + i * 68;
        ctx.fillStyle = i % 2 ? "#253139" : "#303e46";
        ctx.fillRect(35, row, 954, 52);
        ctx.fillStyle = "#cad4d6";
        ctx.fillText("0" + (i + 1) + "    " + label, 57, row + 35);
      }
    }
  });
}

function liveMonitor(texture, state) {
  const { width, height } = texture.image;
  const c = texture.image.getContext("2d");
  c.fillStyle = "#0b2030";
  c.fillRect(0, 0, width, height);
  c.strokeStyle = "#5eafca";
  c.strokeRect(13, 13, width - 26, height - 26);
  c.fillStyle = "#e4faff";
  c.font = "bold 45px sans-serif";
  c.fillText("Tank process monitor", 36, 70);
  c.fillStyle = "#8eddec";
  c.font = "29px monospace";
  c.fillText(`SP ${state.setpoint}%    LEVEL ${state.level.toFixed(1)}%    PV ${state.reported.toFixed(1)}%`, 36, 119);
  const tint = state.alarm === "active" ? "#ff9072" : state.alarm === "acknowledged" ? "#f0bf6e" : "#96ecd1";
  c.fillStyle = tint;
  c.font = "23px monospace";
  c.fillText(state.label.toUpperCase(), 37, 161, width - 74);
  const x = (index) => 49 + (151 - state.history.length + index) / 150 * (width - 98);
  const y = (value) => 366 - value / 100 * 166;
  c.lineWidth = 2;
  for (const value of [30, 50, 75]) {
    c.strokeStyle = value === 50 ? "#416175" : "#957251";
    c.beginPath(); c.moveTo(49, y(value)); c.lineTo(width - 49, y(value)); c.stroke();
  }
  for (const [key, col, dash] of [
    ["setpoint", "#d1a4ff", [8, 5]],
    ["level", "#65e4eb", []],
    ["reported", state.sensorHeld ? "#ffcb79" : "#eef9ff", [3, 5]]
  ]) {
    c.strokeStyle = col;
    c.lineWidth = 3;
    c.setLineDash(dash);
    c.beginPath();
    c.moveTo(x(0), y(state.history[0][key]));
    for (let i = 1; i < state.history.length; i += 1) c.lineTo(x(i), y(state.history[i][key]));
    c.stroke();
  }
  c.setLineDash([]);
  texture.needsUpdate = true;
}

export function createRoom(onMaterialLoad) {
  const scene = new Scene();
  const receptionScene = new Group();
  scene.add(receptionScene);
  scene.background = new Color(0x08111e);
  scene.fog = new Fog(0x08111e, 14, 44);
  const interactables = [];
  const drawers = [];
  const controlCaps = new Map();
  let liveDisplay;
  const loader = new TextureLoader();
  const photograph = (image) => {
    const map = loader.load(image, onMaterialLoad);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  };
  loadInstruments(photograph);
  const gunmetal = photograph(gunmetalImage);
  const coated = photograph(coatedSteelImage);
  const brushed = photograph(stainlessImage);
  const pbr = makeMaterialLibrary(onMaterialLoad);
  const material = (color, map, roughness, metalness, bumpScale) =>
    new MeshStandardMaterial({ color, map, bumpMap: map, bumpScale, roughness, metalness,
      userData: {swatch:map.userData.swatch} });
  for(const [map,size] of [[gunmetal,.79],[coated,1.25],[brushed,.54]]){
    map.wrapS=map.wrapT=RepeatWrapping;
    map.userData.swatch=size;
  }
  const shell = material(0xc0c6cf, gunmetal, 0.77, 0.22, 0.006);
  const panels = material(0xd6d8df, coated, 0.68, 0.14, 0.007);
  const rib = material(0x7b8595, gunmetal, 0.57, 0.39, 0.014);
  const steel = material(0xd7dce3, brushed, 0.38, 0.76, 0.004);
  const rubber = material(0x545a63, coated, 0.95, 0.08, 0.009);
  const cyan = new MeshBasicMaterial({ color: 0x79c4d5 });
  const gold = new MeshStandardMaterial({color:0xad7a43,metalness:.69,roughness:.32});
  const black = material(0x555a67, gunmetal, 0.79, 0.17, 0.008);
  const box = (w, h, d, x, y, z, surface, parent = scene, edge = 0) => {
    // Leave thin laminates, hit volumes, floors and screens exactly planar.
    const min = Math.min(w,h,d), max = Math.max(w,h,d);
    const fillet = !edge && min>.018 && max>.14 && max<3.7 &&
      surface.isMeshStandardMaterial && !surface.transparent && surface.visible;
    const geometry = edge || fillet
      ? new RoundedBoxGeometry(w,h,d,edge?2:1,edge||Math.min(.004,min*.12))
      : new BoxGeometry(w,h,d);
    dressPanel(geometry,surface,w,h,d,x,y,z);
    const mesh = new Mesh(geometry, surface);
    if(surface.isMeshStandardMaterial && !surface.transparent)mesh.receiveShadow = true;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  function installPanel(group) {
    const panelRows = [
      { title: "SET +5%", action: "raise", column: -1, y: 0.235 },
      { title: "SET −5%", action: "lower", column: -1, y: 0 },
      { title: "ACK ALARM", action: "acknowledge", column: -1, y: -0.235 },
      { title: "RUN / HOLD", action: "run", column: 1, y: 0.12, switch: true },
      { title: "SENSOR HOLD", action: "sensor", column: 1, y: -0.12, switch: true }
    ];
    for (const side of [-1, 1]) {
      const center = side * 1.36;
      box(0.708, 0.755, 0.158, center, 0, -0.036, black, group, 0.026);
      box(0.675, 0.714, 0.036, center, 0, 0.052, steel, group, 0.011);
      box(0.627, 0.648, 0.019, center, 0, 0.068, rib, group, 0.009);
      for (const corner of [-1, 1]) {
        const screw = new Mesh(new CylinderGeometry(0.011, 0.011, 0.009, 18), steel);
        screw.rotation.x = Math.PI / 2;
        screw.position.set(center + corner * 0.295, 0.327, 0.080);
        group.add(screw);
      }
    }
    for (const control of panelRows) {
      const x = control.column * 1.36;
      const mount = new MeshBasicMaterial({ color: 0x354e61 });
      box(0.625, 0.174, 0.012, x, control.y, 0.078, mount, group, 0.006);
      const graphic = texture(330, 100, (c, w, h) => {
        c.fillStyle = "#142432";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#e9f9ff";
        c.font = "bold 32px sans-serif";
        c.textBaseline = "middle";
        c.fillText(control.title, 92, h / 2, 223);
      });
      const label = new Mesh(new PlaneGeometry(0.61, 0.16),
        new MeshBasicMaterial({ map: graphic, toneMapped: false }));
      label.position.set(x, control.y, 0.085);
      group.add(label);

      const lampMaterial = new MeshBasicMaterial({ color: 0x8bb0bf });
      let actuator;
      if (control.switch) {
        box(0.1, 0.105, 0.038, x - 0.213, control.y, 0.091, rubber, group, 0.014);
        actuator = box(0.065, 0.092, 0.053, x - 0.213, control.y, 0.125, lampMaterial, group, 0.015);
      } else {
        const collar = new Mesh(new CylinderGeometry(0.051, 0.054, 0.027, 24), steel);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(x - 0.211, control.y, 0.099);
        group.add(collar);
        actuator = new Mesh(new CylinderGeometry(0.042, 0.048, 0.037, 16), lampMaterial);
        actuator.rotation.x = Math.PI / 2;
        actuator.position.set(x - 0.211, control.y, 0.115);
        group.add(actuator);
      }
      label.userData.control = {
        ...control, mount, actuator, lampMaterial, pressDepth: actuator.position.z
      };
      actuator.userData.control = label.userData.control;
      interactables.push(label, actuator);
      controlCaps.set(control.action, label.userData.control);
    }
  }
  const lamp = (color, power, x, y, z, distance = 13) => {
    const light = new PointLight(color, power, distance, 2);
    light.position.set(x, y, z);
    scene.add(light);
  };
  scene.add(new HemisphereLight(0xd2dce1, 0x937451, 0.29));
  lamp(0x9bc4e5, 13, 6.9, 2.9, -3.6, 8);
  lamp(0x6cdde4, 5.2, 5.24, 1.73, -3.31, 3.95);
  installShadowLight(scene, {
    color: 0xffc68e, intensity: 109, origin: [2.7, 4.52, 1.5], aim: [5.0, 0, -1.85],
    angle: Math.PI / 3.3, distance: 12, mapSize: 2048
  });
  const floorMaterial = pbr("concrete", {
    color: 0x99a6ae, relief: 0.18, repeats: [3.7, 4.4], roughnessRange: [0.32, 0.55],
    clearcoat: 0.22, clearcoatRoughness: 0.33, specularIntensity: 0.76
  });
  const floor = new Mesh(new PlaneGeometry(15.8, 18.65), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 0.175;
  floor.receiveShadow = true;
  scene.add(floor);
  const joint = new MeshStandardMaterial({ color: 0x343637, roughness: 0.9 });
  for (let x = -6.72; x < 7.6; x += 2.24) box(0.008, 0.002, 18.4, x, 0.0004, 0, joint);
  for (let z = -7.5; z < 9; z += 2.5) box(15.56, 0.002, 0.008, 0, 0.0004, z, joint);
  box(15.8, 0.18, 18.6, 0, 4.89, 0, shell);
  for (const [from, to] of [[-7.9, reception.center - 2.55], [reception.center + 2.55, 7.9]]) {
    box(to - from, 4.9, 0.19, (from + to) / 2, 2.45, reception.threshold, shell, receptionScene);
  }
  box(5.10, 1.54, 0.22, reception.center, 4.12, reception.threshold, rib, receptionScene);
  for (const side of [-1, 1]) {
    box(0.18, 3.39, 0.35, reception.center + side * 2.57, 1.695, reception.threshold, steel, receptionScene);
  }
  for (const side of [-1, 1]) {
    box(5.33, 4.9, 0.19, side * 5.225, 2.45, listeningRoom.threshold, shell);
    box(0.22, 3.52, 0.54, side * 2.56, 1.76, listeningRoom.threshold, steel);
  }
  box(5.35, 1.48, 0.34, 0, 4.16, listeningRoom.threshold, rib);
  box(5.12, 0.06, 0.42, 0, 3.41, listeningRoom.threshold, gold);
  for (const side of [-1, 1]) {
    const x = side * 7.75;
    const wallIntervals = side < 0 ? [[-9.25, poolTerrace.center - 2.55], [poolTerrace.center + 2.55, 9.25]] : [[-9.25, 3.15], [8.25, 9.25]];
    for (const [from, to] of wallIntervals) {
      const midpoint = (from + to) / 2;
      if (side > 0 && from < 0) {
        box(0.22, 1.0, to - from, x, 0.5, midpoint, shell);
        box(0.22, 0.61, to - from, x, 4.59, midpoint, shell);
        box(0.22, 3.4, 0.42, x, 2.66, -9.05, shell);
        box(0.22, 3.4, 0.51, x, 2.66, 2.90, shell);
      } else box(0.21, 4.9, to - from, x, 2.45, midpoint, shell);
      box(0.34, 0.16, to - from, x - side * 0.12, 0.14, midpoint, rib);
      box(0.05, 0.027, to - from, x - side * 0.33, 0.24, midpoint, side === -1 ? cyan : gold);
    }
    const panelCenters = side < 0 ? [-6.7, -2.2] : [];
    for (const z of panelCenters) {
      box(0.23, 3.92, 4.16, x - side * 0.08, 2.38, z, panels);
      box(0.13, 3.53, 3.82, x - side * 0.24, 2.4, z, rib);
      box(0.13, 0.045, 3.38, x - side * 0.32, 3.95, z, side === -1 ? cyan : gold);
      box(0.34, 4.87, 0.22, x - side * 0.18, 2.45, z - 2.13, steel);
      for (let slot = 0; slot < 6; slot += 1) {
        box(0.13, 0.045, 2.64, x - side * 0.37, 1.25 + slot * 0.19, z, steel);
      }
    }
    for (const z of [-7.7, -4.5, -1.3, 1.9, 5.1, 8.3]) {
      box(0.07, 0.007, 1.15, side * 4.08, 0.009, z, side === -1 ? steel : gold);
    }
  }
  for (const { art, x, z, angle, scale = 1 } of wallPanels) {
    const frame = new Group();
    frame.position.set(x, 2.72, z);
    frame.rotation.y = angle;
    frame.scale.setScalar(scale);
    box(3.37, 1.86, 0.086, 0, 0, 0, steel, frame, 0.028);
    box(3.27, 1.76, 0.016, 0, 0, 0.047, black, frame, 0.008);
    if(typeof CINEMA!=='undefined'&&CINEMA){
      const id=wallPanels.findIndex(v=>v.art===art);
      collection(frame,id,['Music and performance','ABRSM Grade 6','EchoFlow','Process systems','Trust the signal','Carbon capture','Industry 4.0','Joel Choy'][id],onMaterialLoad);
      scene.add(frame);continue;
    }
    const graphic = texture(840, 440, (context, width, height) => drawWallArt(context, width, height, art));
    const print = new Mesh(new PlaneGeometry(3.18, 1.67),
      new MeshBasicMaterial({ map: graphic, toneMapped: false }));
    print.position.z = 0.059;
    frame.add(print);
    scene.add(frame);
  }
  const { y: windowY, z: windowZ } = plantWindow;
  const { plant: plantScene, updatePlant } = buildPlantExterior({ scene, box, steel, pbr, texture });
  const updateWalk = buildPlantWalk({ plant: plantScene, box, steel, texture, interactables });
  for (const height of [1.01, 4.27]) box(0.24, 0.16, 11.56, 7.17, height, windowZ, black);
  for (const z of [-8.79, -6.51, -4.25, -1.97, 0.31, 2.58]) box(0.18, 3.33, 0.095, 7.2, windowY, z, black);
  box(0.44, 0.085, 11.54, 7.13, 0.943, windowZ, steel);
  const slat = pbr("walnut",{ color:0x95653f, relief:.18,repeats:[.38,2],roughnessRange:[.31,.59] });
  for(let i=0;i<23;i++){
    const x=3.18+i*.162;
    box(.113,4.57,.103,x,2.36,-8.955,slat,scene,.006);
  }
  installAreaLight(scene,[5.03,4.32,-8.53],[5.03,2.8,-8.98],[3.61,.14],0xffb35f,24);
  box(3.83,.12,.47,5,4.48,-8.75,rib);
  linearLight(scene,5,4.39,-8.587,3.65,.098,false,0xffb468,4);
  installAreaLight(scene,[6.94,2.77,-3.3],[2,1.2,-3.3],[10.8,2.46],0x9ad2ff,1.18);
  const roomOptions = { scene, box, lamp, texture, pbr, photograph, interactables, drawers, redraw: onMaterialLoad };
  function collectRoom(group, build) {
    const existing = new Set(scene.children);
    const result = build(roomOptions);
    for (const child of scene.children.filter((item) => !existing.has(item))) group.add(child);
    return result;
  }
  collectRoom(receptionScene, buildReception);
  collectRoom(receptionScene, options => buildLab({ ...options, steel, black }));
  const entranceScene = new Group();
  collectRoom(entranceScene, buildWorkshopEntrance);
  const annexes = { lounge: new Group(), trophy: new Group(), pool: new Group() };
  const { flute, lid } = collectRoom(annexes.lounge, buildListeningRoom);
  collectRoom(annexes.trophy, buildTrophyRoom);
  const updatePool = collectRoom(annexes.pool, buildPoolTerrace);
  box(0.34, 1.45, 5.35, poolTerrace.threshold, 4.16, poolTerrace.center, rib);
  box(0.42, 0.06, 5.12, poolTerrace.threshold, 3.41, poolTerrace.center, gold);
  for (const side of [-1, 1]) {
    box(0.54, 3.52, 0.22, poolTerrace.threshold, 1.76, poolTerrace.center + side * 2.56, steel);
  }
  box(0.34, 1.45, 5.35, trophyRoom.threshold, 4.16, trophyRoom.center, rib);
  box(0.42, 0.06, 5.12, trophyRoom.threshold, 3.41, trophyRoom.center, gold);
  for (const side of [-1, 1]) {
    box(0.54, 3.52, 0.22, trophyRoom.threshold, 1.76, trophyRoom.center + side * 2.56, steel);
  }
  for (const [x, z, angle, label] of [
    [trophyRoom.threshold - 0.183, trophyRoom.center, -Math.PI / 2, "TROPHY ROOM"],
    [trophyRoom.threshold + 0.183, trophyRoom.center, Math.PI / 2, "TROPHY ROOM"],
    [0, listeningRoom.threshold - 0.183, Math.PI, "MUSIC LOUNGE"],
    [poolTerrace.threshold + 0.183, poolTerrace.center, Math.PI / 2, "POOL TERRACE"],
    [poolTerrace.threshold - 0.183, poolTerrace.center, -Math.PI / 2, "COMMAND DECK"],
    [reception.center, reception.threshold + 0.183, 0, "RECEPTION"]
  ]) {
    if(typeof CINEMA!=='undefined'&&CINEMA){
      const marker=plate(2.72,.37,label);marker.position.set(x,3.76,z);
      marker.rotation.y=angle;scene.add(marker);continue;
    }
    const face = texture(730,112,(ctx,w,h)=>{
        ctx.fillStyle = "#15252d";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#f0d5a4";
        ctx.font = "bold 57px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, w / 2, h / 2);
    });
    const sign = new Mesh(new PlaneGeometry(2.72,.37), new MeshStandardMaterial({
      map:face,emissiveMap:face,emissive:0xfff2db,emissiveIntensity:.65,roughness:.34,metalness:.15
    }));
    box(2.765,.415,.036,0,0,-.022,steel,sign,.008);
    sign.position.set(x, 3.76, z);
    sign.rotation.y = angle;
    scene.add(sign);
  }
  const doorSpecs = { scene, box, interactables, panels, steel, rib };
  const entranceGlass = architecturalGlass({ roughness: .12 });
  entranceGlass.opacity = .085;
  const doors = {
    lab: buildSharedDoor({ ...doorSpecs, scene: receptionScene, id: "lab", x: -.19, z: -12.15,
      widthScale: .60, angle: Math.PI / 2, glass: entranceGlass }),
    reception: buildSharedDoor({ ...doorSpecs, id: "reception", x: reception.center, z: reception.threshold }),
    outside: buildSharedDoor({ ...doorSpecs, id: "outside", x: workshopEntrance.center, z: workshopEntrance.threshold, glass: entranceGlass }),
    lounge: buildSharedDoor({ ...doorSpecs, id: "lounge", z: listeningRoom.threshold }),
    trophy: buildSharedDoor({ ...doorSpecs, id: "trophy", x: trophyRoom.threshold, z: trophyRoom.center, angle: Math.PI / 2 }),
    plant: buildSharedDoor({ ...doorSpecs, id: "plant", x: plantWalk.center, z: plantWalk.threshold, widthScale: .44 }),
    pool: buildSharedDoor({ ...doorSpecs, id: "pool", x: poolTerrace.threshold, z: poolTerrace.center, angle: Math.PI / 2 })
  };


  const ceilingTile = texture(288, 288, (ctx, w, h) => {
    ctx.fillStyle = "#898984";
    ctx.fillRect(0, 0, w, h);
    for (let j = 6; j < h; j += 7) {
      for (let i = 6; i < w; i += 7) {
        ctx.fillStyle = "#565954";
        ctx.fillRect(i, j, 2.7, 2.7);
      }
    }
  });
  const acousticCeiling = material(0x7a7974, ceilingTile, 0.82, 0.06, 0.012);
  for (const z of [-6.5, -2.9, 0.75, 4.4, 8.03]) {
    box(15.6, 0.3, 0.24, 0, 4.73, z, rib);
    box(6.1, 0.105, 0.36, 0, 4.65, z + 0.43, black, scene, 0.022);
    linearLight(scene,0,4.57,z+.43,5.65,.129);
    installAreaLight(scene, [0, 4.55, z + 0.43], [0, 0, z + 0.43], [5.65, 0.20], 0xffce90, 8.5);
    for (const side of [-1, 1]) {
      box(3.8, 0.035, 2.59, side * 5.43, 4.765, z - 0.08, acousticCeiling);
      box(3.81, 0.045, 0.052, side * 5.43, 4.744, z + 1.22, rib);
    }
  }
  for(const offset of [-5.23,5.43]) {
    lamp(0xffc48a,1.85,workbench.x+.39,1.60,workbench.z+offset-.16,1.86);
  }
  const { display: overview, alarmDisplay, updateOverview } = buildCommandDeck({ scene, box, texture, lamp, steel, black, pbr, interactables });
  const updateRig = buildPilotRig({ scene, box, texture, steel, black, interactables });
  interactables.push(overview, alarmDisplay);

  interactables.push(buildOperatorDesk({ scene, box, texture, desk: workbench, steel, rib, rubber, pbr,
    interactables, drawers, shiftSeat, redraw: onMaterialLoad }));
  interactables.push(buildPlantModel({ scene, box, location: modelStand, steel, rib, black }));

  interactables.push(...buildCurvedDisplay({ scene, box, black, rib, stations: stations.slice(0, -1), screenTexture }));
  {
    const station = stations.at(-1);
    const group = new Group();
    group.position.set(station.x, station.y, station.z);
    group.rotation.order = "YXZ";
    group.rotation.x = station.angle || 0;
    group.rotation.y = station.yaw || 0;
    scene.add(group);
    box(0.29, 0.035, 0.27, station.x + 0.17, 1.08, station.z, black, scene, 0.012);
    box(0.071, 0.29, 0.13, station.x + 0.16, 1.218, station.z, black, scene, 0.024);
    const frame = new MeshBasicMaterial({ color: 0x29423f });
    box(station.w + 0.19, station.h + 0.18, 0.08, 0, 0, -0.035, frame, group, 0.023);
    const housing = box(station.w + 0.117, station.h + 0.106, 0.122, 0, 0, -0.037, black, group, 0.019);
    housing.castShadow = housing.receiveShadow = true;
    box(station.w + 0.071, station.h + 0.067, 0.019, 0, 0, 0.023, rib, group, 0.006);
    for (let vent = 0; vent < 7; vent += 1) {
      box(0.06, 0.009, 0.009, (vent - 3) * 0.081, -station.h / 2 - 0.029, 0.036, rubber, group, 0.003);
    }
    const display = new Mesh(new PlaneGeometry(station.w, station.h), new MeshBasicMaterial({ map: screenTexture(station), toneMapped: false }));
    display.position.z = 0.035;
    display.userData.station = station;
    display.userData.frame = frame;
    group.add(display);
    const screenGlass = new Mesh(new PlaneGeometry(station.w, station.h), monitorGlass());
    screenGlass.position.z = 0.0365;
    group.add(screenGlass);
    interactables.push(display);
    liveDisplay = display.material.map;
    installPanel(group);
  }
  function updateTank(state) {
    liveMonitor(liveDisplay, state);
    updateOverview(state);
    updatePlant(state);
    updateWalk(state);
    updateRig(state);
    const run = controlCaps.get("run");
    const sensor = controlCaps.get("sensor");
    const alarm = controlCaps.get("acknowledge");
    run.actuator.rotation.x = state.running ? -0.25 : 0.25;
    run.lampMaterial.color.setHex(state.running ? 0x83edc7 : 0xffc482);
    sensor.actuator.rotation.x = state.sensorHeld ? 0.25 : -0.25;
    sensor.lampMaterial.color.setHex(state.sensorHeld ? 0xffc482 : 0x83edc7);
    alarm.lampMaterial.color.setHex(state.alarm === "active" ? 0xff805f
      : state.alarm === "acknowledged" ? 0xffc482 : 0x8bb0bf);
  }
  const deckScene = new Group();
  for (const child of [...scene.children]) {
    if (child !== receptionScene && child !== doors.reception.frame && child !== doors.outside.frame && !child.isHemisphereLight) {
      deckScene.add(child);
    }
  }
  const workshopSky = buildWorkshopCampus(photograph);
  scene.add(deckScene, entranceScene, ...Object.values(annexes), workshopSky);
  deckScene.visible = false;
  for (const annex of Object.values(annexes)) annex.visible = false;
  return { scene, receptionScene, entranceScene, deckScene, plantScene, annexes, workshopSky, interactables, drawers, updateTank, updatePool, doors, flute, lid };
}
