import { panelFace } from "./instrument-finish.js";
import { linearLight } from "./luminaires.js";
import { cabinet } from "./control-cabinet.js";
import { LatheGeometry, Vector2, Mesh, MeshStandardMaterial, MeshBasicMaterial, CylinderGeometry, Vector3,
  TubeGeometry, CatmullRomCurve3, PlaneGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const lab = {
  threshold: -.19, center: -12.15, doorHalfWidth: 1.48,
  entry: { x: 1.74, y: 1.79, z: -11.24, yaw: -.42 }
};
export const labFurniture = [
  { x: 3.62, z: -17.41, width: 6.72, depth: 1.23 },
  { x: 3.58, z: -14.36, width: 3.08, depth: 1.24 },
  { x: 6.75, z: -12.42, width: 1.22, depth: 4.36 }
];

export function buildLab({ scene, box, texture, steel, black, pbr, lamp, interactables }) {
  const enamel = new MeshStandardMaterial({ color: 0xd7dedb, roughness: .36 });
  const trim = new MeshStandardMaterial({ color: 0x22585e, roughness: .43 });
  const blue = new MeshStandardMaterial({ color: 0x2771bb });
  const glass = new MeshStandardMaterial({ color: 0xaee3eb, transparent: true, opacity: .23, depthWrite: false, roughness: .17 });
  const lens = new MeshBasicMaterial({ color: 0xf1ffff });
  const stone = pbr("concrete", { color: 0xb6c3c3, relief: .09, repeats: [3, 3], roughnessRange: [.38,.58] });
  const pieces = [];
  let instrument;
  function add(mesh) {
    mesh.userData.instrument = instrument;
    pieces.push(mesh);
    return mesh;
  }
  function block(w,h,d,x,y,z,material,edge = 0) {
    return add(box(w,h,d,x,y,z,material,scene,edge));
  }
  function tube(radius,height,x,y,z,material) {
    const mesh = new Mesh(new CylinderGeometry(radius,radius,height,24),material);
    mesh.position.set(x,y,z);
    return add(mesh);
  }
  function pipe(points, radius, material) {
    const curve = new CatmullRomCurve3(points.map(point => new Vector3(...point)));
    add(new Mesh(new TubeGeometry(curve, 36, radius, 10), material));
  }
  function turned(profile,x,y,z,material) {
    const shape=new LatheGeometry(profile.map(([r,h])=>new Vector2(r,h)),40);
    const mesh=add(new Mesh(shape,material));
    mesh.position.set(x,y,z);
    return mesh;
  }
  function panel(title,subtitle,x,y,z,width,angle=0) {
    const map = texture(768,160,(c,w,h) => {
      c.fillStyle = "#102931";
      c.fillRect(0,0,w,h);
      c.fillStyle = "#92ddd4";
      c.fillRect(0,0,10,h);
      c.font = "600 55px sans-serif";
      c.fillText(title,32,70,w-54);
      c.fillStyle = "#e2e9eb";
      c.font = "33px monospace";
      c.fillText(subtitle,32,128,w-54);
    });
    const mesh = new Mesh(new PlaneGeometry(width,width*160/768),new MeshBasicMaterial({map,toneMapped:false}));
    mesh.rotation.y = angle;
    mesh.position.set(x,y,z);
    add(mesh);
  }

  block(7.7,.14,9,-.19+3.85,-.07,-13.65,stone);
  const wall=pbr("plaster",{color:0x87969b,repeats:[3,2],relief:.17,roughnessRange:[.53,.7]});
  block(7.7,.13,9,3.66,4.32,-13.65,enamel);
  block(.14,4.32,9,7.48,2.16,-13.65,wall);
  for (const z of [-18.11,-9.32]) {
    block(7.55,4.32,.12,3.65,2.16,z,wall);
    block(7.55,.14,.18,3.65,.07,z,trim);
  }
  for(let x=.12;x<7.4;x+=1.2)block(.014,4.2,.015,x,2.1,-18.05,black);
  for(const y of [1.04,2.87,3.61])block(7.48,.054,.065,3.65,y,-18.022,steel);
  for(const y of [3.78,3.92])tube(.048,7.45,3.65,y,-17.86,steel).rotation.z=Math.PI/2;
  for(const x of [.46,2.34,4.76,6.65])block(.04,.56,.23,x,3.9,-17.94,black);
  for (const x of [1.1,3.6,6.1]) {
    block(.44,.12,7.8,x,3.99,-13.65,steel);
    linearLight(scene,x,3.902,-13.65,7.76,.33,true,0xddecff,3.8);
    for (const z of [-16.8,-10.5]) tube(.016,.3,x,4.14,z,black);
  }
  for (const z of [-15.85,-11.5]) lamp(0xf1faff,39,3.8,3.4,z,8);
  for (const x of [.35,.54,.72]) tube(.068,8.58,x,3.62,-13.67,steel).rotation.x=Math.PI/2;
  const contact = new MeshBasicMaterial({
    map: texture(256,256,c => {
      c.fillStyle = "#091015";
      c.shadowColor = "#091015";
      c.shadowBlur = 16;
      c.fillRect(24,24,208,208);
    }), transparent:true, depthWrite:false, opacity:.58
  });
  function shadow(x,z,w,d,y=.939){
    const shade=new Mesh(new PlaneGeometry(w,d),contact);
    shade.rotation.x=-Math.PI/2;
    shade.position.set(x,y,z);
    scene.add(shade);
  }
  for(const x of [2.55,4.59])shadow(x,-14.3,.53,.53);
  shadow(3.57,-13.97,.65,.32);
  shadow(3.57,-14.32,2.95,.41);
  shadow(1.375,-17.31,1.52,.83);
  shadow(5.175,-17.43,2.81,1.18);
  shadow(2.67,-16.99,.55,.2,.94);
  for (const [i,b] of labFurniture.entries()) {
    const shade = new Mesh(new PlaneGeometry(b.width*1.16,b.depth*1.23),contact);
    shade.rotation.x = -Math.PI/2;
    shade.position.set(b.x,.003,b.z);
    scene.add(shade);
    const {x,z,width,depth}=b;
    block(width,.075,depth,x,.9,z,black,.012);
    block(width-.1,.79,depth-.1,x,.44,z,enamel,.012);
    block(width-.14,.1,depth-.15,x,.05,z,black);
    if (i===2) continue;
    const n=Math.round(width/.56);
    for (let j=0;j<n;j++) {
      const px=x-width/2+(j+.5)*width/n;
      for (const [y,h] of [[.37,.5],[.73,.19]]) {
        block(width/n-.022,h,.024,px,y,z+depth/2-.035,trim,.008);
        block(.19,.018,.045,px,y+h/2-.062,z+depth/2,steel,.005);
      }
    }
  }
  cabinet(scene,3.39,1.91,-18.026,0,.86);
  const brass=new MeshStandardMaterial({color:0xbd914c,metalness:.67,roughness:.31});
  const rubber=new MeshStandardMaterial({color:0x20252a,roughness:.78});
  for (let i=0;i<6;i++) {
    const x=3.15+i*.08;
    tube(.021,.06,x,1.46,-17.956,brass);
    pipe([[x,1.46,-17.956],[x,1.32,-17.94],[x-.12,1.18-i*.028,-17.88],
      [2.8,1.14-i*.025,-17.89],[2.14,1.16-i*.028,-17.78],[1.83,1.24,-17.58]],.008,i%2?blue:rubber);
  }
  instrument="Liquid chromatography";
  panel("Liquid chromatography","LC–01    /    Sample analysis",1.73,3.245,-18.035,2.53);
  const labels=["A","B","C"].map(id=>new MeshStandardMaterial({
    roughness:.68, map:texture(640,104,(ctx,w,h)=>{
      ctx.fillStyle="#e3dfd3";ctx.fillRect(0,0,w,h);
      ctx.fillStyle="#243035";ctx.font="bold 54px monospace";
      ctx.fillText(id,266,70);ctx.font="bold 17px monospace";
      ctx.fillText("MOBILE",311,46);ctx.fillText("PHASE",311,66);
      ctx.fillRect(257,79,124,2);
    })
  }));
  for (const x of [1.05,1.72]) {
    for(let i=0;i<4;i++) {
      const y=1.05+.228*i;
      block(.54,.22,.65,x,y,-17.31,enamel,.013);
      block(.514,.122,.018,x,y,-16.98,black,.005);
      add(panelFace(i%2?"pump":"cooling",.51,.112,x,y,-16.969));
      if(i%2) {
        const px=x-.081;
        tube(.009,.018,px,y-.006,-16.955,brass).rotation.x=Math.PI/2;
        pipe([[px,y-.006,-16.95],[px,y-.008,-16.90],[px-.046,y-.09,-16.885],
          [x-.234,y-.077,-16.905],[x-.284,y+.02,-17.04],[x-.28,y+.08,-17.48],
          [x-.24,y+.075,-17.54]],.003,rubber);
      }
    }
    for (let j=-1;j<=1;j++) {
      const bx=x+j*.15;
      turned([[.001,0],[.059,0],[.065,.009],[.065,.15],[.062,.168],[.05,.18],[.031,.191],[.026,.204],[.026,.226]],bx,1.852,-17.3,glass);
      tube(.061,.083+j*.025,bx,1.901+j*.0125,-17.3,trim);
      const label=tube(.066,.055,bx,1.962,-17.3,labels[j+1]);
      label.rotation.y=Math.PI+j*.21;
      tube(.034,.045,bx,2.09,-17.3,blue);
      for(let k=0;k<18;k++){
        const angle=k*Math.PI/9;
        tube(.0017,.033,bx+.034*Math.cos(angle),2.09,-17.3+.034*Math.sin(angle),blue);
      }
      tube(.009,.023,bx,2.12,-17.3,steel);
      pipe([[bx,2.1,-17.3],[bx,2.19,-17.4],[x+.29,2.16,-17.6],[x+.285,1.1,-17.48]],.005,trim);
    }
  }
  block(.87,.53,.06,2.67,1.42,-17.35,black,.018);
  block(.06,.44,.06,2.67,1.15,-17.43,steel);
  panel("LC–01","Detector / UV absorbance",2.67,1.44,-17.31,.81);
  block(.45,.026,.15,2.67,.96,-16.99,black,.01);
  instrument="Automated sampling";
  panel("Automated sampling","AS–02    /    Sample handling",5.22,3.245,-18.035,2.65);
  for (const x of [4.04,6.31]) for(const z of [-17.86,-16.99]) block(.049,1.25,.049,x,1.56,z,steel);
  block(2.34,.14,.96,5.175,2.18,-17.43,trim,.016);
  block(2.21,.015,.09,5.175,2.101,-17.06,lens);
  block(2.2,1.07,.012,5.175,1.56,-16.99,glass);
  for(const z of [-17.39,-17.56]) tube(.033,2.25,5.175,1.95,z,steel).rotation.z=Math.PI/2;
  block(.36,.45,.34,5.48,1.77,-17.46,enamel,.022);
  for(let j=0;j<6;j++) {
    const x=5.35+j*.05;
    tube(.009,.308,x,1.395,-17.4,steel);
    tube(.017,.056,x,1.522,-17.4,black);
    turned([[.002,0],[.009,.06],[.009,.08]],x,1.17,-17.4,glass);
    pipe([[x,1.91,-17.34],[x,2.026,-17.31],[5.81,2.02,-17.26+j*.012],
      [6.22,1.88,-17.39+j*.012]],.004,j%2?trim:rubber);
  }
  for (const x of [4.52,5.2,5.88]) {
    block(.55,.065,.58,x,.98,-17.4,black);
    for(let a=0;a<5;a++) for(let b=0;b<5;b++) {
      const px=x-.2+a*.1,pz=-17.6+b*.1;
      tube(.032,.14,px,1.07,pz,glass);
      tube(.029,.055+.006*((a+b)%4),px,1.036,pz,trim);
      tube(.033,.031,px,1.103,pz,enamel);
      tube(.035,.026,x-.2+a*.1,1.15,-17.6+b*.1,blue);
    }
  }
  instrument="Flow measurement";
  const stainless=steel;
  for (const x of [2.43,4.72]) block(.056,1.2,.056,x,1.54,-14.56,steel);
  block(2.35,.07,.08,3.575,2.12,-14.56,steel);
  panel("Flow measurement","FT–03    /    Acoustic test section",3.575,2.126,-14.51,.95);
  for (const x of [2.55,4.59]) {
    tube(.205,.635,x,1.285,-14.3,glass);
    for(const y of [.976,1.604]) tube(.219,.046,x,y,-14.3,steel);
    tube(.039,.61,x,1.3,-14.3,trim);
    turned([[.215,0],[.214,.015],[.201,.033],[.16,.059],[.102,.078],[.049,.091],[.049,.143],[.002,.143]],x,1.623,-14.3,stainless);
    tube(.065,.025,x,1.764,-14.3,brass);
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5;
      const px=x+.211*Math.sin(a),pz=-14.3+.211*Math.cos(a);
      tube(.007,.677,px,1.293,pz,steel);
      tube(.014,.021,px,1.636,pz,rubber);
    }
    for(let i=0;i<11;i++)block(i%5===0?.052:.023,.004,.006,x,1.021+.052*i,-14.093,black);
    pipe([[x,1.775,-14.3],[x,1.853,-14.3],[x,1.88,-14.4],[x,1.88,-14.56],
      [x,1.815,-14.67],[x,.954,-14.67]],.018,steel);
  }
  for (const y of [1.17,1.51]) {
    tube(.043,1.74,3.57,y,-14.3,steel).rotation.z=Math.PI/2;
    for(const x of [2.86,3.23,3.91,4.29]) {
      turned([[.043,-.065],[.051,-.057],[.052,-.033],[.079,-.029],[.079,-.003],[.071,0],[.079,.003],[.079,.029],[.052,.033],[.051,.057],[.043,.065]],x,y,-14.3,stainless).rotation.z=Math.PI/2;
      for(let i=0;i<6;i++)tube(.008,.079,x,y+.066*Math.sin(i*Math.PI/3),-14.3+.066*Math.cos(i*Math.PI/3),brass).rotation.z=Math.PI/2;
    }
  }
  for (const x of [3.35,3.78]) {
    tube(.062,.091,x,1.51,-14.3,rubber).rotation.z=Math.PI/2;
    turned([[.045,0],[.047,.021],[.058,.026],[.058,.102],[.053,.112],[.001,.112]],x,1.51,-14.255,blue).rotation.x=Math.PI/2;
    tube(.021,.05,x,1.572,-14.21,brass);
    pipe([[x,1.593,-14.21],[x+.046,1.64,-14.12],[x+.065,1.31,-14.006],[3.57+(x-3.57)*.59,1.205,-14.02],[3.57+(x-3.57)*.59,1.173,-14.02]],.008,black);
  }
  block(.51,.236,.23,3.57,1.06,-13.97,black,.018);
  for (const x of [3.44,3.694])tube(.018,.042,x,1.192,-14.02,brass);
  const display=texture(850,360,(c,w,h)=>{
    c.fillStyle="#091621";c.fillRect(0,0,w,h);
    c.strokeStyle="#224250";
    for(let i=0;i<20;i++)c.strokeRect(i*44,0,44,h);
    for(let i=0;i<9;i++)c.strokeRect(0,i*44,w,44);
    for(const i of [0,1]){
      c.strokeStyle=c.fillStyle=i?"#ffbf69":"#73eddf";c.lineWidth=3;
      c.font="bold 25px monospace";c.fillText("CH "+(i+1)+"   /   REFERENCE TRACE",20,36+i*166);
      c.beginPath();
      for(let j=0;j<w;j++){
        const u=j-i*61;
        c.lineTo(j,109+i*166+Math.sin(u*.16)*(6+55*Math.exp(-((u-330)**2)/7500))+Math.sin(u*.29)*4);
      }
      c.stroke();
    }
  });
  const screen=add(new Mesh(new PlaneGeometry(.347,.154),new MeshBasicMaterial({map:display,toneMapped:false})));
  screen.position.set(3.526,1.06,-13.853);
  for(const y of [1.014,1.102])tube(.03,.041,3.765,y,-13.839,steel).rotation.x=Math.PI/2;
  instrument=undefined;
  panel("Instrumentation","01   /   Research laboratory",7.39,2.53,-12.48,2.67,-Math.PI/2);
  for(const z of [-13.74,-12.45,-11.16]) {
    block(.55,.42,.82,6.96,1.15,z,enamel,.024);
    block(.016,.324,.76,6.676,1.16,z,black);
    add(panelFace("signal",.75,.137,6.666,1.235,z,-Math.PI/2));
    add(panelFace("cooling",.75,.14,6.666,1.085,z,-Math.PI/2));
  }

  // Batch repeated fittings by finish and inspection target.
  const batches = new Map();
  for (const mesh of pieces) {
    scene.remove(mesh);
    mesh.updateMatrix();
    const key = mesh.material.uuid + mesh.userData.instrument;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(mesh);
  }
  for (const batch of batches.values()) {
    const first = batch[0];
    const geometry = mergeGeometries(batch.map(mesh => {
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
      return g.applyMatrix4(mesh.matrix);
    }));
    const merged = new Mesh(geometry,first.material);
    merged.receiveShadow=!first.material.transparent;
    merged.userData.instrument = first.userData.instrument;
    if (merged.userData.instrument) interactables.push(merged);
    scene.add(merged);
  }
}
