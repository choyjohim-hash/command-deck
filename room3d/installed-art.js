import * as T from 'three';
import {Font} from 'three/addons/loaders/FontLoader.js';
import fontData from 'three/examples/fonts/helvetiker_bold.typeface.json';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {parts} from './campus-detail.js';

const font=new Font(fontData);
const bronze=new T.MeshStandardMaterial({color:0xc59256,roughness:.32,metalness:.77});
const brass=new T.MeshStandardMaterial({color:0xffdfaa,metalness:.59,roughness:.29,emissive:0xffd59c,emissiveIntensity:.47});
const slate=new T.MeshStandardMaterial({color:0x192125,roughness:.42,metalness:.32});
const crystal=new T.MeshPhysicalMaterial({color:0xd3edf4,transparent:true,opacity:.036,depthWrite:false,roughness:.13,clearcoat:1,clearcoatRoughness:.09});
const shapes=new Map();
function letters(parent,title,w,h,y,z){
 const key=title.toUpperCase().replaceAll('↗',' / EXIT').replaceAll('·','/');
 if(!shapes.has(key)){
  const g=new TextGeometry(key,{font,size:1,depth:.066,curveSegments:4,bevelEnabled:true,bevelThickness:.01,bevelSize:.009,bevelSegments:1});
  g.center();g.computeBoundingBox();shapes.set(key,g);
 }
 const g=shapes.get(key),size=g.boundingBox.getSize(new T.Vector3());
 const s=Math.min(w/size.x,h/size.y);
 const m=new T.Mesh(g,brass);m.scale.setScalar(s);m.position.set(0,y,z+.057*s);
 m.castShadow=true;m.receiveShadow=true;parent.add(m);
}
export function plate(w,h,title,small=''){
 const face=new T.Mesh(new RoundedBoxGeometry(w,h,.023,2,.006),slate);
 const p=parts(face);
 for(const i of [-1,1]){
  p.bar(w-.032,.004,.005,bronze,0,i*(h/2-.011),.013);
  for(const j of [-1,1])p.cyl(Math.min(h*.039,.013),.008,bronze,i*(w/2-.039),j*(h/2-.039),.014,Math.PI/2);
 }
 p.bake();
 letters(face,title,w*.865,h*(small?.36:.478),small?h*.125:0,.014);
 if(small)letters(face,small,w*.835,h*.158,-h*.225,.014);
 face.receiveShadow=true;return face;
}
export function wallType(frame,text,width){
 letters(frame,text,width,.255,0,.006);
}
export function glazing(parent,w,h,z){
 const glass=new T.Mesh(new T.BoxGeometry(w,h,.005),crystal);
 glass.position.z=z;parent.add(glass);
 const p=parts(parent);
 for(const i of [-1,1]){
  p.bar(w+.025,.012,.025,bronze,0,i*h/2,z);
  p.bar(.012,h,.025,bronze,i*w/2,0,z);
 }
 p.bake();
}
let sheet;
export function collection(frame,id,title,redraw){
 sheet??=new T.TextureLoader().load('materials/gallery.png',redraw);
 sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=8;
 // Each negative is a 2:1 physical print. Equal inset fraction on all four sides.
 const g=new T.PlaneGeometry(2.84,1.42),uv=g.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,(id%2+.017+.966*uv.getX(i))/2,
   (3-Math.floor(id/2)+.017+.966*uv.getY(i))/4);
 const m=new T.MeshStandardMaterial({map:sheet,emissiveMap:sheet,emissive:0xffffff,emissiveIntensity:.58,roughness:.79});
 const photo=new T.Mesh(g,m);photo.position.z=.061;frame.add(photo);
 glazing(frame,2.86,1.44,.079);
 const tag=plate(2.28,.215,title);tag.position.set(0,-1.081,.071);frame.add(tag);
}
export function textile(frame,title,artist,side){
 const p=parts(frame);
 for(const s of [-1,1]){
  p.cyl(.016,1.43,bronze,0,s*.894,.042,0,0,Math.PI/2);
  for(const a of [-1,1])p.cyl(.026,.044,bronze,a*.713,s*.894,.042,0,0,Math.PI/2);
 }
 const fabric=new T.MeshPhysicalMaterial({color:side>0?0x423755:0x633732,sheen:.69,sheenColor:0xceaa89,roughness:.9,side:T.DoubleSide});
 const geo=new T.PlaneGeometry(1.30,1.79,88,42),v=geo.attributes.position;
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),fall=1-Math.pow(y/.895,2);
  v.setZ(i,.043+fall*(.022*Math.cos(x*23+y*.6)+.008*Math.sin(x*31+y)));
 }
 geo.computeVertexNormals();
 const cloth=new T.Mesh(geo,fabric);cloth.receiveShadow=cloth.castShadow=true;frame.add(cloth);
 for(const x of [-.61,.61])for(let j=0;j<55;j++){
  const y=-.87+j*.032;
  p.bar(.002,.014,.002,bronze,x,y,.045+(1-(y/.895)**2)*(.022*Math.cos(x*23+y*.6)+.008*Math.sin(x*31+y)));
 }
 p.bake();
 // Rigid brass bars and a record medallion suspended in front of the cloth.
 const disc=new T.Mesh(new T.CylinderGeometry(.415,.415,.021,80),slate);
 disc.position.set(0,.31,.087);disc.rotation.x=Math.PI/2;frame.add(disc);
 const rings=parts(frame);
 for(let i=0;i<16;i++)rings.ring(.148+.017*i,.0014,bronze,0,.31,.10);
 rings.cyl(.122,.008,bronze,0,.31,.101,Math.PI/2);
 rings.cyl(.016,.009,slate,0,.31,.107,Math.PI/2);
 rings.bake();
 const tag=plate(1.26,.32,title.join(' '),artist);
 tag.position.set(0,-.48,.088);frame.add(tag);
}
