import { CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from "three";
import { poolTerrace } from "./pool-terrace.js";

const briefing = { x: -0.54, z: -1.66, width: 1.42, depth: 3.58 };
const briefingSeats = [-2.92, -0.62].map((z) => ({ x: -1.89, z, width: 0.59, depth: 0.59 }));
const wallCabinet = { x: -0.60, z: -8.34, width: 4.22, depth: 0.76 };
const equipmentRack = { x: 2.28, z: -8.32, width: 1.23, depth: 0.87 };
const serviceBench = { x: -6.65, z: 2.6, width: 0.84, depth: 3.55 };
export const deckFurniture = [briefing, ...briefingSeats, wallCabinet, equipmentRack, serviceBench];

export function buildCommandDeck({ scene, box, texture, lamp, steel, black, pbr }) {
  const graphite = pbr("concrete", { color: 0x6a6860, roughness: 0.95, relief: 0.46, repeats: [0.65, 2.4] });
  const bronze = new MeshStandardMaterial({ color: 0x705437, metalness: 0.49, roughness: 0.59 });
  const timber = pbr("walnut", { color: 0x86725e, roughness: 0.76, relief: 0.40, repeats: [0.65, 2.4] });
  const trim = new MeshBasicMaterial({ color: 0xf6c89e, toneMapped: false });

  for (let z = -8.54; z <= 8.6; z += 1.21) {
    if (Math.abs(z - poolTerrace.center) < 2.55 + 0.585) continue;
    box(0.085, 4.33, 1.17, -7.26, 2.38, z, graphite, scene, 0.012);
  }
  for (let z = -8.29; z < -5.03; z += 0.18) {
    box(0.135, 4.22, 0.065, -7.18, 2.31, z, timber, scene, 0.012);
  }
  for (const z of [-7.72, -4.54, -1.28, 2.12]) {
    box(0.12, 0.016, 0.26, -6.93, 0.02, z, bronze, scene, 0.007);
    box(0.041, 0.008, 0.15, -6.93, 0.031, z, trim);
  }
  for (const z of [-7.45, -3.6, 0.26, 4.12, 7.22]) {
    const downlight = new Mesh(new CylinderGeometry(0.086, 0.086, 0.022, 20), trim);
    downlight.position.set(-2.56, 4.75, z);
    scene.add(downlight);
  }
  for (const z of [-6.25, -1.7, 2.85, 6.7]) {
    box(0.29, 0.105, 3.61, 4.81, 4.61, z, black, scene, 0.018);
    box(0.106, 0.018, 3.46, 4.81, 4.546, z, trim, scene, 0.008);
  }
  lamp(0xffc48b, 43, -6.81, 1.04, -6.9);
  lamp(0xffc48b, 40, -6.81, 1.08, 3.5);
  lamp(0xffd3ab, 38, 5.13, 1.54, 2.12);
  lamp(0xffd3ab, 30, 5.13, 1.54, -7.64);

  const title = texture(980, 170, (ctx, w, h) => {
    ctx.fillStyle = "#222320";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#c1a78f";
    ctx.fillRect(34, h - 17, w - 68, 2);
    ctx.fillStyle = "#f2dfc9";
    ctx.font = "500 54px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.letterSpacing = "8px";
    ctx.fillText("COMMAND DECK", w / 2, h / 2, w - 80);
  });
  box(3.54, 0.58, 0.094, 0, 3.36, -8.91, steel, scene, 0.026);
  const fascia = new Mesh(new PlaneGeometry(3.44, 0.54), new MeshBasicMaterial({ map: title, toneMapped: false }));
  fascia.position.set(0, 3.36, -8.856);
  scene.add(fascia);

  return furnishCommandDeck({ scene, box, texture, steel, black, timber, trim });
}

function furnishCommandDeck({ scene, box, texture, steel, black, timber, trim }) {
  const powderCoat = new MeshStandardMaterial({ color: 0x43494a, roughness: 0.53, metalness: 0.46 });
  const seat = new MeshStandardMaterial({ color: 0x383630, roughness: 0.83 });
  const rubber = new MeshStandardMaterial({ color: 0x1e221f, roughness: 0.92 });
  const status = new MeshBasicMaterial({ color: 0x82ad98 });
  const solid = (width, height, depth, x, y, z, material, radius = 0.016) => {
    const mesh = box(width, height, depth, x, y, z, material, scene, radius);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const graphic = (width, height, x, y, z, map) => {
    const face = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map, toneMapped: false }));
    face.position.set(x, y, z);
    scene.add(face);
    return face;
  };

  const { x: wallX, z: wallZ, width: wallWidth } = wallCabinet;
  solid(wallWidth, 1.31, 0.11, wallX, 2.24, -8.82, powderCoat, 0.037);
  solid(wallWidth - 0.11, 1.20, 0.048, wallX, 2.24, -8.748, black);
  const bezel = new MeshBasicMaterial({ color: 0x29423f });
  box(wallWidth - 0.17, 1.09, 0.008, wallX, 2.24, -8.722, bezel, scene, 0.004);
  const station = { id: "process-overview", title: "Process overview", w: wallWidth - 0.21, h: 1.05 };
  const overview = texture(1320, 344, (c, w, h) => drawOverview(c, w, h, {
    level: 55, reported: 55, label: "No active alarms", alarm: "clear"
  }));
  const display = graphic(station.w, station.h, wallX, 2.24, -8.715, overview);
  display.userData.station = station;
  display.userData.frame = bezel;
  solid(wallWidth, 0.64, 0.71, wallX, 0.43, wallZ, black);
  solid(wallWidth + 0.04, 0.075, 0.76, wallX, 0.78, wallZ, timber);
  solid(wallWidth - 0.16, 0.099, 0.62, wallX, 0.061, wallZ, rubber);
  for (const offset of [-1.56, -0.52, 0.52, 1.56]) {
    box(1.006, 0.52, 0.039, wallX + offset, 0.43, wallZ + 0.37, powderCoat, scene, 0.012);
    box(0.21, 0.018, 0.035, wallX + offset, 0.62, wallZ + 0.398, steel, scene, 0.007);
  }

  const { x: rackX, z: rackZ } = equipmentRack;
  solid(1.18, 2.68, 0.82, rackX, 1.39, rackZ, black, 0.025);
  box(1.10, 0.13, 0.85, rackX, 0.09, rackZ, powderCoat, scene, 0.011);
  box(1.05, 2.43, 0.045, rackX, 1.40, rackZ + 0.43, powderCoat, scene, 0.015);
  const rackFace = texture(640, 1340, (c, w, h) => {
    c.fillStyle = "#181d1d";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#c6c7bd";
    c.font = "36px monospace";
    c.fillText("CONTROL NETWORK", 52, 69);
    for (let row = 0; row < 12; row += 1) {
      const y = 118 + row * 94;
      c.fillStyle = row < 7 ? "#313939" : "#272e2e";
      c.fillRect(19, y, w - 38, 84);
      c.fillStyle = "#101617";
      for (let slot = 0; slot < 14; slot += 1) c.fillRect(54 + slot * 34, y + 28, 24, 29);
      if (row < 7) {
        c.fillStyle = "#94bc9f";
        c.fillRect(548, y + 33, 9, 7);
        c.fillRect(567, y + 33, 9, 7);
      }
    }
  });
  graphic(0.95, 2.31, rackX, 1.41, rackZ + 0.454, rackFace);
  box(0.037, 0.31, 0.07, rackX + 0.545, 1.43, rackZ + 0.46, steel, scene, 0.012);

  const { x, z, width, depth } = briefing;
  solid(width, 0.079, depth, x, 0.92, z, timber, 0.035);
  box(width - 0.13, 0.065, depth - 0.15, x, 0.851, z, powderCoat, scene, 0.011);
  for (const offset of [-1.26, 1.26]) {
    solid(0.089, 0.75, 0.26, x, 0.45, z + offset, powderCoat);
    solid(1.04, 0.059, 0.23, x, 0.065, z + offset, powderCoat);
    box(0.89, 0.025, 0.171, x, 0.018, z + offset, rubber, scene, 0.009);
  }
  const plan = texture(896, 590, (c, w, h) => {
    c.fillStyle = "#b9c6c2";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#20383a";
    c.font = "43px monospace";
    c.fillText("SHIFT HANDOVER", 42, 82);
    c.lineWidth = 3;
    c.strokeStyle = "#627f7c";
    for (let y = 124; y < 560; y += 62) {
      c.beginPath(); c.moveTo(44, y); c.lineTo(w - 44, y); c.stroke();
    }
    c.fillRect(46, 162, 155, 8);
    c.fillRect(46, 224, 234, 8);
    c.fillRect(46, 286, 185, 8);
  });
  const sheet = graphic(0.73, 0.48, x + 0.10, 0.962, z + 0.48, plan);
  sheet.rotation.set(-Math.PI / 2, 0, 0.12);
  box(0.44, 0.033, 0.29, x - 0.24, 0.978, z - 0.42, powderCoat, scene, 0.018);
  box(0.30, 0.008, 0.013, x - 0.24, 0.998, z - 0.37, trim, scene, 0.003);
  for (const { x: seatX, z: seatZ } of briefingSeats) {
    solid(0.47, 0.14, 0.48, seatX, 0.57, seatZ, seat, 0.061);
    solid(0.12, 0.26, 0.47, seatX - 0.19, 0.74, seatZ, seat, 0.051);
    box(0.068, 0.33, 0.067, seatX - 0.20, 0.62, seatZ, powderCoat, scene, 0.012);
    solid(0.067, 0.47, 0.068, seatX, 0.28, seatZ, steel, 0.014);
    solid(0.51, 0.055, 0.51, seatX, 0.032, seatZ, powderCoat, 0.026);
  }

  const { x: benchX, z: benchZ, depth: benchDepth } = serviceBench;
  solid(0.82, 0.064, benchDepth, benchX, 0.97, benchZ, timber);
  solid(0.72, 0.70, benchDepth - 0.12, benchX, 0.47, benchZ, powderCoat);
  solid(0.53, 0.096, benchDepth - 0.24, benchX, 0.06, benchZ, rubber);
  for (const offset of [-1.14, 0, 1.14]) {
    box(0.033, 0.51, 1.07, benchX + 0.38, 0.51, benchZ + offset, black, scene, 0.012);
    box(0.048, 0.018, 0.29, benchX + 0.41, 0.72, benchZ + offset, steel, scene, 0.009);
  }
  for (const offset of [-1.14, 0.73]) {
    box(0.46, 0.295, 0.59, benchX + 0.02, 1.16, benchZ + offset, black, scene, 0.037);
    box(0.018, 0.18, 0.42, benchX + 0.26, 1.17, benchZ + offset, powderCoat, scene, 0.013);
    box(0.019, 0.028, 0.045, benchX + 0.275, 1.22, benchZ + offset - 0.15, status, scene, 0.005);
  }

  return {
    display,
    updateOverview(state) {
      const { width, height } = overview.image;
      drawOverview(overview.image.getContext("2d"), width, height, state);
      overview.needsUpdate = true;
    }
  };
}

