import { panelFace } from "./instrument-finish.js";
import { keyboard } from "./close-detail.js";
import { emitter, linearLight } from "./luminaires.js";
import { patchBay } from "./campus-detail.js";
import { CatmullRomCurve3, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, TubeGeometry, Vector3 } from "three";
import { poolTerrace } from "./pool-terrace.js";
import { buildBenchInstruments } from "./instrument-bench.js";

const shiftConsole = { x: -0.66, z: -1.72, width: 2.22, depth: 1.00 };
export const shiftSeat = { x: -0.66, z: -0.64, width: .88, depth: .94 };
const wallCabinet = { x: -0.60, z: -8.34, width: 4.22, depth: 0.76 };
const equipmentRack = { x: 2.28, z: -8.32, width: 1.23, depth: 0.87 };
const serviceBench = { x: -6.65, z: 2.6, width: 0.84, depth: 3.55 };
const calibrationBench = { x: -3.38, z: -3.76, width: 2.12, depth: .88 };
const diagnosticsIsland = { x: .12, z: 2.77, width: 2.66, depth: 1.28 };
export const deckFurniture = [shiftConsole, shiftSeat, wallCabinet, equipmentRack, serviceBench, calibrationBench, diagnosticsIsland];

export function buildCommandDeck({ scene, box, texture, lamp, steel, black, pbr, interactables }) {
  const graphite = pbr("concrete", { color: 0x6a6860, roughness: 0.95, relief: 0.46, repeats: [0.65, 2.4] });
  const bronze = new MeshStandardMaterial({ color: 0x705437, metalness: 0.49, roughness: 0.59 });
  const timber = pbr("walnut", { color: 0x86725e, roughness: 0.76, relief: 0.40, repeats: [0.65, 2.4] });
  const trim = emitter(0xffdcaa,4.8);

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
    const bezel=new Mesh(new CylinderGeometry(.113,.109,.057,32),bronze);
    bezel.position.set(-2.56,4.775,z);
    scene.add(bezel,downlight);
  }
  for (const z of [-6.25, -1.7, 2.85, 6.7]) {
    box(0.29, 0.105, 3.61, 4.81, 4.61, z, black, scene, 0.018);
    linearLight(scene,4.81,4.53,z,3.46,.106,true,0xffdfbd,4.4);
  }
  lamp(0xffc48b, 43, -6.81, 1.04, -6.9);
  lamp(0xffc48b, 40, -6.81, 1.08, 3.5);
  lamp(0xffbc70, 10, 5.86, 1.62, 2.47);
  lamp(0xffbf76, 12, 5.86, 1.62, -8.06);
  lamp(0xffdfac, 19, -.65, 3.75, -1.4, 6);
  lamp(0xffe1bf, 25, diagnosticsIsland.x, 3.42, diagnosticsIsland.z - .08, 4.7);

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
    ctx.fillText("PROCESS OPERATIONS", w / 2, h / 2, w - 80);
  });
  box(3.54, 0.58, 0.094, 0, 3.36, -8.91, steel, scene, 0.026);
  const fascia = new Mesh(new PlaneGeometry(3.44, 0.54), new MeshBasicMaterial({ map: title, toneMapped: false }));
  fascia.position.set(0, 3.36, -8.856);
  scene.add(fascia);

  return furnishCommandDeck({ scene, box, texture, steel, black, interactables });
}

