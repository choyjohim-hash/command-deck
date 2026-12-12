import * as T from "three";
import {SparkRenderer,SplatMesh} from "@sparkjsdev/spark";

const $=s=>document.querySelector(s), canvas=()=>document.createElement("canvas");
const message=$("#message");
function say(text){message.hidden=!text;message.textContent=text}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.01,1000);
let dirty=true,external=null,deck,zoom=1,panX=innerWidth<750?205:60,panY=0,inspecting=false;
const renderer=new T.WebGLRenderer({antialias:false});
const el=renderer.domElement;
document.body.prepend(el);
const spark=new SparkRenderer({renderer,onDirty:()=>dirty=true,blurAmount:.02,maxStdDev:3});
scene.add(spark);
const clamp=T.MathUtils.clamp,keys=new Set(),W=860,H=484,F=560;
const depthAt=d=>1/(.067+d*.59);
const point=(x,y,z,v=new T.Vector3())=>v.set((x-W/2)*z/F,(H/2-y)*z/F,-z);
async function reconstruct(){
  const img=new Image();
  img.src="../command-deck-photo.webp";
  const [_,buf]=await Promise.all([img.decode(),fetch("deck.depth").then(r=>r.arrayBuffer())]);
  const depth=new Uint16Array(buf);
  if(depth.length!==924*518)throw Error("Missing or incomplete depth data");
  const tmp=canvas(),width=tmp.width=innerWidth<750?924:1386,height=tmp.height=width/924*518;
  const ctx=tmp.getContext("2d");
  ctx.drawImage(img,0,0,width,height);
  const pixels=ctx.getImageData(0,0,width,height).data;
  const v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),col=new T.Color();
  const mesh=new SplatMesh({raycastable:false,maxSplats:width*height,constructSplats:packed=>{
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const u=(x+.5)/width,t=(y+.5)/height,i=(x+y*width)*4;
      const z=depthAt(depth[Math.floor(t*518)*924+Math.floor(u*924)]/65535);
      point(u*W,t*H,z,v);
      const ix=Math.floor(u*924),iy=Math.floor(t*518),j=iy*924+ix;
      const edge=Math.abs(depth[j+1]-depth[j-1])+Math.abs(depth[j+924]-depth[j-924]);
      const size=(edge>3500?1.5:.87)*z*W/(width*F);
      s.set(size,size,size*.42);
      col.setRGB(pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255);
      packed.pushSplat(v,s,q,1,col);
    }
  }});

  await mesh.initialized;
  return mesh;
}

