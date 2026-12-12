import { emitter } from "./luminaires.js";
import {
  BoxGeometry, Color, CurvePath, CylinderGeometry, Group, InstancedMesh, LineCurve3,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, QuadraticBezierCurve3,
  RepeatWrapping, SphereGeometry, SpotLight, TubeGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const yardLevel = -1.85;
const up = new Vector3(0, 1, 0);
const point = (coordinates) => new Vector3(...coordinates);

export function buildPlantExterior({ scene, box, steel, pbr, texture }) {
  const plant = new Group();
  plant.name = "Workshop process plant";
  // Keep the process yard clear of the projecting trophy-room wing.
  plant.position.z = -3.65;
  scene.add(plant);

  const stainless = steel.clone();
  stainless.color.setHex(0xaec1ca);
  stainless.metalness = .65;
  stainless.roughness = .29;
  // Use a finer brush pitch on the large shells than on hand-sized finishes.
  const jacket = stainless.clone();
  jacket.map=stainless.map.clone();
  jacket.map.repeat.set(3,6);
  jacket.map.wrapS=jacket.map.wrapT=RepeatWrapping;
  jacket.map.needsUpdate=true;
  jacket.bumpMap=jacket.map;
  jacket.bumpScale=.0012;
  const frame = new MeshStandardMaterial({ color: 0x3f525b, metalness: .31, roughness: .56 });
  const dark = new MeshStandardMaterial({ color: 0x202b33, metalness: .21, roughness: .74 });
  const safety = new MeshStandardMaterial({ color: 0xc99a43, metalness: .14, roughness: .51 });
  const painted = new MeshStandardMaterial({ color: 0x50786c, metalness: .28, roughness: .49 });
  const concrete = new MeshStandardMaterial({ color: 0x6e7676, roughness: .80 });
  const amber = emitter(0xffb869,7);
  const ice = emitter(0xb1ddff,5.5);
  const distantWindows = new MeshBasicMaterial({ color: 0x916849, toneMapped: false });
  const paving = pbr("concrete", { color: 0x5c6570, repeats: [12, 12], relief: .21, roughnessRange: [.70, .92] });
  const yard = box(40, .22, 48, 28, yardLevel - .12, -5, paving, plant);
  yard.receiveShadow = true;

  const cuboid = new BoxGeometry();
  const cylinder = new CylinderGeometry(1, 1, 1, 32);
  const shellGeometry = new CylinderGeometry(1,1,1,96);
  const nut = new CylinderGeometry(1,1,1,6);
  const dome = new SphereGeometry(1, 96, 24);
  const transform = new Object3D();
  const batches = new Map();
  const pipeMeshes = new Map();

  function place(geometry, material, position, size, rotationAxis) {
    transform.position.copy(position);
    transform.scale.set(...size);
    if (rotationAxis) transform.quaternion.setFromUnitVectors(up, rotationAxis);
    else transform.quaternion.identity();
    transform.updateMatrix();
    if (!batches.has(geometry)) batches.set(geometry, new Map());
    const materials = batches.get(geometry);
    if (!materials.has(material)) materials.set(material, []);
    materials.get(material).push(transform.matrix.clone());
  }

  const block = (x, y, z, w, h, d, material) => place(cuboid, material, point([x, y, z]), [w, h, d]);
  const round = (x, y, z, radius, height, material) =>
    place(cylinder, material, point([x, y, z]), [radius, height, radius]);

  function member(a, b, width, material, circular = false) {
    const start = point(a);
    const end = point(b);
    const axis = end.clone().sub(start);
    const length = axis.length();
    place(circular ? cylinder : cuboid, material, start.lerp(end, .5),
      [width, length, width], axis.normalize());
  }

  function pipe(coordinates, radius, material = stainless) {
    const points = coordinates.map(point);
    const path = new CurvePath();
    let from = points[0];
    for (let i = 1; i < points.length - 1; i++) {
      const corner = points[i];
      const next = points[i + 1];
      const bend = Math.min(radius * 2.8, from.distanceTo(corner) * .4, next.distanceTo(corner) * .4);
      const approach = corner.clone().lerp(from, bend / from.distanceTo(corner));
      const departure = corner.clone().lerp(next, bend / next.distanceTo(corner));
      path.add(new LineCurve3(from, approach));
      path.add(new QuadraticBezierCurve3(approach, corner, departure));
      from = departure;
    }
    path.add(new LineCurve3(from, points.at(-1)));
    const tube = new TubeGeometry(path, Math.max(18, Math.ceil(path.getLength() * 5)), radius, 24, false);
    if (!pipeMeshes.has(material)) pipeMeshes.set(material, []);
    pipeMeshes.get(material).push(tube);

    for (const [a, b] of [[points[0], points[1]], [points.at(-1), points.at(-2)]]) {
      const flangeEnd = a.clone().lerp(b, .085 / a.distanceTo(b));
      const axis=flangeEnd.clone().sub(a).normalize();
      const at=d=>a.clone().addScaledVector(axis,d);
      for (const d of [.021,.067])place(cylinder,stainless,at(d),[radius*1.48,.037,radius*1.48],axis);
      place(cylinder,dark,at(.044),[radius*1.42,.01,radius*1.42],axis);
      const radial=new Vector3().crossVectors(axis,Math.abs(axis.y)>.9?new Vector3(1,0,0):up).normalize();
      for(let bolt=0;bolt<8;bolt++){
        const span=radial.clone().applyAxisAngle(axis,bolt*Math.PI/4);
        const r=Math.min(.016,radius*.112);
        place(nut,frame,at(.092).addScaledVector(span,1.26*radius),[r,.017,r],axis);
      }
    }
  }

  function uprightVessel(x, z, diameter, height, skirtHeight) {
    const radius = diameter / 2;
    const bottom = yardLevel + skirtHeight;
    const top = bottom + height;
    block(x, yardLevel + .16, z, diameter + .73, .32, diameter + .73, concrete);
    round(x, (yardLevel + bottom) / 2, z, radius * .83, skirtHeight, frame);
    place(shellGeometry,jacket,point([x,(bottom+top)/2,z]),[radius,height,radius]);
    for (const y of [bottom, top]) {
      place(dome, stainless, point([x, y, z]), [radius, radius * .44, radius]);
      round(x, y, z, radius + .025, .036, frame);
    }
    for (let y = bottom + .92; y < top - .25; y += 1.18) {
      round(x, y, z, radius + .009, .025, frame);
    }
    // Insulation jacket bands, vertical seams and flanged inspection ports.
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4;
      round(x+(radius+.002)*Math.cos(a),bottom+height/2,z+(radius+.002)*Math.sin(a),.009,height,frame);
    }
    for(let y=bottom+.92;y<top-.25;y+=1.18){
      for(const h of [-.022,.022])round(x,y+h,z,radius+.012,.012,stainless);
    }
    const face=x-radius, cy=bottom+height*.52;
    const cap=(d,r,m)=>member([face-d,cy,z],[face-d-.035,cy,z],r,m,true);
    member([face+.07,cy,z],[face-.19,cy,z],.188,stainless,true);
    cap(.13,.24,frame);cap(.18,.237,stainless);cap(.207,.148,dark);
    for(let k=0;k<12;k++){
      const angle=k*Math.PI/6,py=cy+.204*Math.sin(angle),pz=z+.204*Math.cos(angle);
      member([face-.12,py,pz],[face-.234,py,pz],.016,frame,true);
    }
    round(x, top + radius * .43 + .09, z, radius * .19, .21, stainless);
    round(x, top + radius * .43 + .20, z, radius * .24, .048, frame);
  }

  function handrail(x, height, start, end, toeBoard = true) {
    for (const offset of [.54, 1.04]) {
      member([x, height + offset, start], [x, height + offset, end], .024, safety, true);
    }
    for (let z = start; z <= end; z += (end - start) / Math.ceil((end - start) / 1.05)) {
      member([x, height, z], [x, height + 1.04, z], .024, safety, true);
    }
    if (toeBoard) block(x, height + .063, (start + end) / 2, .036, .14, end - start, safety);
  }

  function gallery(x, height, start, end, width) {
    const length = end - start;
    const middle = (start + end) / 2;
    block(x, height - .04, middle, width, .08, length, dark);
    for (const side of [-1, 1]) {
      const edge = x + side * width / 2;
      block(edge, height - .13, middle, .17, .24, length, frame);
      handrail(edge, height, start, end);
    }
    const bays = Math.round(length / 3);
    for (let i = 0; i <= bays; i++) {
      const z = start + .12 + i * (length - .24) / bays;
      for (const dx of [-.43, .43]) {
        const leg = x + dx * width;
        block(leg, (height + yardLevel) / 2, z, .16, height - yardLevel, .16, frame);
        block(leg, yardLevel + .09, z, .31, .18, .31, concrete);
      }
      if (i < bays) {
        const outer = x + width * .43;
        const next = z + (length - .24) / bays;
        member([outer, yardLevel + .29, z], [outer, height - .17, next], .072, frame);
        member([outer, height - .17, z], [outer, yardLevel + .29, next], .072, frame);
      }
    }
    for (let z = start + .13; z < end - .08; z += .25) block(x, height + .005, z, width - .17, .019, .029, frame);
  }

  // Foreground surge vessel, followed by a row of taller columns and condensers.
  const tank = { x: 11.7, z: 1.55, diameter: 2.23, height: 3.75, skirt: .74 };
  uprightVessel(tank.x, tank.z, tank.diameter, tank.height, tank.skirt);
  uprightVessel(13.15, -4.1, 1.38, 6.16, 1.08);
  uprightVessel(14.7, -8.88, 1.16, 5.3, .93);
  uprightVessel(19.1, -1.72, 1.74, 6.8, .96);
  uprightVessel(19.6, -10.4, 2.15, 4.92, .85);
  uprightVessel(23.6, 2.75, 1.47, 7.3, 1.20);
  uprightVessel(25.1, -5.6, 2.04, 6.34, 1.25);
  gallery(10.33, 2.12, -10.15, -2.65, 1.52);
  gallery(16.03, 3.2, -11.15, 3.9, 1.94);
  gallery(22.0, 1.71, -12.45, 6.8, 2.33);

  for (const [x, z, span] of [[15.22, -.95, 3.15], [20.22, -6.8, 3.4]]) {
    place(cylinder, painted, point([x, yardLevel + 1.35, z]), [.50, span, .50], new Vector3(0, 0, 1));
    for (const side of [-1, 1]) {
      place(dome, stainless, point([x, yardLevel + 1.35, z + side * span / 2]), [.50, .50, .20]);
      place(cylinder, frame, point([x, yardLevel + 1.35, z + side * span * .32]),
        [.53, .10, .53], new Vector3(0, 0, 1));
      block(x, yardLevel + .57, z + side * span * .32, .93, 1.13, .32, concrete);
    }
  }
  for (const [height, offset, gauge] of [[3.78, 0, .17], [3.38, -.32, .11], [2.96, .31, .10]]) {
    pipe([[12.2 + offset, .03, -8.88], [12.2 + offset, height, -8.88],
      [12.2 + offset, height, -.06], [15.55 + offset, height, -.06],
      [15.55 + offset, .12, -.06]], gauge);
  }
  pipe([[11.7, 2.7, 1.55], [11.7, 3.06, 1.55], [11.7, 3.06, .46], [15.15, 3.06, .46],
    [15.15, -.18, .46]], .115, painted);
  pipe([[10.60, -.66, 1.80], [9.73, -.66, 1.80], [9.73, -.66, -.12], [9.73, .46, -.12],
    [10.96, .46, -.12]], .14);
  pipe([[13.15, 5.79, -4.1], [13.15, 6.04, -4.1], [16.84, 6.04, -4.1], [16.84, 4.38, -4.1],
    [19.1, 4.38, -4.1], [19.1, 4.38, -2.51]], .145);
  pipe([[19.77, 1.26, -10.4], [20.55, 1.26, -10.4], [20.55, 2.8, -10.4], [20.55, 2.8, 2.75],
    [22.87, 2.8, 2.75]], .15);

  // Instrument risers and cable tray behind the main header.
  for (const x of [15.96,20.86,23.21]) {
    for(let j=0;j<4;j++){
      const px=x+j*.143,h=4.16+j*.207;
      pipe([[px,-1.74,-9.36],[px,h,-9.36],[px,h,.72],[px,-1.74,.72]],.042,j===2?painted:stainless);
      for(let z=-8.7;z<.6;z+=2.64)member([px,h,z],[px,h,z+.087],.067,frame,true);
    }
    for(let z=-8.25;z<.5;z+=3.4){
      block(x-.12,1.67,z,.083,6.96,.083,frame);
      for(let j=0;j<4;j++)block(x+.204,4.09+j*.207,z,.733,.048,.097,dark);
    }
  }

  // Far wall and equipment give the yard a real silhouette through the windows.
  block(30.1, yardLevel + 2.25, -5.15, 5.4, 4.5, 24, frame);
  block(30.0, yardLevel + 4.56, -5.15, 5.8, .20, 24.4, dark);
  for (let z = -16; z <= 6; z += .86) {
    block(27.38, 1.58, z, .055, .96, .60, z % 3 > .62 ? dark : distantWindows);
    block(27.34, 1.58, z, .035, .036, .62, frame);
  }
  for (const [x, z, height] of [[28.7, -15.8, 10.9], [31.1, 5.5, 9.3], [35.2, -7.8, 12.7]]) {
    round(x, yardLevel + height / 2, z, .30, height, frame);
    round(x, yardLevel + height - .12, z, .36, .17, dark);
    round(x, yardLevel + height + .07, z, .045, .10, amber);
  }

  function flood(origin, target, color, intensity) {
    const light = new SpotLight(color, intensity, 26, .77, .67, 2);
    light.position.set(...origin);
    light.target.position.set(...target);
    light.userData.plantLight = true;
    plant.add(light, light.target);
  }
  flood([8.75, 5.2, -3.2], [16, 1.0, -3.2], 0xb5dcff, 335);
  flood([15.5, 5.8, 4.9], [14.0, .3, -.6], 0xffc489, 285);
  flood([22.4, 7.6, -9.7], [21.7, 1.5, -2.8], 0xcee7ff, 390);
  for (const [x, start, end, y] of [[10.8, -9, -.50, 3.18], [16.55, -10.0, 3.5, 4.55], [22.25, -11.8, 5.8, 3.18]]) {
    for (let z = start; z < end; z += 3.35) {
      block(x, y - 1.55, z, .11, 3.1, .11, frame);
      block(x - .22, y, z, .53, .12, .26, dark);
      block(x - .245, y - .066, z, .38, .016, .19, x < 12 ? amber : ice);
    }
  }

  // A local level indicator shows the simulated physical level, even if the
  // console sensor is held. Adjacent beacon mirrors the current alarm state.
  const gaugeX = tank.x - tank.diameter / 2 - .065;
  const gaugeZ = tank.z - .27;
  const gaugeBottom = -.44;
  const gaugeHeight = 2.48;
  const gaugeColor = new MeshBasicMaterial({ color: 0x80d8d4, toneMapped: false });
  const beaconColor = new MeshBasicMaterial({ color: 0x386578, toneMapped: false });
  block(gaugeX, gaugeBottom + gaugeHeight / 2, gaugeZ, .15, gaugeHeight + .19, .31, dark);
  block(gaugeX - .083, gaugeBottom + gaugeHeight / 2, gaugeZ, .018, gaugeHeight, .068, frame);
  for (let division = 0; division <= 10; division++) {
    block(gaugeX - .101, gaugeBottom + gaugeHeight * division / 10, gaugeZ + .061, .012, .018,
      division % 5 === 0 ? .082 : .049, gaugeColor);
  }
  const fill = box(.022, 1, .047, gaugeX - .103, gaugeBottom, gaugeZ, gaugeColor, plant);
  round(gaugeX, tank.height + yardLevel + .91, gaugeZ, .072, .15, beaconColor);
  const label = texture(400, 112, (ctx, width, height) => {
    ctx.fillStyle = "#17262c";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#c5ae79";
    ctx.strokeRect(5, 5, width - 10, height - 10);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f4e6c2";
    ctx.font = "700 51px sans-serif";
    ctx.fillText("T-101", width / 2, 58);
    ctx.font = "600 22px sans-serif";
    ctx.fillText("SURGE TANK", width / 2, 91);
  });
  const plaque = new Mesh(new PlaneGeometry(.81, .22), new MeshBasicMaterial({ map: label, toneMapped: false }));
  plaque.position.set(gaugeX - .05, gaugeBottom + gaugeHeight + .23, gaugeZ);
  plaque.rotation.y = -Math.PI / 2;
  plant.add(plaque);

  for (const [geometry, materials] of batches) {
    for (const [material, matrices] of materials) {
      const mesh = new InstancedMesh(geometry, material, matrices.length);
      for (const [i, matrix] of matrices.entries()) mesh.setMatrixAt(i, matrix);
      mesh.computeBoundingSphere();
      mesh.receiveShadow=true;
      plant.add(mesh);
    }
  }
  for (const [material, geometries] of pipeMeshes) {
    plant.add(new Mesh(mergeGeometries(geometries), material));
    for (const geometry of geometries) geometry.dispose();
  }

  function updatePlant(state) {
    const height = gaugeHeight * Math.min(1, Math.max(0, state.level / 100));
    fill.visible = height > 0;
    fill.scale.y = height;
    fill.position.y = gaugeBottom + height / 2;
    beaconColor.color.set(state.alarm === "active" ? 0xff805f : state.alarm === "acknowledged" ? 0xffc482 : 0x386578);
  }
  updatePlant({ level: 55, alarm: "clear" });
  return { plant, updatePlant };
}
