import { BoxGeometry, CatmullRomCurve3, Group, Mesh, MeshStandardMaterial, TubeGeometry, Vector3 } from "three";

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

// Sample a rounded foam core, bow the top and pinch it just inside the welt.
// Keep the underlying box UVs so the existing fabrics follow each panel.
function paddedCore(length, depth, thickness, fabric) {
  const g = new BoxGeometry(length, thickness, depth, 28, 10, 22);
  const pos = g.attributes.position, normal = g.attributes.normal;
  const h = thickness/2, r = h*.82, a = length/2, b = depth/2;
  const clamp = (v,m) => Math.max(-m,Math.min(v,m));
  const point = new Vector3(), n = new Vector3();
  for (let i=0;i<pos.count;i++) {
    point.fromBufferAttribute(pos,i);
    const {x,y,z} = point;
    point.set(clamp(x,a-r),clamp(y,h-r),clamp(z,b-r));
    n.set(x,y,z).sub(point).normalize();
    point.addScaledVector(n,r);
    const u = point.x/a, v = point.z/b;
    const dome = (1-u*u)*(1-v*v);
    const edge = Math.min(a-Math.abs(point.x),b-Math.abs(point.z));
    const crease = .004*Math.exp(-(((edge-.037)/.016)**2));
    const lift = y>0 ? .025*dome-crease : .003*dome;
    point.y += n.y*lift;
    pos.setXYZ(i,point.x,point.y,point.z);
    n.x += Math.abs(n.y)*.05*u*(1-v*v)/a;
    n.z += Math.abs(n.y)*.05*v*(1-u*u)/b;
    n.normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
  }
  const core = new Mesh(g,fabric);
  core.castShadow = core.receiveShadow = true;
  return core;
}

function cushion(box, parent, fabric, length, width, x, y, angle = 0) {
  const pad = new Group();
  pad.position.set(x, y, 0);
  pad.rotation.z = angle;
  parent.add(pad);
  pad.add(paddedCore(length,width,.105,fabric));
  const a = length/2, b = width/2;
  const seam = [];
  for(const [cx,cz,start] of [[a-.043,b-.043,0],[-a+.043,b-.043,1],[-a+.043,-b+.043,2],[a-.043,-b+.043,3]]) {
    for(let j=0;j<=4;j++) {
      const t = (start+j/4)*Math.PI/2;
      seam.push([cx+.043*Math.cos(t),0,cz+.043*Math.sin(t)]);
    }
  }
  tube(pad,seam,.0028,piping,true);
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
  const back = paddedCore(.64,.44,.132,fabric);
  back.position.set(0,.69,-.24);
  back.rotation.x = Math.PI/2+.15;
  chair.add(back);
  back.castShadow = true;
  for (const x of [-.31, .31]) {
    box(.046, .30, .045, x, .182, .26, timber, chair, .010).rotation.z = -x * .24;
    box(.046, .48, .045, x, .244, -.27, timber, chair, .010).rotation.x = .17;
    tube(chair,[[x,.607,-.30],[x,.636,-.18],[x,.638,.055],[x,.625,.254],[x,.61,.293]],.027,timber);
    box(.069,.023,.41,x,.66,.045,fabric,chair,.011).rotation.x=.033;
    box(.037, .225, .042, x, .51, .245, timber, chair, .010);
  }
}
