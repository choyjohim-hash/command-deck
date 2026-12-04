import {
  CatmullRomCurve3, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  TubeGeometry, Vector3,
} from "three";

export function buildBenchInstruments({ scene, box, texture, steel, black, powderCoat, bench }) {
  const { x, z } = bench;
  const dial = new MeshStandardMaterial({ color: 0x293236, roughness: .72 });
  const blue = new MeshStandardMaterial({ color: 0x325269, roughness: .65 });
  const yellow = new MeshStandardMaterial({ color: 0xa58444, roughness: .59 });
  const redLead = new MeshStandardMaterial({ color: 0x9e4239, roughness: .72 });
  const green = new MeshBasicMaterial({ color: 0x8ad4a7 });
  const knob = new CylinderGeometry(.029, .031, .029, 16);
  const jack = new CylinderGeometry(.017, .017, .019, 16);

  function mountedCylinder(geometry, material, bx, by, bz) {
    const part = new Mesh(geometry, material);
    part.position.set(bx, by, bz);
    part.rotation.z = Math.PI / 2;
    scene.add(part);
  }

  function labelPlane(width, height, bx, by, bz, map) {
    const face = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map, toneMapped: false }));
    face.rotation.y = Math.PI / 2;
    face.position.set(bx, by, bz);
    scene.add(face);
  }

  const scopeZ = z - .94;
  box(.38, .34, .80, x - .09, 1.175, scopeZ, powderCoat, scene, .027);
  box(.04, .30, .74, x + .113, 1.176, scopeZ, black, scene, .012);
  box(.039, .21, .49, x + .139, 1.195, scopeZ + .092, dial, scene, .007);
  const scope = texture(660, 245, (c, w, h) => drawScope(c, w, h));
  labelPlane(.465, .191, x + .16, 1.195, scopeZ + .092, scope);
  for (const y of [1.127, 1.205, 1.276]) mountedCylinder(knob, steel, x + .161, y, scopeZ - .267);
  mountedCylinder(jack, green, x + .164, 1.087, scopeZ + .260);
  mountedCylinder(jack, steel, x + .164, 1.087, scopeZ + .18);

  const panelZ = z + .85;
  box(.033, .42, .95, x - .29, 1.24, panelZ, powderCoat, scene, .008);
  box(.058, .034, .86, x - .255, 1.21, panelZ, steel, scene, .004);
  for (const [i, width] of [.19, .13, .13, .092, .092].entries()) {
    const offset = panelZ + .35 - i * .158;
    box(.1, .23, width - .025, x - .205, 1.24, offset, i < 3 ? blue : dial, scene, .009);
    box(.011, .052, width * .65, x - .148, 1.286, offset, steel, scene, .002);
    for (const y of [1.165, 1.318]) mountedCylinder(jack, i < 3 ? green : steel, x - .145, y, offset);
  }
  const tag = texture(540, 88, (c, w, h) => {
    c.fillStyle = "#303d44";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#d4e0e3";
    c.font = "bold 41px monospace";
    c.fillText("PLC / I/O TEST RIG", 20, 61);
  });
  box(.029, .116, .85, x - .283, 1.494, panelZ, powderCoat, scene, .004);
  labelPlane(.83, .112, x - .265, 1.494, panelZ, tag);
  box(.34, .043, .48, x + .098, 1.033, panelZ -.23, dial, scene, .012);
  const meter = box(.136, .043, .216, x + .108, 1.072, panelZ - .275, yellow, scene, .01);
  meter.rotation.y = .15;
  box(.071, .006, .069, x + .108, 1.098, panelZ - .236, dial, scene, .004);
  for (const [end, material] of [[-.28, redLead], [-.10, black]]) {
    const line = new CatmullRomCurve3([
      [x + .17, 1.088, scopeZ + .241 + end * .24],
      [x + .32, 1.044, scopeZ + .29 + end],
      [x + .26, 1.041, z + .15 + end],
      [x - .02, 1.042, panelZ + end],
      [x - .14, 1.166, panelZ + end],
    ].map(coords => new Vector3(...coords)));
    scene.add(new Mesh(new TubeGeometry(line, 25, .009, 6, false), material));
  }
  return (state) => {
    const { width, height } = scope.image;
    drawScope(scope.image.getContext("2d"), width, height, state.history);
    scope.needsUpdate = true;
  };
}

function drawScope(c, w, h, history = []) {
  c.fillStyle = "#102027";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#33505a";
  c.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const x = 24 + i * (w - 48) / 8;
    c.beginPath(); c.moveTo(x, 45); c.lineTo(x, h - 21); c.stroke();
  }
  for (let i = 0; i <= 4; i++) {
    const y = 45 + i * (h - 66) / 4;
    c.beginPath(); c.moveTo(24, y); c.lineTo(w - 24, y); c.stroke();
  }
  c.fillStyle = "#c9dedf";
  c.font = "18px monospace";
  c.fillText("T-101   LEVEL / TRANSMITTER", 25, 29);
  for (const [key, color] of [["level", "#8ad3ae"], ["reported", "#e9bf76"]]) {
    const values = history.length > 1 ? history : [{ [key]: 55 }, { [key]: 55 }];
    c.strokeStyle = color;
    c.setLineDash(key === "reported" ? [9, 6] : []);
    c.beginPath();
    values.forEach((sample, i) => {
      const x = 24 + (w - 48) * i / (values.length - 1);
      const y = h - 21 - (h - 66) * sample[key] / 100;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    });
    c.stroke();
  }
  c.setLineDash([]);
}
