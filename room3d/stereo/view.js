import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const root=document.querySelector('main'),status=document.querySelector('output');
const renderer=new T.WebGLRenderer({antialias:true});
root.append(renderer.domElement);renderer.setClearColor(0x080e12);
const camera=new T.PerspectiveCamera(45,1,.02,40),scene=new T.Scene();
const controls=new OrbitControls(camera,renderer.domElement);
camera.position.set(0,0,0);controls.target.set(0,0,-2.96);
controls.minDistance=.9;controls.maxDistance=10;controls.enablePan=false;
controls.update();controls.saveState();
function draw(){renderer.render(scene,camera)}
function resize(){
 const w=root.clientWidth,h=root.clientHeight;
 camera.aspect=w/h;camera.fov=2*Math.atan(Math.max(313.5,627/camera.aspect)/790)*180/Math.PI;
 camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(2,devicePixelRatio));
 renderer.setSize(w,h);draw();
}
controls.addEventListener('change',draw);
window.addEventListener('resize',resize);resize();
document.querySelector('#reset').onclick=()=>controls.reset();
document.querySelector('#side').onclick=()=>{camera.position.set(1.5,.27,-.3);controls.update()};
async function load(){
 const req=await fetch('matched.bin');if(!req.ok)throw Error('Missing stereo data');
 const data=new DataView(await req.arrayBuffer()),n=data.byteLength/16;
 const xyz=new Float32Array(3*n),rgb=new Float32Array(3*n);
 const c=new T.Color();
 for(let i=0;i<n;i++){
  for(let j=0;j<3;j++)xyz[3*i+j]=data.getFloat32(i*16+j*4,true);
  c.setRGB(data.getUint8(i*16+12),data.getUint8(i*16+13),data.getUint8(i*16+14)).multiplyScalar(1/255).convertSRGBToLinear().toArray(rgb,i*3);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(xyz,3));geo.setAttribute('color',new T.BufferAttribute(rgb,3));
 const mat=new T.PointsMaterial({vertexColors:true,size:2.1*renderer.getPixelRatio(),sizeAttenuation:false});
 scene.add(new T.Points(geo,mat));
 status.textContent=n.toLocaleString('en-GB')+' points  /  '+(100*n/(1254*627)).toFixed(1)+'% coverage';
 draw();
}
load().catch(e=>status.textContent=e.message);
