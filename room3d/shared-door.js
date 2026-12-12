import { Group, Mesh, MeshStandardMaterial, TubeGeometry, CatmullRomCurve3, Vector3, CylinderGeometry } from "three";

export function buildSharedDoor({ scene, box, interactables, id, x = 0, z, angle = 0, widthScale = 1, panels, steel, rib, glass }) {
  const frame = new Group();
  frame.position.set(x, 0, z);
  frame.rotation.y = angle;
  frame.scale.x = widthScale;
  scene.add(frame);
  const glow = new MeshStandardMaterial({color:0x659583,emissive:0x508c7f,metalness:.24,roughness:.32});
  const seal = new MeshStandardMaterial({color:0x191c1d,roughness:.72});
  const pullPath = new CatmullRomCurve3([[0,-.296,.108],[0,-.296,.165],[0,-.285,.195],
    [0,-.254,.209],[0,.254,.209],[0,.285,.195],[0,.296,.165],[0,.296,.108]].map(p=>new Vector3(...p)));
  const grip = new TubeGeometry(pullPath,38,.022,16);
  const collar = new CylinderGeometry(.042,.045,.024,24);
  box(5.08, 0.008, 0.26, 0, 0.008, 0, steel, frame, 0.003);
  for (const face of [-1, 1]) box(4.95, 0.003, 0.018, 0, 0.013, face * 0.099, rib, frame);
  const leaves = [-1, 1].map((side) => {
    const leaf = new Group();
    leaf.position.set(side * 1.265, 1.69, 0);
    frame.add(leaf);
    const panel = glass
      ? box(2.38, 3.18, .045, 0, 0, 0, glass, leaf)
      : box(2.52, 3.34, 0.145, 0, 0, 0, panels, leaf, 0.026);
    panel.userData.door = id;
    interactables.push(panel);
    if (glass) {
      for (const edge of [-1, 1]) {
        box(.095, 3.34, .145, edge * 1.22, 0, 0, steel, leaf, .012);
        box(2.52, .095, .145, 0, edge * 1.62, 0, steel, leaf, .012);
      }
      box(2.34, .048, .07, 0, -.13, 0, steel, leaf, .006);
    }
    for (const face of [-1, 1]) {
      if (!glass) box(2.22, 2.78, 0.035, 0, 0, face * 0.079, rib, leaf, 0.014);
      const cx=-side*.96;
      box(.14,.73,.019,cx,-.02,face*.105,panels,leaf,.009);
      for(const dy of [-.296,.296]){
        const foot=new Mesh(collar,steel);
        foot.rotation.x=face*Math.PI/2;
        foot.position.set(cx,dy-.02,face*.124);
        leaf.add(foot);
      }
      const handle=new Mesh(grip,steel);
      handle.position.set(cx,-.02,0);
      handle.rotation.y=face<0?Math.PI:0;
      handle.castShadow=handle.receiveShadow=true;
      leaf.add(handle);
      handle.userData.door = id;
      interactables.push(handle);
      box(.026,3.30,.018,-side*1.24,0,face*.074,seal,leaf,.004);
      box(.013,2.87,.012,-side*1.103,0,face*.102,glow,leaf,.004);
    }
    return { side, leaf };
  });

  for (const face of [-1, 1]) {
    const mount = box(0.256, 0.37, 0.08, face * 2.75, 1.56, face * 0.22, steel, frame, 0.028);
    const switchCap = box(0.167, 0.21, 0.075, face * 2.75, 1.56, face * 0.28, glow, frame, 0.025);
    mount.userData.door = switchCap.userData.door = id;
    interactables.push(mount, switchCap);
  }

  let progress = 0;
  return {
    frame,
    setProgress(value) {
      progress = value;
      for (const { side, leaf } of leaves) leaf.position.x = side * (1.265 + 2.49 * progress);
    },
    allowsPassage(x) {
      return Math.abs(x) + 0.36 <= (0.005 + 2.49 * progress) * widthScale;
    }
  };
}
