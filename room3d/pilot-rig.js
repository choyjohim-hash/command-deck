import {
  CatmullRomCurve3, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, TubeGeometry, Vector3,
} from "three";

export const pilotRigFootprint = { x: -3.95, z: .95, width: 1.08, depth: 2.28 };

export function buildPilotRig({ scene, box, texture, steel, black, interactables }) {
  const { x, z } = pilotRigFootprint;
  const rig = new Group();
  rig.name = "Recirculating level test rig";
  rig.position.set(x, 0, z);
  rig.rotation.y = Math.PI / 2;
  scene.add(rig);

  const enamel = new MeshStandardMaterial({ color: 0x243b46, metalness: .36, roughness: .54 });
  const trim = new MeshStandardMaterial({ color: 0xbb9753, metalness: .45, roughness: .42 });
  const glass = new MeshStandardMaterial({
    color: 0xaadbe2, transparent: true, opacity: .21, roughness: .17, depthWrite: false, side: DoubleSide,
  });
  const liquid = new MeshStandardMaterial({ color: 0x20829e, metalness: .12, roughness: .21 });

  const part = (w, h, d, px, py, pz, material, edge = .006) =>
    box(w, h, d, px, py, pz, material, rig, edge);

  function cylinder(radius, height, px, py, pz, material, options = {}) {
    const mesh = new Mesh(new CylinderGeometry(radius, radius, height, 32, 1, options.open ?? false), material);
    mesh.position.set(px, py, pz);
    mesh.rotation.z = options.roll ?? 0;
    rig.add(mesh);
    return mesh;
  }

  function pipe(points, radius, material) {
    const curve = new CatmullRomCurve3(points.map(([px, py, pz]) => new Vector3(px, py, pz)));
    rig.add(new Mesh(new TubeGeometry(curve, 32, radius, 10, false), material));
  }

  function face(w, h, px, py, pz, map) {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, toneMapped: false }));
    mesh.position.set(px, py, pz);
    rig.add(mesh);
  }

  function tag(w, h, px, py, pz, text) {
    const map = texture(Math.round(96 * w / h), 96, (context, width, height) => {
      context.fillStyle = "#1a242a";
      context.fillRect(0, 0, width, height);
      context.fillStyle = "#e4e8de";
      context.font = "bold 42px monospace";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(text, width / 2, height / 2, width - 20);
    });
    face(w, h, px, py, pz, map);
  }

  // Square-tube skid with bolted feet and a shallow containment tray.
  for (const pz of [-.47, .47]) part(2.24, .10, .063, 0, .11, pz, black);
  for (const px of [-1.06, 0, 1.06]) part(.063, .10, .98, px, .11, 0, black);
  part(2.21, .037, .94, 0, .171, 0, steel);
  for (const px of [-1.02, 1.02]) {
    for (const pz of [-.45, .45]) {
      part(.14, .023, .14, px, .024, pz, black);
      cylinder(.019, .025, px, .044, pz, steel);
    }
  }

  // Reservoir, pump and overhead return.
  for (const px of [-.90, -.39]) part(.088, .202, .40, px, .285, -.085, black);
  cylinder(.251, .75, -.65, .481, -.085, enamel, { roll: Math.PI / 2 });
  for (const px of [-1.017, -.28]) cylinder(.254, .039, px, .481, -.085, steel, { roll: Math.PI / 2 });
  cylinder(.058, .062, -.66, .735, -.085, steel);
  tag(.37, .061, -.66, .49, .168, "T-102  RESERVOIR");

  part(.29, .043, .34, -.01, .225, .08, black);
  cylinder(.102, .22, -.025, .346, .08, enamel, { roll: Math.PI / 2 });
  for (const px of [-.102, -.068, -.034, 0]) {
    cylinder(.105, .010, px, .346, .08, black, { roll: Math.PI / 2 });
  }
  cylinder(.078, .066, .107, .346, .08, steel, { roll: Math.PI / 2 });
  tag(.19, .054, -.035, .273, .194, "P-101");

  const tankX = .67;
  const tankZ = -.12;
  const bottom = .57;
  const span = .73;
  for (const px of [.44, .90]) {
    part(.042, .385, .042, px, .365, .069, black);
    part(.042, .385, .042, px, .365, -.306, black);
  }
  for (const py of [bottom - .024, bottom + span + .024]) {
    cylinder(.296, .052, tankX, py, tankZ, steel);
    for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      cylinder(.013, .021, tankX + .268 * Math.cos(angle), py + .028, tankZ + .268 * Math.sin(angle), black);
    }
  }
  const shell = cylinder(.263, span, tankX, bottom + span / 2, tankZ, glass, { open: true });
  shell.renderOrder = 2;
  const water = cylinder(.248, 1, tankX, bottom, tankZ, liquid);
  water.name = "T-101 physical liquid";
  for (const px of [.435, .905]) {
    const rod = cylinder(.012, span, px, bottom + span / 2, -.26, steel);
    rod.castShadow = true;
  }
  part(.055, span, .018, .967, bottom + span / 2, .079, black);
  for (let i = 0; i <= 10; i++) {
    part(i % 5 === 0 ? .037 : .021, .005, .003, .966, bottom + i * span / 10, .091, steel, 0);
  }
  tag(.32, .067, tankX, 1.393, .15, "T-101  TEST VESSEL");
  part(.086, .14, .074, 1.00, 1.195, -.043, enamel);
  tag(.095, .040, 1.00, 1.196, -.004, "LT-101");

  pipe([[-.28, .37, .08], [-.22, .37, .08], [-.19, .347, .08], [-.13, .347, .08]], .029, steel);
  pipe([[.14, .347, .08], [.21, .35, .08], [.24, .42, .08], [.24, 1.35, .08],
    [.25, 1.43, .08], [.31, 1.46, .06], [.64, 1.46, -.12], [.67, 1.42, -.12], [.67, 1.33, -.12]], .026, steel);
  pipe([[.67, .548, -.12], [.67, .435, -.12], [.62, .39, -.18], [-.55, .39, -.43],
    [-.68, .46, -.43], [-.68, .75, -.43], [-.68, .78, -.32], [-.68, .76, -.09]], .031, steel);
  cylinder(.047, .105, .24, .87, .08, steel);
  part(.135, .09, .096, .24, .87, .135, enamel);
  tag(.119, .05, .24, .866, .185, "FIT-101");
  cylinder(.051, .094, .24, 1.079, .08, steel);
  part(.12, .08, .119, .24, 1.08, .143, trim);
  tag(.105, .047, .24, 1.083, .205, "LV-101");
  pipe([[1.00, 1.14, -.06], [1.01, 1.00, -.22], [1.025, .30, -.33],
    [1.00, .215, -.40]], .009, black);

  // Local operator panel faces the deck and leaves the terrace approach open.
  for (const px of [-.95, -.34]) part(.045, .60, .05, px, .49, .33, black);
  part(.77, .40, .14, -.643, .979, .374, enamel, .02);
  tag(.72, .074, -.643, 1.14, .447, "RECIRCULATING LEVEL RIG");
  function paintReadout(context, width, height, state) {
    context.fillStyle = "#101d22";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#b7d1d8";
    context.font = "19px monospace";
    context.fillText("TARGET       TRANSMITTED", 19, 27);
    context.fillStyle = state?.sensorHeld ? "#ffd38d" : "#b1f3d6";
    context.font = "bold 42px monospace";
    const percent = (value) => Number.isFinite(value) ? Math.round(value) + "%" : "--";
    context.fillText(percent(state?.setpoint) + "         " + percent(state?.reported), 19, 75);
    context.font = "18px monospace";
    const signal = state?.sensorHeld ? "SIGNAL HELD" : "LIVE SIGNAL";
    context.fillText((state?.running ? "RUNNING" : "STOPPED") + "  /  " + signal, 19, 110);
  }
  const readout = texture(560, 124, (context, width, height) => paintReadout(context, width, height));
  face(.65, .143, -.643, 1.02, .447, readout);

  const pushButtons = [
    ["lower", "SP −", "Lower setpoint", 0x5c8f99], ["raise", "SP +", "Raise setpoint", 0x5c8f99],
    ["run", "RUN", "Start or stop simulation", 0x3a7662], ["sensor", "HOLD", "Hold or release transmitted level", 0xbb9553],
  ];
  for (const [index, [action, label, title, color]] of pushButtons.entries()) {
    const px = -.903 + index * .173;
    part(.106, .075, .020, px, .891, .45, black);
    const mount = new MeshStandardMaterial({ color, roughness: .48 });
    const actuator = part(.083, .053, .030, px, .891, .466, mount);
    actuator.userData.control = { action, title, actuator, mount, restColor: color, pressDepth: .466, keepView: true };
    interactables.push(actuator);
    tag(.11, .042, px, .83, .447, label);
  }

  // A covered instrument lead crosses only the service gap between bench and skid.
  box(1.78, .028, .104, x - 1.42, .015, z, black, scene, .009);
  for (const offset of [-.044, .044]) {
    box(1.76, .004, .008, x - 1.42, .030, z + offset, trim, scene, .002);
  }
  const plcLead = new CatmullRomCurve3([
    [-6.25, .031, z], [-6.31, .08, z], [-6.32, .25, z], [-6.39, .95, z],
    [-6.45, 1.02, z + .10],
  ].map(([px, py, pz]) => new Vector3(px, py, pz)));
  scene.add(new Mesh(new TubeGeometry(plcLead, 20, .011, 8, false), black));

  let lastReadout;
  return function updateRig(state) {
    const height = Math.max(0, Math.min(100, state.level)) * span / 100;
    water.visible = height > 0;
    water.scale.y = height;
    water.position.y = bottom + height / 2;
    const key = [Math.round(state.setpoint), Math.round(state.reported), state.running, state.sensorHeld].join("|");
    if (key === lastReadout) return;
    lastReadout = key;
    const canvas = readout.image;
    paintReadout(canvas.getContext("2d"), canvas.width, canvas.height, state);
    readout.needsUpdate = true;
  };
}
