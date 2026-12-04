import { CatmullRomCurve3, Group, Mesh, MeshStandardMaterial, TubeGeometry, Vector3 } from "three";

const piping = new MeshStandardMaterial({ color: 0x655a4c, roughness: .90 });
const foot = new MeshStandardMaterial({ color: 0x272827, roughness: .87 });

function tube(parent, points, radius, material, closed = false) {
  const geometry = new TubeGeometry(new CatmullRomCurve3(
    points.map((point) => new Vector3(...point)), closed, "centripetal"
  ), 40, radius, 10, closed);
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}

function cushion(box, parent, fabric, length, width, x, y, angle = 0) {
  const pad = new Group();
  pad.position.set(x, y, 0);
  pad.rotation.z = angle;
  parent.add(pad);
  const core = box(length, .105, width, 0, 0, 0, fabric, pad, .046);
  core.castShadow = core.receiveShadow = true;
  const a = length / 2 - .017;
  const b = width / 2 - .016;
  tube(pad, [[-a+.033,0,-b],[a-.033,0,-b],[a,0,-b+.034],[a,0,b-.034],
    [a-.033,0,b],[-a+.033,0,b],[-a,0,b-.034],[-a,0,-b+.034]], .0044, piping, true);
}

export function buildTerraceLounger({ scene, box, item, cloth, metal }) {
  const frame = new Group();
  frame.position.set(item.x, 0, item.z);
  scene.add(frame);
  for (const side of [-1, 1]) {
    const z = side * .335;
    tube(frame, [[-.88,.08,z],[-.85,.19,z],[-.70,.245,z],[.70,.245,z],[.87,.21,z],[.93,.06,z]], .019, metal);
    tube(frame, [[-.69,.29,z],[-.83,.42,z],[-.96,.63,z]], .014, metal);
    tube(frame, [[-.77,.24,z],[-.67,.33,z],[-.69,.49,z]], .010, metal);
    for (const x of [-.88,.92]) box(.082,.029,.069,x,.032,z,foot,frame,.009);
  }
  for (const x of [-.72,.22,.78]) {
    box(.043,.041,.672,x,.222,0,metal,frame,.009).castShadow = true;
  }
  cushion(box, frame, cloth, 1.19, .65, .297, .302);
  cushion(box, frame, cloth, .744, .65, -.579, .504, -.58);
}

export function buildReceptionBench({ scene, box, item, upholstery, timber, metal }) {
  const frame = new Group();
  frame.position.set(item.x, 0, item.z);
  frame.rotation.y = Math.PI / 2;
  scene.add(frame);
  box(item.depth - .055, .067, item.width - .03, 0, .364, 0, timber, frame, .023).receiveShadow = true;
  for (const x of [-.89, .89]) {
    tube(frame, [[x,.081,-.28],[x,.094,-.30],[x,.30,-.30],[x,.33,-.266],
      [x,.33,.266],[x,.30,.30],[x,.094,.30],[x,.081,.28]], .021, metal);
    for (const side of [-1,1]) box(.077,.025,.079,x,.042,side*.284,foot,frame,.008);
  }
  for (const x of [-.79,0,.79]) cushion(box, frame, upholstery, .776, item.width - .04, x, .45);
}

export function buildLoungeChair({ scene, box, item, timber, fabric }) {
  const chair = new Group();
  chair.position.set(item.x, 0, item.z);
  chair.rotation.y = .28;
  scene.add(chair);
  const base = box(.70, .063, .69, 0, .36, 0, timber, chair, .025);
  base.castShadow = base.receiveShadow = true;
  cushion(box, chair, fabric, .66, .64, 0, .45);
  const post = box(.67, .58, .055, 0, .67, -.30, timber, chair, .021);
  post.rotation.x = .15;
  const back = box(.64, .44, .132, 0, .69, -.24, fabric, chair, .049);
  back.rotation.x = .15;
  back.castShadow = true;
  for (const x of [-.31, .31]) {
    box(.046, .30, .045, x, .182, .26, timber, chair, .010).rotation.z = -x * .24;
    box(.046, .48, .045, x, .244, -.27, timber, chair, .010).rotation.x = .17;
    box(.050, .061, .65, x, .62, 0, timber, chair, .018).castShadow = true;
    box(.037, .225, .042, x, .51, .245, timber, chair, .010);
  }
}
