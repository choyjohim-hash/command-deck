import {localSpecular} from './parallax.js';
import {BufferGeometry,Float32BufferAttribute,Color} from 'three';
import { Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, DoubleSide, EquirectangularReflectionMapping } from 'three';
import {parts} from './campus-detail.js';

const half=Math.PI/2;
function surface(parent,m,w,h,x,y,z,yaw=0,index=-1){
 const g=new PlaneGeometry(w,h);
 if(index>=0){
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(index%2+.006+uv.getX(i)*.988)/2,
    (1-Math.floor(index/2)+.006+uv.getY(i)*.988)/2);
 }
 const face=new Mesh(g,m);face.position.set(x,y,z);face.rotation.y=yaw;
 parent.add(face);return face;
}
function foliage(map){
 return new MeshBasicMaterial({map,alphaTest:.48,side:DoubleSide,color:0xb6c7ae,alphaToCoverage:true});
}
function border(parent,leaves,x,y,z,yaw,w,h){
 for(let i=0;i<3;i++){
  const side=i-1;
  const panel=surface(parent,leaves,w*(1-Math.abs(side)*.24),h*(1-.14*i),
    x+.13*side*Math.sin(yaw),y+h*(.36-i*.06),z+.13*side*Math.cos(yaw),yaw+side*.23);
  // Curve the inner foliage around the planting bed.
  panel.geometry.dispose();
  const g=panel.geometry=new PlaneGeometry(w*(1-.24*Math.abs(side)),h*(1-.14*i),20,6);
  const v=g.attributes.position;
  for(let k=0;k<v.count;k++){
   const a=v.getX(k),b=v.getY(k);
   v.setZ(k,.12*Math.sin(a*4+i*2+b)+.05*Math.cos(9*a-3*b)-.13*a*a);
  }
  if(i===1)panel.scale.x=-1;
 }
 // Narrow arching foreground leaves give the bed a real silhouette from the side.
 let seed=Math.floor(Math.abs(x*173+z*851));
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const pos=[],rgb=[],idx=[];
 for(let j=0;j<18;j++){
  const cx=(rand()-.5)*w*.88,cz=(rand()-.5)*.48;
  for(let k=0;k<21;k++){
   const a=rand()*6.283,dx=Math.cos(a),dz=Math.sin(a),length=h*(.21+.58*rand()),spread=.08+.32*rand();
   const width=.009+.019*rand(),c=new Color().setHSL(.18+.1*rand(),.31+.17*rand(),.18+.17*rand());
   for(let n=0;n<=5;n++){
    const t=n/5,r=spread*t*t,d=width*(1-t*t),b=pos.length/3;
    for(const side of [-1,1]){
     pos.push(cx+dx*r+side*dz*d,length*t*(1-.42*t),cz+dz*r-side*dx*d);
     rgb.push(c.r*(.16+t),c.g*(.16+t),c.b*(.16+t));
    }
    if(n)idx.push(b-2,b-1,b,b,b-1,b+1);
   }
  }
 }
 const blades=new BufferGeometry();
 blades.setAttribute('position',new Float32BufferAttribute(pos,3));
 blades.setAttribute('color',new Float32BufferAttribute(rgb,3));
 blades.setIndex(idx);blades.computeVertexNormals();
 const clump=new Mesh(blades,new MeshStandardMaterial({vertexColors:true,roughness:.66,side:DoubleSide}));
 clump.position.set(x,y,z);clump.rotation.y=yaw;parent.add(clump);
}
function maps(redraw){
 const loader=new TextureLoader();
 const photo=url=>{const m=loader.load(url,redraw);m.colorSpace=SRGBColorSpace;m.anisotropy=12;return m};
 return {leaves:foliage(photo('materials/cinema-green.webp')),photo};
}
export function finishCampus({scene,deckScene,entranceScene,receptionScene,plantScene,annexes},redraw){
 const {leaves,photo}=maps(redraw);
 const atlas=photo('materials/cinema-surface.webp');
 const swatches=[.30,.45,.36,.36].map((level,i)=>new MeshStandardMaterial({
  map:atlas,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:level,
  color:0xc2c2c2,metalness:i===2?.38:.07,roughness:i===3?.36:.61,bumpMap:atlas,bumpScale:.00068
 }));
 const wall=(parent,id,...args)=>surface(parent,swatches[id],...args,id);
 const timberMap=photo('deck-world/wall.webp');
 const panel=new MeshStandardMaterial({map:timberMap,roughness:.51,emissiveMap:timberMap,emissive:0xffffff,emissiveIntensity:.58,bumpMap:timberMap,bumpScale:.0014});
 const outside=parts(entranceScene),bronze=new MeshStandardMaterial({color:0xbd925a,roughness:.32,metalness:.69});
 const charcoal=new MeshStandardMaterial({color:0x262626,roughness:.41,metalness:.42});
 const strip=new MeshBasicMaterial({color:0xffcc88});strip.color.multiplyScalar(2.8);
 for(const side of [-1,1]){
  const x=-4.65+side*3.94;
  wall(entranceScene,2,2.68,3.91,x,1.96,-18.536,Math.PI);
  for(let j=-2;j<=2;j++)outside.bar(.013,3.8,.019,bronze,x+j*.45,1.93,-18.55);
  outside.bar(2.57,.032,.12,charcoal,x,.052,-18.61);
  outside.bar(2.42,.008,.042,strip,x,.071,-18.63);
  for(let i=0;i<2;i++)border(entranceScene,leaves,-4.65+side*(1.23+2.1*i),.49,-26.69,0,2.52,1.08+.17*i);
  wall(receptionScene,0,1.824,4.13,-4.65+side*3.50,2.11,-9.399,Math.PI);
  surface(deckScene,panel,5.21,4.44,side*5.22,2.43,9.042,Math.PI);
  wall(annexes.lounge,1,5.91,4.32,side*2.96,2.29,18.189,Math.PI);
  wall(annexes.trophy,0,4.62,4.07,16.619,2.11,5.7+side*2.31,-half);
  for(const z of [-18.044,-9.386])wall(receptionScene,3,3.74,4.1,3.655+side*1.878,2.18,z,z<-15?0:Math.PI);
 }
 outside.bake();
 for(let i=0;i<3;i++){
  wall(receptionScene,0,2.98,3.91,-8.977,2.18,-16.65+i*3,half);
  wall(receptionScene,3,2.91,4.12,7.402,2.15,-16.56+2.91*i,-half);
 }
 for(const z of [2.13,8.735])wall(annexes.pool,2,z<4?2.96:.92,4.48,-7.932,2.27,z,-half);
 for(let i=0;i<4;i++)border(annexes.pool,leaves,-20.67,.04,1.63+2.09*i,half,2.62,.96+.21*(i%2));
 for(let i=0;i<5;i++)border(annexes.pool,leaves,-18.96+i*2.09,.025,.32,0,2.6,1.02+.19*(i%2));
 // Grazing strip light and a ventilated cable trough above the operating line.
 const deck=parts(deckScene);
 for(const x of [3.13,6.84]){
  deck.pad(.183,.091,11.44,.012,charcoal,x,4.451,-3.06);
  deck.bar(.086,.008,11.33,strip,x,4.401,-3.06);
  for(let k=0;k<7;k++)deck.cyl(.01,.307,bronze,x,4.626,-8.4+k*1.79);
 }
 for(let j=0;j<6;j++){
  const z=-8.79+j*2.274;
  deck.bar(.018,3.21,.027,bronze,7.098,2.64,z);
 }
 deck.bake();
 // Distant process skyline sits beyond the three-dimensional inspection route.
 const horizon=new MeshBasicMaterial({map:photo('plant-night-window.webp'),fog:false,color:0x829bbb});
 surface(plantScene,horizon,65,32,40,6,-2,-half);
 surface(plantScene,horizon,55,27,18,5,-24,0);
 const yard=parts(plantScene);
 for(const x of [11.7,16.9,20.3]){
  for(const y of [5.45,5.78]){
   yard.cyl(.121,15,bronze,x,y,-4,half);
   for(let z=-11;z<4;z+=2.5){
    yard.cyl(.161,.066,charcoal,x,y,z,half);
    yard.ring(.155,.012,bronze,x,y,z+.036);
   }
  }
  for(const z of [-10,-5,0,3]){
   yard.bar(.109,7.97,.109,charcoal,x+.26,2.12,z);
   yard.bar(.64,.092,.13,charcoal,x,5.28,z);
  }
 }
 yard.bake();
 // Retain legibility through the cover glass in the cases.
 annexes.trophy.traverse(o=>{
  if(o.isMesh&&o.material?.isMeshStandardMaterial&&!o.material.transparent&&o.material.map?.isCanvasTexture){
    const m=o.material;m.emissiveMap=m.map;m.emissive.setHex(0xffffff);m.emissiveIntensity=.24;
  }
 });
}
export function finishStudy(scene,redraw){
 const {leaves}=maps(redraw),p=parts(scene);
 const bronze=new MeshStandardMaterial({color:0xab835b,roughness:.31,metalness:.76});
 for(const x of [-5.75,5.75]){
  p.pad(.44,.51,2.25,.036,bronze,x,.27,-2.32);
  border(scene,leaves,x,.50,-2.32,half,2.14,1.44);
 }
 p.bake();
}
// Probes are baked linear-light cubemaps stored as sRGB equirectangular images.
// Three filters them into roughness levels on first use. Keep the immediate neighbourhood cached.
export function roomReflections(scene,redraw,study=false){
 const correct=localSpecular(scene,study);
 const loader=new TextureLoader(),cache=new Map();
 let current='',disposed=false;
 const gains={deck:1.3,reception:1.22,lab:.86,plant:1.46,pool:1.04,outside:1.12,lounge:1.31,trophy:1.24};
 function update(id){
  if(disposed||!gains[id])return;
  current=id;
  if(!cache.has(id)){
   const t=loader.load('materials/probes/'+id+'.webp',()=>{if(!disposed&&current===id)redraw()});
   t.mapping=EquirectangularReflectionMapping;t.colorSpace=SRGBColorSpace;
   cache.set(id,t);
  }
  const t=cache.get(id);
  if(!t.image)return;
  if(scene.environment!==t)correct(id);
  scene.environment=t;scene.environmentIntensity=gains[id];
  cache.delete(id);cache.set(id,t);
  while(cache.size>3){
    const key=cache.keys().next().value;
    cache.get(key).dispose();cache.delete(key);
  }
 }
 update.dispose=()=>{disposed=true;for(const t of cache.values())t.dispose();cache.clear()};
 return update;
}
