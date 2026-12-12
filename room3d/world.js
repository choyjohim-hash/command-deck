import {plate,wallType} from './installed-art.js';
import {detailSuite} from './suite-detail.js';
import {localSpecular} from './parallax.js';
import {finishStudy} from './cinema.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {installFurniture} from './furniture-assets.js';
import {keyboard} from './close-detail.js';
import {parts,consoleHardware} from './campus-detail.js';
import {loadInstruments,panelFace} from './instrument-finish.js';

function $(selector){return document.querySelector(selector)}
let dirty=true, inspecting=false;
let tank=new TankModel(),samples=[],lastSample=-1;
function chart(ctx,x,y,w,h){
  ctx.strokeStyle="#20474a";ctx.lineWidth=1;
  for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(x,y+h*i/4);ctx.lineTo(x+w,y+h*i/4);ctx.stroke()}
  ctx.strokeStyle="#65ecd6";ctx.lineWidth=4;ctx.beginPath();
  samples.forEach((n,i)=>ctx.lineTo(x+w*i/119,y+h*(1-(n-15)/80)));ctx.stroke();
}
function panel(){
  if(lastSample<0)samples=Array(120).fill(tank.reported);
  if(tank.elapsed-lastSample>=.2){samples.shift();samples.push(tank.reported);lastSample=tank.elapsed}
  const state=tank.alarms.size?[...tank.alarms].map(([k,v])=>k+(v?" · Ack":"")).join(" / "):tank.sensorHeld?"Frozen":"Live";
  const level=tank.reported.toFixed(1)+"%",target="SP "+tank.setpoint+"%";
  $("#report").textContent=level;$("#target").textContent=target;
  $("#state").textContent=state;$("#state").style.color=tank.alarms.size?"#ffac65":"#78e4ce";
  $('[data-action=sensor]').textContent=tank.sensorHeld?"Restore":"Freeze report";
  $('[data-action=acknowledge]').disabled=![...tank.alarms.values()].includes(false);
  $("article").hidden=inspecting;$("#gauge").hidden=!inspecting;
  $("#gauge").textContent="Local gauge "+tank.level.toFixed(1)+"%   ·   Report age "+tank.reportAge.toFixed(1)+" s";
  const mini=$("#history").getContext("2d");mini.clearRect(0,0,198,70);chart(mini,0,2,198,66);
  updateScreens(tank,state,samples);dirty=true;
}
document.querySelectorAll("[data-action]").forEach(b=>b.onclick=()=>{tank.command(b.dataset.action);panel()});
import {cabinet} from './control-cabinet.js';
const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.024,100);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
const el=renderer.domElement;
document.body.prepend(el);
const refresh=()=>{dirty=true;renderer.shadowMap.needsUpdate=true};
const env=new T.PMREMGenerator(renderer),studio=new RoomEnvironment();
scene.environment=env.fromScene(studio,.035).texture;
studio.dispose();env.dispose();scene.environmentIntensity=.36;
const loader=new T.TextureLoader(),half=Math.PI/2;
function photo(url,u=1,v=1,linear=false){
 const m=loader.load(url,refresh);
 if(!linear)m.colorSpace=T.SRGBColorSpace;
 m.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());
 m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(u,v);return m;
}
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 paint(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
const pbr=(color,metalness=.1,roughness=.46,map=null)=>new T.MeshStandardMaterial({color,metalness,roughness,map});
const basic=(color,map=null)=>new T.MeshBasicMaterial({color,map});
const dark=pbr(0x191b1e,.44),steel=pbr(0xa4a7aa,.86,.29),brass=pbr(0xc78c48,.76,.29);
const warm=basic(0xffdda6),edge=basic(0xffb45a),black=pbr(0x101113);
function put(g,m,x,y,z,parent=scene){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);
 o.receiveShadow=o.castShadow=!!m.isMeshStandardMaterial;return o;
}
function box(w,h,d,x,y,z,m,r=0,parent){
 return put(r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),m,x,y,z,parent);
}
function plane(w,h,x,y,z,m,yaw=0){
 const o=put(new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.y=yaw;return o;
}
const wall=basic(0xffffff,photo('deck-world/wall.webp'));
for(const side of [-1,1]) {
 plane(8,3.6,6*side,1.8,0,wall,-side*half);
 plane(6,3.6,3*side,1.8,4,wall,Math.PI);
 box(.07,.105,8,5.964*side,.055,0,dark);
}
box(12,.11,.06,0,.055,3.96,dark);
const plant=photo('plant-night-window.webp',2,1);plant.wrapS=T.MirroredRepeatWrapping;
plant.offset.x=-.52;
plane(46,11.5,0,1.1,-9,basic(0x91b7db,plant));
const glass=new T.MeshPhysicalMaterial({color:0x658896,transparent:true,opacity:.075,roughness:.14,metalness:.4,depthWrite:false});
plane(12,3.6,0,1.8,-4,glass);
for(let x=-6;x<=6;x+=1.5){
 box(.077,3.6,.146,x,1.8,-3.955,dark,.007);
 box(.013,3.58,.011,x-.023,1.8,-3.877,steel);
}
for(const y of [.19,3.47])box(12,.39,.22,0,y,-3.94,dark);
box(12,.06,.37,0,.39,-3.84,steel,.009);
// A reflected view with a roughness-dependent footprint on the polished slab.
const shader=Reflector.ReflectorShader;
const floor=new Reflector(new T.PlaneGeometry(12,8),{textureWidth:768,textureHeight:512,multisample:0,clipBias:.001,shader:{
 ...shader,uniforms:{...shader.uniforms,stone:{value:null}},
 vertexShader:'varying vec2 tile;\n'+shader.vertexShader.replace('vUv =','tile = uv * vec2(4.,2.6667); vUv ='),
 fragmentShader:'varying vec2 tile; uniform sampler2D stone;\n'+shader.fragmentShader.replace(/vec4 base = texture2DProj[^;]+;\s*gl_FragColor = [^;]+;/,`
 vec3 cement=texture2D(stone,tile).rgb;
 vec2 st=vUv.xy/vUv.w+(cement.rg-.28)*.009;
 vec3 reflectance=vec3(0.);
 for(int i=0;i<12;i++){
   float a=float(i)*2.4;
   reflectance+=texture2D(tDiffuse,st+vec2(cos(a),2.5*sin(a))*.0019*sqrt(float(i))).rgb/12.;
 }
 vec2 seam=abs(fract(tile*2.)-.5);
 float joint=smoothstep(.497,.5,max(seam.x,seam.y));
 gl_FragColor=vec4((cement*vec3(.22,.185,.16)+reflectance*.22)*(1.-joint*.36),1.);`)
}});
floor.material.uniforms.stone.value=photo('materials/concrete-diff.webp');
floor.rotation.x=-half;scene.add(floor);
const ceiling=pbr(0x605750,.06,.95,photo('materials/plaster-diff.webp',6,4));
box(12,.06,8,0,3.625,0,ceiling);
const trim=parts(scene);
for(let x=-6;x<=6;x+=1.2)trim.bar(.014,.015,8,dark,x,3.594,0);
for(let z=-4;z<=4;z+=1)trim.bar(12,.015,.014,dark,0,3.594,z);
for(const z of [-2.42,.24]){
 trim.bar(10.8,.085,.22,dark,0,3.548,z);
 trim.bar(10.72,.014,.127,warm,0,3.50,z);
 for(let x=-5;x<=5;x++)trim.bar(.012,.018,.14,steel,x,3.497,z);
}
for(let x=-5;x<=5;x+=2){
 trim.cyl(.113,.045,dark,x,3.57,2.96);
 trim.cyl(.083,.01,warm,x,3.545,2.96);
}
trim.bake();
scene.add(new T.HemisphereLight(0xffedd6,0xa48367,.46));
function light(x,y,z,color,intensity,range){
 const l=new T.PointLight(color,intensity,range);l.position.set(x,y,z);scene.add(l);return l;
}
for(const x of [-3,0,3]){
 const l=light(x,2.81,-.51,0xffd4a6,typeof CINEMA!=="undefined"&&CINEMA?3.2:6,6);
 light(x,1.48,-1.78,0x55e6ff,typeof CINEMA!=="undefined"&&CINEMA?.36:1.2,2.1);
}
const key=new T.DirectionalLight(0xffedcb,1.16);key.position.set(-3,7,-4);key.castShadow=true;
Object.assign(key.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.5,far:18});
key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.006;scene.add(key);
const fade=texture(256,256,c=>{
 const g=c.createRadialGradient(128,128,0,128,128,128);
 g.addColorStop(0,'#000d');g.addColorStop(.5,'#0007');g.addColorStop(1,'#0000');
 c.fillStyle=g;c.fillRect(0,0,256,256)
});
function shadow(x,z,w,d){
 const o=plane(w,d,x,.006,z,new T.MeshBasicMaterial({map:fade,transparent:true,depthWrite:false}));
 o.rotation.x=-half;
}
const chairs=[-2.58,.15,2.62].map((x,i)=>({x,z:-.49,yaw:Math.PI+[.2,-.24,.33][i],width:.81,depth:.83,height:1.29}));
installFurniture({scene,file:'operator-chair',placements:chairs,redraw:refresh});
for(const c of chairs)shadow(c.x,c.z,1.67,1.36);
const desk=new T.Group();scene.add(desk);desk.position.z=-1.91;
const surface=pbr(0x918b83,.62,.32,photo('materials/concrete-diff.webp',3,.43));
box(8.14,.105,1.37,0,1.013,0,surface,.033,desk);
box(8.02,.064,1.31,0,.936,0,dark,.019,desk);
box(7.96,.008,.01,0,.949,.658,edge,0,desk);
const wood=pbr(0x99694a,.07,.48,photo('materials/walnut-diff.webp',2,1));
loadInstruments(photo);
for(const x of [-3.65,-1.29,1.29,3.65]){
 shadow(x,-1.91,2.22,2.48);
 box(.71,.14,1.03,x,.07,0,dark,.015,desk);
 box(.79,.814,1.12,x,.52,0,wood,.038,desk);
 for(let i=0;i<4;i++)desk.add(panelFace(i===0?'switch':'cooling',.72,.149,x,.255+i*.17,.565));
 box(.67,.73,.025,x,.52,-.568,dark,.009,desk);
}
const screens=[];
for(let i=0;i<7;i++){
 const x=(i-3)*1.107;
 box(.425,.024,.31,x,1.08,-.337,dark,.009,desk);
 box(.099,.41,.094,x,1.285,-.382,steel,.014,desk);
 const casing=new T.Group();desk.add(casing);casing.position.set(x,1.511,-.26);casing.rotation.x=-.135;
 box(1.097,.665,.086,0,0,0,black,.024,casing);
 box(.806,.398,.078,0,0,-.067,dark,.034,casing);
 for(let j=-5;j<=5;j++)box(.712,.009,.004,0,j*.027,-.107,black,0,casing);
 const map=texture(1600,920,()=>{});map.image.getContext('2d').scale(1.25,1.25);
 const screen=put(new T.PlaneGeometry(1.052,.605),basic(0xffffff,map),0,.004,.044,casing);
 screens.push(screen);
 box(.028,.003,.004,.47,-.311,.044,warm,0,casing);
 if(i%2){
   box(.47,.029,.217,x,1.08,.307,dark,.012,desk);
   keyboard(desk,texture,x,1.094,.307);
 }else{
   box(.79,.035,.431,x,1.083,.275,dark,.011,desk);
   consoleHardware(desk,[[x,8]]);
 }
}
for(const x of [-3.91,3.91]){
 const fixture=parts(desk),tip=x-Math.sign(x)*.42;
 fixture.cyl(.094,.024,brass,x,1.078,.09);
 fixture.line([[x,1.082,.09],[x,1.95,.09],[x-Math.sign(x)*.04,2.021,.09],[tip,2.021,.09]],.013,brass);
 fixture.cyl(.048,.433,brass,tip,2.02,.09,0,0,half);
 fixture.pad(.4,.009,.056,.004,warm,tip,1.978,.09);
 fixture.bake();light(tip,1.925,-1.82,0xffbf7b,1.52,1.8);
}
// A second layer of plant steelwork moves relative to the distant photograph.
const yard=parts(scene),galvanised=pbr(0x929fa9,.74,.37),safety=pbr(0xc78324,.44,.39);
for(const z of [-5.27,-6.35]){
  yard.cyl(.11,29,galvanised,0,.88,z,0,0,half);
  for(let x=-12;x<=12;x+=2.7){
    yard.cyl(.145,.06,steel,x,.88,z,0,0,half);
    yard.bar(.075,1.95,.075,dark,x,.32,z);
    yard.bar(.034,1,.034,safety,x,1.14,z+.27);
  }
  for(const h of [1.31,1.63])yard.cyl(.018,29,safety,0,h,z+.27,0,0,half);
}
yard.bake();
// The rear service wall is accessible from either end.
const exit=box(1.48,2.48,.122,0,1.24,3.914,dark,.024);
for(const s of [-1,1]){
 box(.677,2.396,.037,s*.35,1.212,3.846,black,.009);
 box(.027,.53,.095,s*.095,1.174,3.788,brass,.011);
 box(.04,2.5,.05,s*.74,1.25,3.85,steel);
}
function sign(text,x,y,z,w,yaw){
 if(typeof CINEMA!=='undefined'&&CINEMA){
   if(yaw===half){
    const wall=new T.Group();wall.position.set(x,y,z);wall.rotation.y=yaw;scene.add(wall);
    wallType(wall,'PROCESS CONTROL',2.75);return wall;
   }
   const marker=plate(w,.24,'CAMPUS  /  FULL TOUR');marker.position.set(x,y,z);
   marker.rotation.y=yaw;scene.add(marker);return marker;
 }
 const t=texture(1600,150,(c,w,h)=>{
  c.fillStyle='#191c1d';c.fillRect(0,0,w,h);c.fillStyle='#ffdb9c';c.textAlign='center';
  c.font='500 74px Consolas,monospace';c.fillText(text,w/2,101);
 });
 return plane(w,w*150/1600,x,y,z,basic(0xffffff,t),yaw);
}
const plaque=sign('CAMPUS   /   FULL TOUR   ↗',0,2.68,3.84,1.69,Math.PI);
sign('01    /    PROCESS CONTROL',-5.99,2.15,.08,3.07,half);
for(const side of [-1,1]){
 const cx=side*3.26;
 box(3.54,.82,.57,cx,.438,3.686,wood,.028);
 box(3.61,.06,.62,cx,.875,3.675,dark,.014);
 shadow(cx,3.52,4.68,1.29);
 for(let i=-1;i<=1;i++){
  const x=cx+i*1.14;
  box(1.1,.66,.041,x,.451,3.392,dark,.01);
  box(.299,.017,.044,x,.69,3.35,brass,.008);
  if(side===-1&&i===0)cabinet(scene,x,1.519,3.71,Math.PI,1.01);
  else{
   const h=i===0?1.166:.605;
   box(.96,h,.458,x,.91+h/2,3.697,black,.019);
   for(let j=0;j<(i===0?8:4);j++)scene.add(panelFace(['cooling','signal','switch','cooling'][j%4],.924,.134,x,1.003+.14*j,3.465,Math.PI));
  }
 }
 light(cx,2.68,2.77,0xffd2a0,5,3.1);
}

