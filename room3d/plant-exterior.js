import {
  CatmullRomCurve3, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, TubeGeometry, Vector3
} from "three";

export function buildPlantExterior({ scene, box, photo, lamp, black, steel }) {
  // Nearby equipment occupies real world space. The backplate supplies the distant plant.
  const backdrop = new Mesh(new PlaneGeometry(27.4, 13.7), new MeshBasicMaterial({
    map: photo, color: 0xa7b2b7, toneMapped: false
  }));
  backdrop.position.set(15.8, 2.55, -13.25);
  backdrop.rotation.y = -Math.PI / 2;
  scene.add(backdrop);

  const grating = new MeshStandardMaterial({ color: 0x333937, metalness: 0.54, roughness: 0.67 });
  const painted = new MeshStandardMaterial({ color: 0x9b6e3c, metalness: 0.36, roughness: 0.6 });
  const polycarbonate = new MeshBasicMaterial({ color: 0xffd2a1 });
  const flashing = new MeshStandardMaterial({ color: 0x556164, metalness: 0.55, roughness: 0.52 });
  box(8.1, 0.22, 22, 11.85, -1.9, -8.8, black);
  box(7.7, 5.8, 0.35, 11.8, 1.02, 0.57, black);
  for (const [height, radius] of [[0.83, 0.115], [1.78, 0.16], [2.47, 0.061]]) {
    const returnPipe = new Mesh(new CylinderGeometry(radius, radius, 4.1, 24), flashing);
    returnPipe.rotation.z = Math.PI / 2;
    returnPipe.position.set(10.2, height, 0.88);
    scene.add(returnPipe);
    for (const x of [8.69, 10.25, 11.72]) {
      const clamp = new Mesh(new CylinderGeometry(radius * 1.12, radius * 1.12, 0.038, 24), grating);
      clamp.rotation.z = Math.PI / 2;
      clamp.position.set(x, height, 0.88);
      scene.add(clamp);
    }
  }
  for (const [x, z, height, diameter] of [
    [12.5, -7.22, 6.3, 1.10], [10.41, -3.39, 5.55, 0.83], [13.7, -0.7, 4.57, 0.81]
  ]) {
    const column = new Mesh(new CylinderGeometry(diameter * 0.47, diameter * 0.5, height, 40), steel);
    column.position.set(x, -1.78 + height / 2, z);
    scene.add(column);
    for (let i = 1; i <= 4; i += 1) {
      const seam = new Mesh(new CylinderGeometry(diameter * 0.52, diameter * 0.52, 0.034, 40), flashing);
      seam.position.set(x, height * i / 5 - 1.78, z);
      scene.add(seam);
    }
  }
  for (const [height, x, z0, z1] of [[1.45, 9.74, -8.78, -0.1], [2.94, 11.05, -7.2, -3.07]]) {
    const length = z1 - z0;
    box(1.19, 0.077, length, x, height, (z0 + z1) / 2, grating);
    box(0.033, 0.034, length, x - 0.59, height + 0.97, (z0 + z1) / 2, painted);
    box(0.025, 0.026, length, x - 0.59, height + 0.56, (z0 + z1) / 2, painted);
    for (let z = z0 + 0.15; z < z1; z += 0.87) {
      box(0.035, 0.98, 0.037, x - 0.59, height + 0.48, z, painted);
    }
  }
  for (const [offset, radius] of [[0, 0.20], [-0.49, 0.12]]) {
    const route = new CatmullRomCurve3([
      new Vector3(10.78, 0.16 + offset, -8.9),
      new Vector3(10.78, 2.67 + offset, -8.9),
      new Vector3(10.78, 3.04 + offset, -8.53),
      new Vector3(10.78, 3.04 + offset, -2.55),
      new Vector3(10.78, 2.76 + offset, -2.17),
      new Vector3(10.78, 0.51 + offset, -2.17)
    ], false, "centripetal");
    scene.add(new Mesh(new TubeGeometry(route, 52, radius, 18, false), steel));
  }
  for (const z of [-8.66, -5.04, -1.47]) {
    box(0.19, 5.37, 0.21, 10.35, 0.65, z, flashing);
    box(0.44, 0.075, 0.23, 10.04, 2.58, z, flashing, scene, 0.018);
    box(0.33, 0.018, 0.158, 10.02, 2.538, z, polycarbonate);
  }
  lamp(0xc7e1ed, 38, 10.45, 3.56, -4.9, 7.3);
  lamp(0xffc78b, 36, 10.66, 2.51, -1.72, 5.1);
}
