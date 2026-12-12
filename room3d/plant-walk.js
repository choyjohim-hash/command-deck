import { architecturalGlass } from "./architectural-materials.js";
import { parts, processLines } from "./campus-detail.js";
import { CircleGeometry, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight } from "three";

export const plantWalk = {
  threshold: 1.05, center: 13.8, doorHalfWidth: 1.04,
  entry: { x: 13.8, y: 1.72, z: -.98, yaw: 0 },
};

const landing = { left: 13.05, right: 14.55, north: -5.74, south: plantWalk.threshold };
const crossover = { left: 7.97, right: landing.left, north: landing.north, south: -4.16 };
const columnWalk = { left: crossover.left, right: 9.49, north: -13.18, south: crossover.north };
const walkSections = [landing, crossover, columnWalk];

export function isPlantWalkable(x, z) {
  if (z >= plantWalk.threshold - .32) {
    return Math.abs(x - plantWalk.center) <= .46 && z <= plantWalk.threshold + .36;
  }
  const onDeck = (px, pz) => walkSections.some(({ left, right, north, south }) =>
    px >= left && px <= right && pz >= north && pz <= south);
  return [[0, 0], [-.28, 0], [.28, 0], [0, -.28], [0, .28]]
    .every(([dx, dz]) => onDeck(x + dx, z + dz));
}

