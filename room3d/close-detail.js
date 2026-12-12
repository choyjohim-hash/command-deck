import {Mesh,MeshStandardMaterial,PlaneGeometry,Group,SphereGeometry} from 'three';
import { parts } from './campus-detail.js';

const polymer=new MeshStandardMaterial({color:0x22262b,roughness:.62});
const nickel=new MeshStandardMaterial({color:0xb4b6ae,roughness:.29,metalness:.79});
const copper=new MeshStandardMaterial({color:0xad814e,roughness:.36,metalness:.71});
const ink=new MeshStandardMaterial({color:0x0f1012,roughness:.81});
const felt=new MeshStandardMaterial({color:0x413734,roughness:.94});

export function keyboard(parent,texture,x,y,z){
  const group=new Group();
  group.position.set(x,y,z);
  parent.add(group);
  const p=parts(group);
  const rows=['1234567890-=', 'QWERTYUIOP', 'ASDFGHJKL','ZXCVBNM'];
  const caps=[];
  for(const [i,row] of rows.entries()){
    const start=-.19+i*.009;
    for(const [j,c] of [...row].entries())caps.push([start+j*.031,(i-2)*.037,.028,c]);
    const left=start+(row.length-.5)*.031;
    caps.push([(left+.205)/2,(i-2)*.037,.203-left,['DEL','TAB','ENTER','SHIFT'][i]]);
  }
  for(const [cx,w,c] of [[-.18,.045,'CTRL'],[-.13,.05,'ALT'],[0,.20,''],[.13,.05,'ALT'],[.18,.044,'Fn']])
    caps.push([cx,.074,w,c]);
  const legends=texture(1840,880,(ctx,w,h)=>{
    ctx.fillStyle='#e2e4dc';ctx.textAlign='center';ctx.textBaseline='middle';
    for(const [cx,cz,width,c] of caps){
      p.pad(width,.012,.032,.003,polymer,cx,.006,cz);
      ctx.font=c.length>1?'500 28px sans-serif':'500 45px sans-serif';
      ctx.fillText(c,w/2+cx*4000,h/2+cz*4000,width*3400);
    }
  });
  const letters=new Mesh(new PlaneGeometry(.46,.22),new MeshStandardMaterial({
    map:legends,alphaTest:.30,roughness:.62,emissiveMap:legends,emissive:0xffffff,emissiveIntensity:.17}));
  letters.rotation.x=-Math.PI/2;
  letters.position.y=.01218;group.add(letters);
  p.line([[-.19,-.016,-.108],[-.19,-.017,-.14],[-.163,-.019,-.167],[-.125,-.022,-.206]],.003,ink);
  p.pad(.177,.003,.205,.001,felt,.353,-.025,0);
  const mouse=new Mesh(new SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),polymer);
  mouse.position.set(.353,-.022,0);
  mouse.scale.set(.039,.038,.066);
  mouse.castShadow=mouse.receiveShadow=true;
  group.add(mouse);
  p.line([[.353,.016,.001],[.353,.014,-.021],[.353,.008,-.041],[.353,-.006,-.06]],.001,ink);
  p.cyl(.010,.008,nickel,.353,.009,-.022,0,0,Math.PI/2);
  p.line([[.353,-.022,-.064],[.356,-.024,-.115],[.39,-.024,-.18],[.39,-.024,-.29]],.0025,ink);
  for(const side of [-1,1]){
    p.pad(.158,.074,.006,.002,polymer,side*.54,.02,-.207);
    for(let i=-5;i<=5;i++)p.bar(.006,.048,.002,ink,side*.54+i*.012,.02,-.203);
    for(const offset of [-.073,.073])p.cyl(.004,.004,nickel,side*.54+offset,.02,-.202,Math.PI/2);
  }
  p.bake();
}

