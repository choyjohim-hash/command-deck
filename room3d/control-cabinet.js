import {Group, TextureLoader, SRGBColorSpace, MeshStandardMaterial, Mesh, PlaneGeometry,
  TubeGeometry, CatmullRomCurve3, Vector3, BoxGeometry} from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

let finish;
// Face coordinates are measured on the original square artwork (1254 px).
// Each section has its own depth. Project the matching print only onto its front.
export function cabinet(parent,x,y,z,yaw,size) {
  if(!finish) {
    const map=new TextureLoader().load("materials/io-panel.png");
    map.colorSpace=SRGBColorSpace;
    map.anisotropy=8;
    finish=new MeshStandardMaterial({map,roughness:.57,metalness:.14,emissiveMap:map,emissive:0x777777});
  }
  const frame=new Group();
  frame.position.set(x,y,z);
  frame.rotation.y=yaw;
  frame.scale.setScalar(size/1254);
  parent.add(frame);
  const fronts=[], sides=[], leads=[[],[]];
  function module(a,b,r,t,d) {
    const face=new PlaneGeometry(r-a,t-b);
    const uv=face.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,(a+uv.getX(i)*(r-a))/1254,1-(t-uv.getY(i)*(t-b))/1254);
    const X=(a+r)/2-627,Y=627-(b+t)/2;
    fronts.push(face.translate(X,Y,d));
    sides.push(new BoxGeometry(r-a,t-b,d+10).translate(X,Y,d/2-6));
  }
  module(0,0,1254,1254,0);
  for(const y of [66,692,1154])module(86,y,1168,y+64,61);
  for(const x of [0,1231])module(x,0,x+23,1254,156);
  for(const y of [0,1231])module(23,y,1231,y+23,156);
  const edges=[169,341,436,485,534,598,651,704,764,817,876,931,987,1077];
  edges.slice(1).forEach((r,i)=>module(edges[i]+1,267,r-1,549,i===0?133:i===1?121:103));
  module(165,806,362,1019,117);
  module(390,828,495,1014,87);
  for(let i=0;i<5;i++)module(512+i*33,819,543+i*33,1016,92);
  module(684,854,1087,989,69);
  for (let i=0;i<18;i++) {
    const a=449+i*26;
    const b=702+i*21.8;
    leads[i%2].push(new TubeGeometry(new CatmullRomCurve3([
      new Vector3(a-627,78,93),new Vector3(a-627,45,90),
      new Vector3(a-643,-24,61),new Vector3(a-650,-73,31)]),12,5,7));
    leads[0].push(new TubeGeometry(new CatmullRomCurve3([
      new Vector3(b-627,-362,60),new Vector3(b-627,-411,59),
      new Vector3(b-600,-480,43),new Vector3(b-594,-542,25)]),12,5,7));
  }
  for(const [parts,mat] of [[fronts,finish],[sides,new MeshStandardMaterial({color:0x676f73,metalness:.4})],
    [leads[0],new MeshStandardMaterial({color:0x13191d})],[leads[1],new MeshStandardMaterial({color:0x164c99})]]) {
    frame.add(new Mesh(mergeGeometries(parts),mat));
  }
  return frame;
}