// Registration measured on the reference image. The right monitor is a separate live surface.
const lcd=canvas();lcd.width=600;lcd.height=382;
const map=new T.CanvasTexture(lcd);map.colorSpace=T.SRGBColorSpace;
const geo=new T.PlaneGeometry(1,1,24,16);
const corners=[[706,207,.34],[809,203,.405],[699,270,.34],[799,280,.405]];
for(let i=0;i<geo.attributes.uv.count;i++){
  const u=geo.attributes.uv.getX(i),v=1-geo.attributes.uv.getY(i);
  const at=k=>T.MathUtils.lerp(T.MathUtils.lerp(corners[0][k],corners[1][k],u),
    T.MathUtils.lerp(corners[2][k],corners[3][k],u),v);
  point(at(0),at(1),depthAt(at(2))).toArray(geo.attributes.position.array,3*i);
}
const display=new T.Mesh(geo,new T.MeshBasicMaterial({map,depthTest:false,depthWrite:false,transparent:true}));
display.renderOrder=100;scene.add(display);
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
  $("#gauge").hidden=!inspecting;
  $("#gauge").textContent="Local gauge "+tank.level.toFixed(1)+"%   ·   Report age "+tank.reportAge.toFixed(1)+" s";
  const mini=$("#history").getContext("2d");mini.clearRect(0,0,198,70);chart(mini,0,2,198,66);
  const c=lcd.getContext("2d");c.fillStyle="#00171d";c.fillRect(0,0,600,382);
  c.fillStyle="#74dbcf";c.font="bold 33px monospace";c.fillText("T-101  /  LEVEL",32,58);
  c.fillStyle="#cefffa";c.font="bold 90px Arial";c.fillText(level,26,163);
  c.font="36px monospace";c.fillText(target,390,154);chart(c,30,195,540,90);
  c.fillStyle=$("#state").style.color;c.font="bold 30px monospace";c.fillText(state.toUpperCase(),30,349,540);
  map.needsUpdate=true;dirty=true;
}
document.querySelectorAll("[data-action]").forEach(b=>b.onclick=()=>{tank.command(b.dataset.action);panel()});
function reset(){
  zoom=1;panX=innerWidth<750?205:60;panY=0;camera.position.set(0,0,0);camera.rotation.set(0,0,0,"YXZ");
  inspecting=false;$("#view").textContent="Inspect";dirty=true;
}
$("#home").onclick=reset;
$("#reset").onclick=()=>{tank=new TankModel();lastSample=-1;reset();panel()};
function inspect(){
  if(inspecting){reset();panel();return}
  tank.command("inspect");inspecting=true;$("#view").textContent="Back";
  if(!external){zoom=Math.min(3.1,Math.max(1,innerWidth/innerHeight*3));panX=323;panY=22;camera.position.z=-.13}
  panel();
}
$("#view").onclick=inspect;
let width,height;
function resize(){
  width=innerWidth;height=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.setSize(width,height);dirty=true;
}
addEventListener("resize",resize);resize();
function project(){
  if(external){camera.clearViewOffset();camera.aspect=width/height;camera.fov=65/zoom}
  else{
    const scale=Math.max(width/W,height/H)*zoom*1.09;
    const w=width/scale,h=height/scale;
    panX=clamp(panX,-(W-w)*.49,(W-w)*.49);panY=clamp(panY,-(H-h)*.49,(H-h)*.49);
    camera.fov=2*Math.atan(H/(2*F))*180/Math.PI;
    camera.setViewOffset(W,H,(W-w)/2+panX,(H-h)/2+panY,w,h);
  }
  camera.updateProjectionMatrix();
}
addEventListener("keydown",e=>{if(e.code==="Escape")reset();keys.add(e.code)});
addEventListener("keyup",e=>keys.delete(e.code));addEventListener("blur",()=>keys.clear());
let drag;
el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,0]};
el.onpointermove=e=>{
  if(!drag)return;
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY,drag[2]+Math.abs(dx)+Math.abs(dy)];
  if(external){camera.rotation.y-=dx*.003;camera.rotation.x=clamp(camera.rotation.x-dy*.003,-1.55,1.55)}
  else{panX-=dx*W/width/zoom;panY-=dy*H/height/zoom}
  dirty=true;
};
el.onpointercancel=()=>drag=null;
el.onpointerup=e=>{
  if(!external&&drag&&drag[2]<6){
    const ray=new T.Raycaster();ray.setFromCamera({x:2*e.clientX/width-1,y:1-2*e.clientY/height},camera);
    if(ray.intersectObject(display).length)inspect();
  }
  drag=null;
};
el.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),1,4);dirty=true};
let prev=performance.now(),last=0;
function animate(now){
  const dt=Math.min(.25,(now-prev)/1000);prev=now;tank.step(dt);
  if(now-last>155){panel();last=now}
  const x=keys.has("KeyD")-keys.has("KeyA"),z=keys.has("KeyS")-keys.has("KeyW");
  if(x||z){
    if(external){camera.translateX(x*dt*1.8);camera.translateZ(z*dt*1.8)}
    else{
      camera.position.x=clamp(camera.position.x+x*dt*.14,-.085,.085);
      camera.position.z=clamp(camera.position.z+z*dt*.24,-.28,.025);
    }
    dirty=true;
  }
  if(dirty){dirty=false;project();renderer.render(scene,camera)}
  requestAnimationFrame(animate);
}
$("#file").disabled=true;
$("#file").onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  say("Reading local splat…");let mesh;
  try{
    mesh=new SplatMesh({fileBytes:await file.arrayBuffer(),fileName:file.name,raycastable:false});
    await mesh.initialized;
    mesh.rotation.x=Math.PI;
    if(external){scene.remove(external);external.dispose()}
    deck.visible=display.visible=false;external=mesh;scene.add(mesh);
    $("#mode").textContent="Local file / "+file.name;
    $("#hint").textContent="WASD to fly · Drag to turn · Reload for the deck";
    reset();say("");
  }catch(err){mesh?.dispose();say("Could not open that splat. Choose an SPZ, Gaussian PLY or SPLAT file.");console.error(err)}
  finally{e.target.value=""}
};
reconstruct().then(mesh=>{deck=mesh;scene.add(deck);$("#file").disabled=false;say("");animate(performance.now())})
.catch(err=>{console.error(err);say("Depth view unavailable. Open the full tour or reload with WebGL 2 enabled.")});
