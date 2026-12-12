import {Mesh, MeshStandardMaterial, PlaneGeometry} from "three";

// Positions in the 800 x 533 proof of the 1536 x 1024 scan sheet.
// Radius and projection of each machined part, in proof pixels.
const rows = {
  switch: [2,119, Array.from({length:8},(_,i)=>[131+i*79,69,23,-10,true])],
  pump: [122,263, [[413,198,20,18],[504,199,20,18],[593,199,12,10],
    [652,199,12,10],[712,199,13,9],[274,201,27,15,true]]],
  signal: [268,379, [74,112,150,188,616,655,692,730].map(x=>[x,339,14,15])
    .concat([255,355,455,552].map(x=>[x,334,21,19]))],
  cooling: [384,531, []]
};
let finish;
export let testFinish;
export function loadInstruments(photograph) {
  testFinish = coating(photograph("materials/test-instruments.webp"));
  finish = coating(photograph("materials/instrument-faces.webp"));
}
export function coating(map) {
  return new MeshStandardMaterial({map,roughness:.49,metalness:.16,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.24});
}

// Continuous textured relief keeps the printed index marks registered with
// the projecting parts at grazing angles. Only the front surface is tessellated.
export function relief(material,w,h,x,y,z,yaw,rect,features) {
  const [l,t,r,b,W,H]=rect;
  const step=features.length ? (W>1000?9:6) : Infinity;
  const g=new PlaneGeometry(w,h,Math.max(1,Math.ceil((r-l)/step)),Math.max(1,Math.ceil((b-t)/step)));
  const {uv,position}=g.attributes;
  for(let i=0;i<uv.count;i++) {
    const px=l+uv.getX(i)*(r-l), py=b-uv.getY(i)*(b-t);
    uv.setXY(i,px/W,1-py/H);
    for(const [cx,cy,radius,extension,square] of features) {
      const u=Math.abs(px-cx),v=Math.abs(py-cy);
      if(u>radius+3 || v>radius+3)continue;
      const d=square?Math.max(u,v):Math.hypot(u,v);
      const f=Math.min(1,Math.max(0,(radius+3-d)/6));
      position.setZ(i,extension*f*w/(r-l));
    }
  }
  if(features.length)g.computeVertexNormals();
  const face=new Mesh(g,material);
  face.position.set(x,y,z);
  face.rotation.y=yaw;
  face.receiveShadow=true;
  return face;
}
export function panelFace(kind,w,h,x,y,z,yaw=0) {
  const [t,b,features]=rows[kind];
  return relief(finish,w,h,x,y,z,yaw,[2,t,798,b,800,533],features);
}
