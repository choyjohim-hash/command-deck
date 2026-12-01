import { CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from "three";

export function buildCommandDeck({ scene, box, texture, lamp, steel, black, pbr }) {
  const graphite = pbr("concrete", { color: 0x6a6860, roughness: 0.95, relief: 0.46, repeats: [0.65, 2.4] });
  const bronze = new MeshStandardMaterial({ color: 0x705437, metalness: 0.49, roughness: 0.59 });
  const timber = pbr("walnut", { color: 0x86725e, roughness: 0.76, relief: 0.40, repeats: [0.65, 2.4] });
  const trim = new MeshBasicMaterial({ color: 0xf6c89e, toneMapped: false });

  for (let z = -8.54; z <= 8.6; z += 1.21) {
    box(0.085, 4.33, 1.17, -7.26, 2.38, z, graphite, scene, 0.012);
  }
  for (let z = -8.29; z < -5.03; z += 0.18) {
    box(0.135, 4.22, 0.065, -7.18, 2.31, z, timber, scene, 0.012);
  }
  for (const z of [-7.72, -4.54, -1.28, 2.12, 5.57]) {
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
}