function furnishCommandDeck({ scene, box, texture, steel, black, interactables }) {
  const powderCoat = new MeshStandardMaterial({ color: 0x43494a, roughness: 0.53, metalness: 0.46 });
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

  const { x: calX, z: calZ, width: calWidth, depth: calDepth } = calibrationBench;
  solid(calWidth, .067, calDepth, calX, .98, calZ, steel, .018);
  solid(1.91, .058, .61, calX, .32, calZ, powderCoat);
  for (const side of [-1, 1]) {
    for (const edge of [-1, 1]) {
      solid(.053, .94, .055, calX + side * .96, .49, calZ + edge * .375, powderCoat);
      solid(.097, .029, .10, calX + side * .96, .029, calZ + edge * .375, rubber);
    }
    solid(1.99, .066, .052, calX, .905, calZ + side * .369, powderCoat);
  }
  solid(1.62, .40, .066, calX, 1.215, calZ - .354, powderCoat);
  const strip = texture(690, 105, (ctx, w, h) => {
    ctx.fillStyle = "#273237";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e3ddc6";
    ctx.font = "bold 44px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("INSTRUMENT CALIBRATION", w / 2, h / 2, w - 40);
  });
  graphic(1.55, .19, calX, 1.31, calZ - .318, strip);
  solid(.76, .025, .45, calX + .54, 1.023, calZ + .045, rubber);
  solid(.43, .115, .22, calX + .49, 1.094, calZ - .025, powderCoat);
  scene.add(panelFace("signal",.423,.085,calX+.49,1.094,calZ+.087));
  solid(.36, .038, .16, calX + .51, 1.165, calZ + .005, black);
  solid(.14, .006, .096, calX + .54, 1.187, calZ - .001, status, .004);
  solid(.50, .29, .46, calX - .46, .494, calZ + .035, black);
  solid(.34, .036, .06, calX - .46, .58, calZ + .278, steel);
  const manifold = new Mesh(new CylinderGeometry(.028, .028, .63, 20), steel);
  manifold.position.set(calX - .46, 1.102, calZ + .012);
  manifold.rotation.z = Math.PI / 2;
  scene.add(manifold);
  for (const offset of [-.64, -.36]) {
    const body = new Mesh(new CylinderGeometry(.041, .039, .10, 16), steel);
    body.position.set(calX + offset, 1.15, calZ + .012);
    scene.add(body);
    solid(.12, .018, .061, calX + offset, 1.207, calZ + .012, rubber);
  }
  const hose = new CatmullRomCurve3([
    [-.16, 1.102, .012], [-.08, 1.099, .041], [.02, 1.045, .18], [.21, 1.048, .21], [.34, 1.09, .08],
  ].map(([x, y, z]) => new Vector3(calX + x, y, calZ + z)));
  scene.add(new Mesh(new TubeGeometry(hose, 20, .012, 8, false), rubber));

  const { x: diagX, z: diagZ, width: diagWidth, depth: diagDepth } = diagnosticsIsland;
  solid(diagWidth, .080, diagDepth, diagX, .99, diagZ, steel, .021);
  solid(diagWidth - .13, .095, diagDepth - .13, diagX, .902, diagZ, powderCoat);
  for (const side of [-1, 1]) {
    const supportX = diagX + side * 1.02;
    solid(.47, .81, .90, supportX, .48, diagZ, powderCoat, .020);
    solid(.41, .093, .81, supportX, .06, diagZ, rubber);
    for (const y of [.30, .54, .77]) {
      solid(.40, .21, .038, supportX, y, diagZ + .464, black);
      solid(.13, .023, .027, supportX, y + .054, diagZ + .492, steel, .007);
    }
  }
  const instrumentX = diagX - .73;
  solid(.98, .67, .43, instrumentX, 1.367, diagZ - .245, black, .023);
  solid(.89, .59, .044, instrumentX, 1.373, diagZ - .010, powderCoat);
  const trace = texture(512, 238, (c, w, h) => {
    drawDiagnostics(c, w, h, { level: 55, reported: 55, reportAge: 0, history: [] });
  });
  const diagnosticsFrame = new MeshBasicMaterial({ color: 0x29423f });
  solid(.755, .369, .010, instrumentX, 1.446, diagZ + .015, diagnosticsFrame, .007);
  const traceDisplay = graphic(.72, .335, instrumentX, 1.446, diagZ + .022, trace);
  traceDisplay.userData.station = { id: "ot-diagnostics", title: "OT diagnostics", w: .72, h: .335 };
  traceDisplay.userData.frame = diagnosticsFrame;
  interactables.push(traceDisplay);
  const diagnosticsButtons = [
    ["lower", "−5%", "Lower setpoint", 0x4f7483],
    ["raise", "+5%", "Raise setpoint", 0x4f7483],
    ["sensor", "HOLD", "Hold or release transmitted level", 0xb4894b],
  ];
  for (const [index, [action, label, title, restColor]] of diagnosticsButtons.entries()) {
    const x = instrumentX + (index - 1) * .238;
    const mount = new MeshStandardMaterial({ color: restColor, roughness: .49 });
    const pressDepth = diagZ + .041;
    const actuator = solid(.176, .057, .046, x, 1.180, pressDepth, mount, .012);
    const tag = texture(220, 70, (c, w, h) => {
      c.fillStyle = "#f1eee6";
      c.font = "bold 44px monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(label, w / 2, h / 2);
    });
    const cap = new Mesh(new PlaneGeometry(.115, .036), new MeshBasicMaterial({ map: tag, transparent: true, toneMapped: false }));
    cap.position.z = .024;
    actuator.add(cap);
    actuator.userData.control = { action, title, actuator, mount, restColor, pressDepth, keepView: true };
    interactables.push(actuator);
  }

  const ioX = diagX + .53;
  const reportLamp = new MeshBasicMaterial({ color: 0x82ad98 });
  solid(1.09, .128, .45, ioX, 1.094, diagZ - .132, black, .020);
  scene.add(panelFace("switch",1.047,.119,ioX,1.094,diagZ+.108));
  const port = n => ioX + (131+79*n-400)*1.047/796;
  const patchLead = new MeshStandardMaterial({color:0x355578,roughness:.54});
  for (const i of [0,1,2]) {
    const a=port(i),b=port(7-i),depth=.47-.083*i;
    for(const cx of [a,b]) {
      solid(.043,.031,.062,cx,1.085,diagZ+.130,rubber,.004);
      solid(.023,.023,.040,cx,1.085,diagZ+.173,patchLead,.005);
      solid(.010,.006,.003,cx-.012,1.124,diagZ+.110,reportLamp,.001);
    }
    const cable=new CatmullRomCurve3([
      [a,1.085,.19],[a+.024,1.060,depth-.05],[a+.102,1.039,depth],
      [b-.102,1.039,depth],[b-.024,1.06,depth-.05],[b,1.085,.19],
    ].map(([x,y,z])=>new Vector3(x,y,diagZ+z)));
    scene.add(new Mesh(new TubeGeometry(cable,36,.006,10,false),patchLead));
  }
  const benchLabel = texture(620, 92, (ctx, w, h) => {
    ctx.fillStyle = "#232f35";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e3ddc6";
    ctx.font = "bold 40px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OT DIAGNOSTICS", w / 2, h / 2);
  });
  solid(1.20, .15, .035, diagX, .79, diagZ + .61, black);
  graphic(1.16, .128, diagX, .79, diagZ + .631, benchLabel);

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
  solid(wallWidth + 0.04, 0.075, 0.76, wallX, 0.78, wallZ, powderCoat);
  solid(wallWidth - 0.16, 0.099, 0.62, wallX, 0.061, wallZ, rubber);
  for (const offset of [-1.56, -0.52, 0.52, 1.56]) {
    box(1.006, 0.52, 0.039, wallX + offset, 0.43, wallZ + 0.37, powderCoat, scene, 0.012);
    box(0.21, 0.018, 0.035, wallX + offset, 0.62, wallZ + 0.398, steel, scene, 0.007);
  }

  const { x: rackX, z: rackZ } = equipmentRack;
  solid(1.18, 2.68, 0.82, rackX, 1.39, rackZ, black, 0.025);
  box(1.10, 0.13, 0.85, rackX, 0.09, rackZ, powderCoat, scene, 0.011);
  box(1.05, 2.43, 0.045, rackX, 1.40, rackZ + 0.43, powderCoat, scene, 0.015);
  patchBay(scene,rackX,rackZ+.454);
  const title=texture(640,76,(c,w,h)=>{
    c.fillStyle="#16191a"; c.fillRect(0,0,w,h);
    c.fillStyle="#dddbd2"; c.font="30px monospace";
    c.fillText("CONTROL NETWORK",28,48);
  });
  graphic(.95,.115,rackX,2.50,rackZ+.455,title);
  for(let i=0;i<12;i++) {
    const y=2.565-(160+i*94)*2.31/1340;
    scene.add(panelFace(i<7?"switch":"cooling",.95,.15,rackX,y,rackZ+.468));
  }
  box(0.037, 0.31, 0.07, rackX + 0.545, 1.43, rackZ + 0.46, steel, scene, 0.012);

  const { x, z, width, depth } = shiftConsole;
  solid(width, .11, depth, x, 1.02, z, steel, .025);
  solid(width - .12, .75, .19, x, .61, z - .35, black);
  for (const side of [-1, 1]) {
    solid(.35, .83, .81, x + side * .89, .47, z - .04, powderCoat);
    solid(.34, .088, .71, x + side * .89, .048, z - .04, rubber);
  }
  solid(1.31, .12, .4, x + .18, 1.12, z - .19, black);
  const alarmHousing = solid(1.36, .64, .15, x + .18, 1.43, z - .23, black, .024);
  const alarmBezel = box(1.29, .57, .022, x + .18, 1.43, z - .149, bezel.clone(), scene, .01);
  const initial = { level: 55, reported: 55, label: "No active alarms", alarm: "clear", running: true, setpoint: 55 };
  const alarmMap = texture(820, 350, (c, w, h) => drawShiftStatus(c, w, h, initial));
  const alarmDisplay = graphic(1.24, .53, x + .18, 1.43, z - .134, alarmMap);
  for (const face of [alarmHousing, alarmBezel, alarmDisplay]) face.rotation.x = -.12;
  alarmDisplay.userData.station = { id: "process-overview", title: "Shift alarm summary", w: 1.24, h: .53 };
  alarmDisplay.userData.frame = alarmBezel.material;
  const key = box(.46, .028, .22, x + .18, 1.088, z + .22, rubber, scene, .011);
  keyboard(scene,texture,key.position.x,1.102,key.position.z);
  box(.20, .24, .125, x - .72, 1.189, z - .02, black, scene, .013);
  box(.11, .037, .019, x - .72, 1.25, z + .05, status, scene, .005);
  box(.034, .31, .034, x - .76, 1.34, z - .05, rubber, scene, .006);

  const { x: benchX, z: benchZ, depth: benchDepth } = serviceBench;
  solid(0.82, 0.064, benchDepth, benchX, 0.97, benchZ, powderCoat);
  solid(0.72, 0.70, benchDepth - 0.12, benchX, 0.47, benchZ, powderCoat);
  solid(0.53, 0.096, benchDepth - 0.24, benchX, 0.06, benchZ, rubber);
  for (const offset of [-1.14, 0, 1.14]) {
    box(0.033, 0.51, 1.07, benchX + 0.38, 0.51, benchZ + offset, black, scene, 0.012);
    box(0.048, 0.018, 0.29, benchX + 0.41, 0.72, benchZ + offset, steel, scene, 0.009);
  }
  const updateInstruments = buildBenchInstruments({ scene, box, texture, steel, black, powderCoat, bench: serviceBench });

  return {
    display, alarmDisplay,
    updateOverview(state) {
      const { width, height } = overview.image;
      drawOverview(overview.image.getContext("2d"), width, height, state);
      overview.needsUpdate = true;
      const alarm = alarmMap.image;
      drawShiftStatus(alarm.getContext("2d"), alarm.width, alarm.height, state);
      alarmMap.needsUpdate = true;
      updateInstruments(state);
      const screen = trace.image;
      drawDiagnostics(screen.getContext("2d"), screen.width, screen.height, state);
      trace.needsUpdate = true;
      reportLamp.color.setHex(state.sensorHeld ? 0xffbc68 : 0x82ad98);
    }
  };
}

