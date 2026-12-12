import { relief, testFinish } from "./instrument-finish.js";
import { cabinet } from "./control-cabinet.js";
import {
  CatmullRomCurve3, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  TubeGeometry, Vector3,
} from "three";

export function buildBenchInstruments({ scene, box, texture, steel, black, powderCoat, bench }) {
  const { x, z } = bench;
  const dial = new MeshStandardMaterial({ color: 0x293236, roughness: .72 });
  const yellow = new MeshStandardMaterial({ color: 0xa58444, roughness: .59 });
  const redLead = new MeshStandardMaterial({ color: 0x9e4239, roughness: .72 });
  const jack = new CylinderGeometry(.012,.014,.044,24);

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
  const ivory = new MeshStandardMaterial({color:0xbcb4a8,roughness:.47});
  box(.38,.34,.65,x-.09,1.175,scopeZ,ivory,scene,.014);
  const scopeFace=relief(testFinish,.636,.326,x+.103,1.175,scopeZ,Math.PI/2,
    [4,6,1250,654,1254,1254],[[810,226,24,34],[945,226,24,34],[1118,162,22,26],
      [1124,273,51,47],[812,367,38,41],[945,367,38,41],[1096,413,26,32],
      [104,581,32,19],[254,581,32,19],...[142,207,276,343,412].map(y=>[700,y,17,9,true])]);
  scene.add(scopeFace);
  const scope = texture(660, 452, (c, w, h) => drawScope(c, w, h));
  labelPlane(.302, .205, x + .104, 1.203, scopeZ + .142, scope);
  for(const dz of [.267,.19]) mountedCylinder(jack, steel, x+.132, 1.049, scopeZ+dz);

  const panelZ = z + .85;
  cabinet(scene,x-.29,1.432,panelZ,Math.PI/2,.828);
  const tag = texture(540, 88, (c, w, h) => {
    c.fillStyle = "#303d44";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#d4e0e3";
    c.font = "bold 41px monospace";
    c.fillText("PLC / I/O TEST RIG", 20, 61);
  });
  box(.029, .116, .85, x - .283, 1.935, panelZ, powderCoat, scene, .004);
  labelPlane(.83, .112, x - .265, 1.935, panelZ, tag);
  box(.34, .043, .48, x + .098, 1.033, panelZ -.23, dial, scene, .012);
  const meter=box(.125,.043,.258,x+.108,1.076,panelZ-.275,yellow,scene,.01);
  meter.rotation.y=.15;
  const fascia=relief(testFinish,.249,.117,0,.0218,0,0,[17,694,1235,1241,1254,1254],
    [[714,966,150,34]]);
  fascia.rotation.order="YXZ";
  fascia.rotation.x=-Math.PI/2;
  fascia.rotation.y=Math.PI/2;
  meter.add(fascia);
  for (const [end, material] of [[-.28, redLead], [-.10, black]]) {
    const line = new CatmullRomCurve3([
      [x + .153, 1.049, scopeZ + (end===-.28?.19:.267)],
      [x+.23,1.038,scopeZ+(end===-.28?.19:.267)],
      [x+(end===-.28?.347:.293),1.026,scopeZ+(end===-.28?.24:.322)],
      [x+(end===-.28?.365:.31),1.026,scopeZ+(end===-.28?.378:.434)],
      [x + .25, 1.026, z + .15 + end],
      [x - .02, 1.042, panelZ + end],
      [x - .234, 1.206, panelZ + end],
    ].map(coords => new Vector3(...coords)));
    scene.add(new Mesh(new TubeGeometry(line, 56, .005, 10, false), material));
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
  c.font = "bold 22px monospace";
  c.fillText("T-101   LEVEL / TRANSMITTER", 25, 29);
  c.font="20px monospace";
  c.fillStyle="#8ad3ae";
  c.fillText("CH1  LEVEL",387,29);
  c.fillStyle="#e9bf76";
  c.fillText("CH2  TX",548,29);
  c.lineWidth=3;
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