function updateScreens(t,state,samples){
 screens.forEach((screen,i)=>{
  const map=screen.material.map,c=map.image.getContext('2d');
  const cyan='#69eddf',muted='#76a8b6',amber='#ffc37d';
  function text(s,x,y,n,color=cyan){c.fillStyle=color;c.font='500 '+n+'px Consolas, monospace';c.fillText(s,x,y)}
  const g=c.createLinearGradient(0,0,0,736);g.addColorStop(0,'#09232b');g.addColorStop(1,'#021318');
  c.fillStyle=g;c.fillRect(0,0,1280,736);
  text('JC   /   PROCESS SYSTEMS     +     0'+(i+1),46,62,27,muted);
  text(state.toUpperCase(),900,62,25,t.alarms.size?amber:cyan);
  c.fillStyle='#31545b';c.fillRect(45,92,1190,2);
  const type=i%3;
  text(['T-101   /   Inventory','LT-101   /   Report trend','FIC-101   /   Flow balance'][type],45,165,43,'#c7e5e7');
  if(type===0){
   c.strokeStyle=cyan;c.lineWidth=5;c.beginPath();c.roundRect(479,238,292,370,64);c.stroke();
   c.save();c.clip();c.fillStyle='#136467';c.fillRect(479,608-3.7*t.reported,292,370);c.restore();
   c.beginPath();c.moveTo(60,346);c.lineTo(412,346);c.lineTo(412,211);c.lineTo(625,211);c.lineTo(625,238);c.moveTo(625,608);c.lineTo(625,662);c.lineTo(1210,662);c.stroke();
   for(const [x,y] of [[256,346],[1024,662]]){
    c.beginPath();c.moveTo(x-34,y-27);c.lineTo(x+34,y+27);c.lineTo(x+34,y-27);c.lineTo(x-34,y+27);c.closePath();c.stroke();
   }
   text(t.reported.toFixed(1)+'%',512,443,71,'white');
   text('INLET',68,289,26,muted);text(t.inlet.toFixed(2)+' L/s',61,430,43);
   text('SETPOINT',886,295,29,muted);text(t.setpoint+'%',880,391,82,amber);
   text('OUT   '+t.outlet+' L/s',882,591,40);
  }else{
   text(type===1?t.reported.toFixed(1)+'%':t.inlet.toFixed(2)+' L/s',42,302,94);
   text(type===1?'SP  '+t.setpoint+'%':'OUT  '+t.outlet+' L/s',800,290,54,amber);
   chart(c,54,370,1172,235);
   text('Reported level    /    recent samples',50,683,31,muted);text('Age '+t.reportAge.toFixed(1)+' s',950,683,30);
  }
  map.needsUpdate=true;
 });
}
const keys=new Set(),clamp=T.MathUtils.clamp;
let drag,zoom=1,returnPose;
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
 camera.aspect=innerWidth/innerHeight;camera.fov=Math.max(52,Math.min(83,62/camera.aspect+17));camera.updateProjectionMatrix();dirty=true;
}
camera.rotation.order='YXZ';
function reset(){
 camera.position.set(4.92,1.68,1.38);camera.lookAt(-.32,1.44,-1.52);
 inspecting=false;zoom=1;$("#view").textContent="Inspect";dirty=true;
}
function inspect(screen=screens[3]){
 if(inspecting){
   camera.position.copy(returnPose.pos);camera.quaternion.copy(returnPose.q);zoom=returnPose.zoom;
   inspecting=false;$("#view").textContent="Inspect";
 }else{
   tank.command("inspect");returnPose={pos:camera.position.clone(),q:camera.quaternion.clone(),zoom};
   const aim=screen.getWorldPosition(new T.Vector3());
   camera.position.set(aim.x,1.62,-1.02);camera.lookAt(aim.x,1.408,aim.z);
   zoom=Math.tan(camera.fov*Math.PI/360)*Math.min(1.86,1.85*camera.aspect);
   inspecting=true;$("#view").textContent="Back";
 }
 panel();
}
function walk(x,z){
 const free=(a,b)=>Math.abs(a)<5.74&&!(Math.abs(a)>5.25&&b<-.88&&b> -3.7)&&b<3.05&&b> -3.56&&!(Math.abs(a)<4.31&&b>-2.82&&b<-.99)
    &&chairs.every(c=>Math.hypot(a-c.x,b-c.z)>.638);
 const p=camera.position;
 if(free(p.x+x,p.z))p.x+=x;if(free(p.x,p.z+z))p.z+=z;dirty=true;
}
addEventListener('resize',resize);resize();reset();
$('#view').onclick=()=>inspect();$('#home').onclick=reset;
$('#reset').onclick=()=>{tank=new TankModel();lastSample=-1;reset();panel()};
addEventListener('keydown',e=>{if(e.code==='Escape'){if(inspecting)inspect();else reset()}keys.add(e.code)});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};
 b.onlostpointercapture=()=>keys.delete(b.dataset.key);
}
el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,0]};
el.onpointermove=e=>{
 if(!drag)return;
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY,drag[2]+Math.abs(dx)+Math.abs(dy)];
 if(inspecting)return;
 camera.rotation.y-=dx*.003/zoom;
 camera.rotation.x=clamp(camera.rotation.x-dy*.003/zoom,-1.48,1.48);dirty=true;
};
el.onpointercancel=()=>drag=null;
el.onpointerup=e=>{
 if(drag&&drag[2]<6){
   const ray=new T.Raycaster();ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera);
   const hit=ray.intersectObjects([exit,plaque,...screens],false)[0];
   if(hit && (hit.object===exit||hit.object===plaque))location.href=typeof CINEMA !== "undefined" && CINEMA ? new URL("cinema.html",document.baseURI).href:"../";
   else if(hit && (inspecting || camera.position.z> -1.99))inspect(hit.object);
 }
 drag=null;
};
el.onwheel=e=>{e.preventDefault();if(!inspecting)zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.85,2.8);dirty=true};
let prev=performance.now(),last=0;
function animate(now){
 const dt=Math.min(.2,(now-prev)/1000);prev=now;tank.step(dt);
 const x=keys.has('KeyD')-keys.has('KeyA'),z=keys.has('KeyS')-keys.has('KeyW');
 if((x||z)&&!inspecting){
  const a=camera.rotation.y,s=Math.sin(a),c=Math.cos(a),v=dt*1.85/Math.hypot(x,z);
  walk((x*c+z*s)*v,(z*c-x*s)*v);
 }
 if(now-last>190){panel();last=now}
 if(dirty){dirty=false;camera.zoom=zoom;camera.updateProjectionMatrix();renderer.render(scene,camera)}
 requestAnimationFrame(animate);
}
if(typeof CINEMA !== 'undefined' && CINEMA){
  finishStudy(scene,refresh);
  detailSuite(scene,desk,photo,screens);
  if(typeof CAPTURE==="undefined"){
    const angles=innerWidth<680?[0]:[0,-3,3];
    Promise.all(angles.map(x=>loader.loadAsync('materials/probes/suite'+x+'.webp'))).then(images=>{
      const generator=new T.PMREMGenerator(renderer);
      const filtered=images.map(t=>{
        t.colorSpace=T.SRGBColorSpace;
        const target=generator.fromEquirectangular(t);
        t.dispose();return target.texture;
      });
      generator.dispose();
      scene.environment=filtered[0];
      scene.environmentIntensity=1.07;
      localSpecular(scene,true,filtered.length===3?filtered.slice(1):null)('deck');
      refresh();
    }).catch(err=>console.warn('Suite lighting fallback',err));
  }
}
refresh();panel();animate(prev);$('#message').hidden=true;
