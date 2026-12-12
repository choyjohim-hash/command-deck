import {Mesh, MeshStandardMaterial, MeshBasicMaterial, BoxGeometry, Group, Color, PlaneGeometry, Float32BufferAttribute} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const trim = new MeshStandardMaterial({color:0x777876,roughness:.29,metalness:.76});
const enamel = new MeshStandardMaterial({color:0x292828,roughness:.48,metalness:.43});
const luminous = new MeshBasicMaterial({vertexColors:true});

// Recessed linear lens, return lips, module dividers and end caps.
// The lens faces down. All dimensions in metres.
export function linearLight(parent,x,y,z,length,width,rotate=false,color=0xffcd96,power=5) {
  const group = new Group();
  group.position.set(x,y,z);
  if(rotate)group.rotation.y=Math.PI/2;
  parent.add(group);
  const metal = [];
  const body = new Mesh(new RoundedBoxGeometry(length+.064,.042,width+.052,2,.008),enamel);
  body.position.y=.023;
  group.add(body);
  for(const side of [-1,1]){
    metal.push(new RoundedBoxGeometry(length+.045,.022,.01,1,.003).translate(0,.001,side*(width/2+.005)));
    metal.push(new BoxGeometry(.016,.027,width+.028).translate(side*(length/2+.008),.001,0).toNonIndexed());
  }
  const modules = Math.ceil(length/1.46);
  for(let i=1;i<modules;i++)metal.push(new BoxGeometry(.012,.013,width).translate(length*(i/modules-.5),-.004,0).toNonIndexed());
  group.add(new Mesh(mergeGeometries(metal),trim));
  const lens=new PlaneGeometry(length,width,modules*12,10);
  const rgb=[], base=new Color(color);
  const uv=lens.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i), v=uv.getY(i)*2-1;
    const flux=power*(1-.77*v**4)*(.93-.07*Math.cos(u*modules*2*Math.PI));
    rgb.push(base.r*flux,base.g*flux,base.b*flux);
  }
  lens.setAttribute('color',new Float32BufferAttribute(rgb,3));
  lens.rotateX(Math.PI/2);
  group.add(new Mesh(lens,luminous));
  return group;
}

export function emitter(color,intensity){
  return new MeshBasicMaterial({color:new Color(color).multiplyScalar(intensity)});
}