export function buildPlantWalk({ plant, box, texture, steel, interactables }) {
  processLines(plant);
  const fittings=parts(plant);
  const walkway = steel.clone();
  walkway.color.setHex(0x7c8790);
  walkway.roughness = .76;
  const rail = new MeshStandardMaterial({ color: 0xac7b35, metalness: .38, roughness: .51 });
  const marking = new MeshStandardMaterial({ color: 0xd4ac55, roughness:.67 });
  const frame = new MeshStandardMaterial({ color: 0x364049, metalness: .42, roughness: .58 });
  const place = (w, h, d, x, y, z, surface) =>
    box(w, h, d, x, y, z - plant.position.z, surface, plant);

  // Raised inspection decks meet the gallery floor at the same level.
  for (const { left, right, north, south } of walkSections) {
    const x = (left + right) / 2;
    const z = (north + south) / 2;
    const w = right - left;
    const d = south - north;
    place(w, .16, d, x, -.083, z, walkway).receiveShadow = true;
    const vertical = d > w;
    const span = vertical ? d : w;
    for (let offset = .45; offset < span - .25; offset += .75) {
      const lineX = vertical ? x : left + offset;
      const lineZ = vertical ? north + offset : z;
      place(vertical ? .13 : .29, .004, vertical ? .29 : .13, lineX, .001, lineZ, marking);
    }
    for (let offset = .62; offset < span; offset += 2.35) {
      const supportX = vertical ? x : left + offset;
      const supportZ = vertical ? north + offset : z;
      place(.22, 1.66, .22, supportX, -.99, supportZ, frame);
      place(.48, .13, .48, supportX, -1.775, supportZ, steel);
    }
  }

  const outline = [
    [landing.left, landing.south], [landing.right, landing.south], [landing.right, landing.north],
    [columnWalk.right, columnWalk.south], [columnWalk.right, columnWalk.north],
    [columnWalk.left, columnWalk.north], [crossover.left, crossover.south], [landing.left, crossover.south],
  ];
  for (let index = 1; index <= outline.length; index++) {
    // The gallery threshold is the only open edge.
    if (index === 1) continue;
    const [ax, az] = outline[index - 1];
    const [bx, bz] = outline[index % outline.length];
    const length = Math.hypot(bx - ax, bz - az);
    const alongX = ax !== bx;
    for (const y of [.52, 1.04]) {
      fittings.cyl(.024,length,rail,(ax+bx)/2,y,(az+bz)/2-plant.position.z,alongX?0:Math.PI/2,0,alongX?Math.PI/2:0);
    }
    const intervals = Math.ceil(length / 1.32);
    for (let post = 0; post < intervals; post++) {
      const t = post / intervals;
      const px=ax+(bx-ax)*t,pz=az+(bz-az)*t-plant.position.z;
      fittings.cyl(.027,1.065,rail,px,.53,pz);
      fittings.cyl(.069,.016,frame,px,.006,pz);
      for(const h of [.048,.52,1.031])fittings.cyl(.035,.07,rail,px,h,pz);
      for(const dir of [-1,1])fittings.cyl(.008,.011,steel,px+dir*.052,.018,pz);
    }
  }
  place(.055, 1.06, .055, landing.left, .53, landing.south, rail);

  // Local analogue indication reads the simulated vessel directly, even on a held network sample.
  const dialZ = -1.96 - plant.position.z;
  const dial = texture(512,512,(c,w,h)=>{
    c.fillStyle="#eeeadd"; c.fillRect(0,0,w,h);
    c.translate(256,256); c.fillStyle="#17262d"; c.textAlign="center";
    for(let i=0;i<=50;i++){
      const a=(i/50-.5)*Math.PI*1.5;
      c.save(); c.rotate(a); c.fillRect(-2,-232,4,i%5?14:27); c.restore();
      if(!(i%5)){
        c.font="bold 28px monospace";
        c.fillText(i*2,174*Math.sin(a),-174*Math.cos(a)+9);
      }
    }
    c.font="bold 26px monospace";c.fillText("LEVEL %",0,95); c.fillText("LI-101",0,147);
  });
  function housing(r,l,x,mat){
    const m=new Mesh(new CylinderGeometry(r,r,l,48),mat);
    m.rotation.z=Math.PI/2; m.position.set(x,1.8,dialZ);plant.add(m);
  }
  housing(.044,.26,12.901,steel);
  housing(.216,.128,13.023,frame);
  housing(.21,.026,13.09,steel);
  const face=new Mesh(new CircleGeometry(.192,64),new MeshStandardMaterial({
    map:dial,roughness:.88,emissiveMap:dial,emissive:0xffffff,emissiveIntensity:.36,
    ...(typeof CINEMA !== "undefined" && CINEMA ? {color:0x383838,emissiveIntensity:.66} : {})}));
  const crystal=new Mesh(new CircleGeometry(.193,64),architecturalGlass({roughness:.19}));
  crystal.material.opacity=.014;
  crystal.rotation.y=Math.PI/2;
  crystal.position.set(13.127,1.8,dialZ);
  plant.add(crystal);
  fittings.ring(.201,.011,steel,13.124,1.8,dialZ,0,Math.PI/2);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    fittings.cyl(.006,.009,frame,13.132,1.8+.202*Math.cos(a),dialZ+.202*Math.sin(a),0,0,Math.PI/2);
  }
  fittings.bake();
  face.position.set(13.104,1.8,dialZ);
  face.rotation.y=Math.PI/2;
  face.userData={inspection:"Read T-101 local gauge",gauge:true};
  interactables.push(face);plant.add(face);
  const needle=box(.006,.166,.007,13.11,1.8,dialZ,new MeshBasicMaterial({color:0xc53713}),plant);
  needle.geometry.translate(0,.069,0);
  housing(.015,.012,13.116,frame);
  const displays = [];
  const markers = [
    { x: 13.13, z: -1.96, angle: Math.PI / 2, title: "01  SURGE VESSEL", subtitle: "T-101  /  LEVEL GAUGE" },
    { x: 11.1, z: -5.65, angle: 0, title: "02  PIPE RACK", subtitle: "PIPEWORK & SUPPORTS" },
    { x: 8.73, z: columnWalk.north - .08, angle: 0, title: "03  COLUMN BAY", subtitle: "LOOK RIGHT TO INSPECT", height: 1.68 },
  ];
  for (const { x, z, angle, title, subtitle, height = 1.42 } of markers) {
    place(.055, height - .96, .055, x, (height + .96) / 2, z, steel);
    if (z < columnWalk.north) place(.055, .06, .13, x, 1.05, z + .04, steel);
    const map = texture(480, 174, (ctx, w, h) => {
      ctx.fillStyle = "#18272c";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#f2d08a";
      ctx.fillRect(0, 0, 8, h);
      ctx.font = "bold 37px monospace";
      ctx.fillText(title, 26, 71, w - 48);
      ctx.font = "24px monospace";
      ctx.fillText(subtitle, 26, 127, w - 48);
    });
    const sign = new Mesh(new PlaneGeometry(.65, .237), new MeshBasicMaterial({ map, toneMapped: false }));
    sign.rotation.y = angle;
    sign.position.set(x + Math.sin(angle) * .04, height, z + Math.cos(angle) * .04 - plant.position.z);
    plant.add(sign);
    if (!title.startsWith("03")) {
      const gauge = title.startsWith("01");
      sign.userData.inspection = gauge ? "Read T-101 local gauge" : "Review inlet and outlet flows";
      sign.userData.gauge = gauge;
      interactables.push(sign);
      displays.push({ map, gauge });
    }
    const gaugeBay=title.startsWith("01");
    const light = new PointLight(0xffdfbb, gaugeBay?1.9:6, 3.2, 2);
    light.position.set(x+(gaugeBay?.42:0),gaugeBay?2.35:1.9,z-plant.position.z+(gaugeBay?.33:0));
    light.userData.plantWalkLight = true;
    plant.add(light);
  }
  return state => {
    needle.rotation.x=(.5-state.level/100)*Math.PI*1.5;
    for (const { map, gauge } of displays) {
      const line = gauge ? "LOCAL " + state.level.toFixed(1) + "%  /  CHECK ↗"
        : "IN " + state.inlet.toFixed(1) + "  OUT " + state.outlet.toFixed(1) + " L/s";
      if (map.userData.lastLine === line) continue;
      map.userData.lastLine = line;
      const ctx = map.image.getContext("2d");
      ctx.fillStyle = "#18272c";
      ctx.fillRect(10, 84, 470, 90);
      ctx.fillStyle = "#a7e7df";
      ctx.font = "bold 29px monospace";
      ctx.fillText(line, 26, 133, 438);
      map.needsUpdate = true;
    }
  };
}