export function loungeObjects(parent,x,z){
  const p=parts(parent),vinyl=new MeshStandardMaterial({color:0x151318,roughness:.32,metalness:.28});
  const paper=new MeshStandardMaterial({color:0xd6b89a,roughness:.82});
  const cx=x-.039,cz=z-.35;
  p.pad(.31,.005,.31,.002,felt,cx,.454,cz,0,-.07);
  p.cyl(.148,.003,vinyl,cx,.459,cz);
  for(let i=0;i<14;i++)p.ring(.058+i*.0064,.00046,polymer,cx,.4605,cz,Math.PI/2);
  p.cyl(.049,.001,paper,cx,.461,cz);
  p.ring(.041,.0009,copper,cx,.4616,cz,Math.PI/2);
  p.cyl(.003,.001,ink,cx,.462,cz);
  // Closed studio headphones with bent spring steel and padded earcups.
  const hx=x+.015,hz=z+.22;
  const band=Array.from({length:17},(_,i)=>{
    const a=i*Math.PI/16;
    return [hx+.112*Math.cos(a),.49,hz-.122*Math.sin(a)];
  });
  p.line(band,.007,nickel);p.line(band.slice(2,-2),.016,polymer);
  for(const side of [-1,1]){
    const dx=hx+.096*side;
    p.line([[hx+.112*side,.49,hz],[hx+.117*side,.504,hz+.024],[dx,.508,hz+.047]],.006,nickel);
    p.ring(.045,.014,ink,dx,.469,hz+.059,Math.PI/2);
    p.cyl(.055,.019,polymer,dx,.49,hz+.059);
    p.ring(.045,.002,copper,dx,.5,hz+.059,Math.PI/2);
    p.cyl(.036,.004,felt,dx,.502,hz+.059);
  }
  p.bake();
}

export function caseHardware(parent){
  const p=parts(parent);
  for(const sign of [-1,1]){
    for(const end of [-1,1]){
      const x=sign*.748,z=end*.46;
      p.pad(.061,.067,.026,.005,nickel,x,1.284,z);
      p.cyl(.009,.005,ink,x,1.287,z+end*.014,Math.PI/2);
      p.cyl(.006,.006,nickel,x,1.287,z+end*.015,Math.PI/2);
      p.bar(.008,.0016,.001,ink,x,1.287,z+end*.0182);
      if(sign===1)p.bar(1.48,.006,.012,polymer,0,1.242,z);
    }
    p.cyl(.012,.115,nickel,sign*.66,.52,.493);
    for(const y of [.474,.568])p.cyl(.009,.032,nickel,sign*.66,y,.483,Math.PI/2);
  }
  p.bake();
}

export function entryTrim(scene,center,z,benchX,benchZ){
  const p=parts(scene);
  for(const side of [-1,1]){
    for(const offset of [-.75,.75]){
      const x=benchX+side*.25;
      p.pad(.098,.015,.117,.007,polymer,x,.008,benchZ+offset);
      for(const dx of [-.034,.034])p.cyl(.007,.008,nickel,x+dx,.018,benchZ+offset);
    }
    for(const y of [.60,.71,.82])p.cyl(.006,.006,nickel,benchX+.226,y,benchZ+side*.75,0,0,Math.PI/2);
  }
  p.pad(5.04,.006,.32,.002,polymer,center,.003,z-.48);
  for(let i=-7;i<=7;i++)p.bar(5.03,.006,.009,nickel,center,.008,z-.48+i*.02);
  for(const offset of [-2.48,0,2.48])p.bar(.014,.006,.31,nickel,center+offset,.009,z-.48);
  p.bake();
}

export function basinTrim(parent,x,z,width,depth){
  const p=parts(parent);
  for(const side of [-1,1]){
    const y=.0704;
    for(const [span,along] of [[width,true],[depth,false]]){
      const count=Math.ceil(span/.61);
      for(let i=1;i<count;i++){
        const offset=span*(i/count-.5);
        p.bar(along?.004:.218,.001,along?.218:.004,felt,
          x+(along?offset:side*width/2),y,z+(along?side*depth/2:offset));
      }
    }
    // Slotted drain covers sit outside the bullnose stone.
    const edge=z+side*(depth/2+.174);
    p.bar(width,.005,.082,ink,x,.012,edge);
    for(let i=0;i<Math.floor(width/.032);i++)
      p.bar(.014,.006,.089,nickel,x-width/2+.012+i*.032,.016,edge);
  }
  p.bake();
}
