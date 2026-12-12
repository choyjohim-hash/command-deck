import * as T from 'three';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {parts} from './campus-detail.js';
export function detailSuite(scene,desk,photo,screens){
 const metal=new T.MeshStandardMaterial({color:0x73808a,roughness:.35,metalness:.79});
 const rail=new T.MeshStandardMaterial({color:0xdf951f,roughness:.38,metalness:.45});
 const rubber=new T.MeshStandardMaterial({color:0x11151a,roughness:.64});
 const brushed=new T.MeshPhysicalMaterial({color:0x989fa1,metalness:.87,roughness:.31,anisotropy:.65,
   roughnessMap:photo('materials/concrete-rough.webp',4,.15,true)});
 const glow=new T.MeshBasicMaterial({color:0xe5faff});glow.color.multiplyScalar(3);
 const h=Math.PI/2,p=parts(scene);
 // Process vessels behind the pipe bridge, clear of the walking volume.
 for(const [x,z,r,y] of [[-5.25,-7.8,.68,2.12],[1.88,-7.38,.42,3.27],[6.41,-7.75,.87,1.76]]){
  p.turn([[r,-2],[r,y],[.97*r,y+.13*r],[.84*r,y+.27*r],[.5*r,y+.41*r],[.001,y+.46*r]],brushed,x,0,z);
  for(let j=-1;j<y;j+=.65)p.ring(r,.012,metal,x,j,z,h);
  const a=y-.42;
  p.ring(r+.18,.105,metal,x,a,z,h);
  for(const b of [.38,.73])p.ring(r+.27,.015,rail,x,a+b,z,h);
  for(let j=0;j<12;j++){
   const t=j*Math.PI/6;
   p.cyl(.015,.74,rail,x+(r+.27)*Math.cos(t),a+.37,z+(r+.27)*Math.sin(t));
  }
  for(const s of [-1,1])p.cyl(.018,4.7,metal,x+s*.19,a-1.65,z+r+.16);
  for(let j=0;j<13;j++)p.cyl(.012,.41,metal,x,a+.59-j*.28,z+r+.16,0,0,h);
  p.line([[x,y+.3*r,z],[x,y+.7*r,z],[x+.21,y+.8*r,z],[x+r+.56,y+.8*r,z],[x+r+.79,y+.61*r,z],[x+r+.79,-1,z]],.082,metal);
  p.cyl(.058,.04,glow,x,a+.74,z+r+.22);
 }
 for(const x of [-4.6,-1.84,.92,3.68]){
  for(const dx of [-.055,.055])p.cyl(.15,.036,brushed,x+dx,.88,-5.27,0,0,h);
  for(let j=0;j<10;j++){
   const t=j*Math.PI/5;
   p.cyl(.012,.19,rubber,x,.88+.13*Math.cos(t),-5.27+.13*Math.sin(t),0,0,h);
  }
 }
 p.bake();
 const kit=parts(desk);
 for(let i=0;i<7;i++){
  const x=(i-3)*1.107;
  for(const s of [-1,1]){
   kit.line([[x+s*.17,1.39,-.37],[x+s*.16,1.32,-.46],[x+s*.08,1.16,-.53],[x+s*.05,1.07,-.55]],.007,rubber);
   kit.cyl(.028,.008,rubber,x+s*.05,1.068,-.55);
   kit.cyl(.022,.009,metal,x+s*.05,1.069,-.55);
  }
  kit.bar(.83,.003,.01,brushed,x,1.067,.572);
  const cover=new T.Mesh(new T.PlaneGeometry(1.052,.605),
    new T.MeshPhysicalMaterial({transparent:true,opacity:.068,metalness:.28,roughness:.18,clearcoat:1,
      clearcoatRoughness:.13,color:0x132123,depthWrite:false}));
  cover.position.z=.001;screens[i].add(cover);
 }
 kit.bake();
 RectAreaLightUniformsLib.init();
 function soft(x,y,z,w,d,target,c,intensity){
  const l=new T.RectAreaLight(c,intensity,w,d);
  l.position.set(x,y,z);l.lookAt(...target);scene.add(l);
 }
 for(const z of [-2.42,.24])soft(0,3.478,z,10.65,.13,[0,0,z],0xffd8aa,10.8);
 soft(0,2.1,-3.86,11.5,2.5,[0,1,0],0x94c9ed,1.1);
 soft(0,.12,-.71,7.9,1.19,[0,2,-.71],0xffbc83,.64);
 for(const x of [-3,0,3])soft(x,1.51,-2.09,1.02,.57,[x,1.08,-1.23],0x58c5cc,1.74);
}