function drawOverview(c, w, h, state) {
  c.fillStyle = "#10201e";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#d3dacb";
  c.font = "31px monospace";
  c.fillText("PROCESS OVERVIEW", 49, 59);
  c.fillStyle = "#8dafa5";
  c.font = "19px monospace";
  c.fillText("LIVE TANK SIMULATION", 49, 91);
  c.strokeStyle = "#394d48";
  c.strokeRect(24, 22, w - 48, h - 44);
  c.strokeStyle = "#83a69b";
  c.lineWidth = 3;
  const vessels = [[82, "FEED"], [345, "BUFFER"], [608, "RETURN"]];
  for (const [i, [x, label]] of vessels.entries()) {
    if (i === 1) {
      const fill = 95 * state.level / 100;
      c.fillStyle = "#477f77";
      c.fillRect(x + 6, 242 - fill, 112, fill);
    }
    c.beginPath(); c.roundRect(x, 147, 124, 101, 13); c.stroke();
    c.fillStyle = "#acc5ba";
    c.font = "23px monospace";
    c.fillText(label, x, 282);
    if (i === vessels.length - 1) continue;
    c.beginPath(); c.moveTo(x + 124, 197); c.lineTo(x + 263, 197); c.stroke();
    c.beginPath(); c.arc(x + 182, 197, 16, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(x + 220, 187); c.lineTo(x + 234, 197); c.lineTo(x + 220, 207); c.stroke();
  }
  c.fillStyle = "#182c29";
  c.fillRect(780, 42, 495, 260);
  c.fillStyle = "#acc5ba";
  c.font = "22px monospace";
  c.fillText("TANK LEVEL", 815, 100);
  c.fillText("REPORTED", 1055, 100);
  c.fillStyle = "#dcf4ee";
  c.font = "49px monospace";
  c.fillText(`${state.level.toFixed(1)}%`, 815, 164);
  c.fillText(`${state.reported.toFixed(1)}%`, 1055, 164);
  c.fillStyle = state.alarm === "active" ? "#ffad96" : state.alarm === "acknowledged" ? "#f0bf6e" : "#a5d5bd";
  c.font = "24px monospace";
  c.fillText(state.label, 815, 232, 425);
  c.font = "18px monospace";
  c.fillStyle = "#91a9a3";
  c.fillText("OPEN MONITOR  ↗", 815, 274);
}