function drawDiagnostics(c, w, h, state) {
  c.fillStyle = "#101e23";
  c.fillRect(0, 0, w, h);
  c.font = "21px monospace";
  c.fillStyle = "#c1dcdc";
  c.fillText(`TANK ${state.level.toFixed(1)}%`, 19, 31);
  c.fillStyle = state.sensorHeld ? "#ffcb79" : "#e5eff1";
  c.fillText(`REPORT ${state.reported.toFixed(1)}%`, w * .51, 31);
  c.font = "16px monospace";
  c.fillText(state.sensorHeld ? `HELD  •  ${state.reportAge.toFixed(1)} s old` : "LIVE  /  LAST 30 s", 19, 58);
  const plot = { left: 22, right: w - 20, top: 78, bottom: h - 17 };
  c.strokeStyle = "#24454c";
  c.lineWidth = 1;
  c.beginPath();
  for (let x = plot.left; x <= plot.right; x += 36) {
    c.moveTo(x, plot.top);
    c.lineTo(x, plot.bottom);
  }
  for (let y = plot.top; y <= plot.bottom; y += 35) {
    c.moveTo(plot.left, y);
    c.lineTo(plot.right, y);
  }
  c.stroke();
  const samples = state.history.length > 1 ? state.history : [state, state];
  for (const [key, color, dash] of [
    ["level", "#94e6df", []], ["reported", state.sensorHeld ? "#ffcb79" : "#e5eff1", [8, 6]],
  ]) {
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.setLineDash(dash);
    c.beginPath();
    for (const [index, sample] of samples.entries()) {
      const x = plot.left + (plot.right - plot.left) * (151 - samples.length + index) / 150;
      const y = plot.bottom - (plot.bottom - plot.top) * sample[key] / 100;
      if (index === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  c.setLineDash([]);
}

function drawShiftStatus(c, w, h, state) {
  c.fillStyle = "#131e24";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#a8bbc3";
  c.font = "25px monospace";
  c.fillText("SHIFT CONSOLE  /  T-101", 29, 45);
  c.font = "20px monospace";
  c.fillText("LEVEL", 30, 234);
  c.fillText("SETPOINT", 276, 234);
  c.fillText("CONTROLLER", 526, 234);
  const active = state.alarm === "active";
  c.fillStyle = active ? "#612d25" : "#223037";
  c.fillRect(27, 74, w - 54, 102);
  c.fillStyle = active ? "#ffb8a3" : state.alarm === "acknowledged" ? "#efcb93" : "#d1e0df";
  c.font = "bold 33px monospace";
  c.fillText(state.label, 48, 135, w - 96);
  c.font = "35px monospace";
  c.fillStyle = "#d7e5e9";
  c.fillText(`${state.level.toFixed(1)}%`, 30, 293);
  c.fillText(`${state.setpoint}%`, 276, 293);
  c.fillText(state.running ? "RUNNING" : "HELD", 526, 293);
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
  const vessels = [[82, "FEED"], [345, "T-101"], [608, "OUTLET"]];
  for (const [i, [x, label]] of vessels.entries()) {
    if (i !== 1) {
      const flow = i === 0 ? state.inlet : state.outlet;
      c.fillStyle = "#b3ece5";
      c.font = "22px monospace";
      c.fillText((flow ?? 5).toFixed(2), x + 20, 193);
      c.fillText("L/s", x + 20, 222);
    }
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
