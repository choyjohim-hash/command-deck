import { Mesh,MeshStandardMaterial,MeshBasicMaterial,CanvasTexture,SRGBColorSpace,MirroredRepeatWrapping,
 CylinderGeometry,BoxGeometry,TorusGeometry,TubeGeometry,CatmullRomCurve3,Vector3,LatheGeometry,Vector2,DoubleSide } from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Share a single source image. Repeat each quadrant independently without mip bleed.
const atlas = new Image();
atlas.src='materials/campus-atlas.png';
const maps=new Map();
export function finish(id,u=1,v=1){
 const key=[id,u,v].join('/');
 if(maps.has(key))return maps.get(key);
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=624;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle=['#dfc5ab','#383b41','#bf9265','#429eab'][id];ctx.fillRect(0,0,624,624);
 const map=new CanvasTexture(canvas);
 map.colorSpace=SRGBColorSpace;
 map.wrapS=map.wrapT=MirroredRepeatWrapping;
 map.repeat.set(u,v);map.anisotropy=8;
 function fill(){
   const n=atlas.naturalWidth/2;
   ctx.drawImage(atlas,(id%2)*n+1,Math.floor(id/2)*n+1,n-2,n-2,0,0,624,624);
   map.needsUpdate=true;
 }
 if(atlas.naturalWidth)fill();else atlas.addEventListener('load',fill,{once:true});
 const mat=new MeshStandardMaterial({map,roughness:[.44,.51,.32,.24][id],metalness:[.02,.36,.63,0][id]});
 maps.set(key,mat);
 return mat;
}
const dark=new MeshStandardMaterial({color:0x171c22,roughness:.6});
const steel=new MeshStandardMaterial({color:0xbac7cd,metalness:.7,roughness:.28});
const glow=new MeshBasicMaterial({color:0xffd19b});
glow.color.multiplyScalar(3.6);
const gold=finish(2);
const half=Math.PI/2;
// Bake only static details, leaving the original pick targets and animations intact.
export function parts(parent){
 const groups=new Map();
 function add(g,m,x,y,z,rx=0,ry=0,rz=0){
   g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
   if(!groups.has(m))groups.set(m,[]);
   groups.get(m).push(g);
 }
 return {
   bar:(w,h,d,...p)=>add(new BoxGeometry(w,h,d),...p),
   pad:(w,h,d,r,...p)=>add(new RoundedBoxGeometry(w,h,d,2,r),...p),
   cyl:(r,h,...p)=>add(new CylinderGeometry(r,r,h,24),...p),
   ring:(r,b,...p)=>add(new TorusGeometry(r,b,8,40),...p),
   turn:(profile,...p)=>add(new LatheGeometry(profile.map(q=>new Vector2(...q)),48),...p),
   line:(points,r,m)=>add(new TubeGeometry(new CatmullRomCurve3(points.map(p=>new Vector3(...p))),26,r,8),m,0,0,0),
   bake(){
    for(const [mat,geo] of groups){
      const mesh=new Mesh(mergeGeometries(geo.map(g=>g.index?g.toNonIndexed():g)),mat);
      mesh.receiveShadow=true;parent.add(mesh);
    }
   }
 };
}
export function consoleHardware(parent,banks){
 const p=parts(parent);
 const cap=new MeshStandardMaterial({color:0x333c40,roughness:.48,metalness:.24});
 for(const [x,count] of banks){
   for(const dx of [-.36,.36])for(const z of [.088,.463]){
     p.cyl(.007,.003,steel,x+dx,1.101,z);
     p.bar(.009,.001,.0015,dark,x+dx,1.1026,z,0,dx*2);
   }
   for(let i=0;i<count;i++){
     const xx=x+(i%4-1.5)*.145,z=.24+Math.floor(i/4)*.13;
     p.cyl(.038,.006,dark,xx,1.103,z);
     p.ring(.031,.0033,steel,xx,1.107,z,half);
     p.cyl(.026,.026,cap,xx,1.121,z);
     p.cyl(.023,.003,dark,xx,1.135,z);
     const theta=i*.73-1;
     p.bar(.002,.001,.014,glow,xx+.014*Math.sin(theta),1.137,z+.014*Math.cos(theta),0,theta);
     for(let k=-3;k<=3;k++){
       const t=k*.63;
       p.bar(.0014,.001,k===0?.012:.007,steel,xx+.046*Math.sin(t),1.1005,z-.046*Math.cos(t),0,-t);
     }
   }
   // Strain relief, cable loop and recessed worktop grommet.
   p.cyl(.032,.006,dark,x-.23,1.068,-.048);
   p.ring(.03,.002,steel,x-.23,1.071,-.048,half);
   p.cyl(.011,.032,cap,x-.15,1.082,.045,half);
   p.line([[x-.15,1.082,.036],[x-.15,1.082,.006],[x-.205,1.092,-.02],[x-.23,1.07,-.048]],.005,dark);
 }
 p.bake();
}
export function concierge(scene){
 const p=parts(scene);
 // Rounded stone desk returns, brass reveals and a shaded reading lamp.
 for(const z of [-13.43,-10.81]){
   p.cyl(.138,.744,finish(0),-6.91,.48,z);
   for(const y of [.128,.83])p.cyl(.144,.026,gold,-6.91,y,z);
 }
 const x=-7.14,z=-11;
 p.turn([[.002,0],[.126,0],[.126,.017],[.12,.027],[.066,.036],[.014,.059],[.014,.49]],gold,x,.963,z);
 p.turn([[.182,0],[.178,.034],[.15,.081],[.105,.121],[.03,.145],[.001,.146]],gold,x,1.407,z);
 p.cyl(.171,.023,glow,x,1.397,z);
 p.ring(.181,.005,dark,x,1.407,z,half);
 p.line([[x,.989,z],[-7.3,.974,-11.11],[-7.38,.967,-11.29],[-7.42,.97,-11.39]],.005,dark);
 for(let i=0;i<3;i++){
   const dz=-12.69+i*.046;
   p.pad(.132,.003,.078,.001,dark,-7.14,1.009+i*.004,dz);
   p.bar(.008,.002,.072,gold,-7.105,1.011+i*.004,dz);
 }
 p.bake();
}
export function patchBay(scene,x,z){
 const p=parts(scene),blue=new MeshStandardMaterial({color:0x21639c});
 const amber=new MeshStandardMaterial({color:0xe19a3e});
 const row=i=>2.565-(160+i*94)*2.31/1340;
 const slot=i=>x+(131+i*79-400)*.95/796;
 for(let i=0;i<12;i++){
   const y=row(i);
   p.bar(.949,.009,.026,steel,x,y-.08,z+.009);
 }
 for(let i=0;i<8;i++){
   const a=slot(i),b=slot(i),m=i%3===0?amber:blue;
   const y=row(i%2)-.011,h=row(4+i%3)-.011;
   for(const [cx,cy] of [[a,y],[b,h]]){
     p.pad(.032,.037,.057,.004,dark,cx,cy,z+.028);
     p.cyl(.011,.028,m,cx,cy,z+.064,half);
   }
   const t=x+(i<4?-.397:.397),depth=z+.117+i*.004;
   p.line([[a,y,z+.066],[a,y-.03,depth],[t,y-.115-i*.01,depth],[t,1.96-i*.018,depth-.03],[t,h-.092,depth],[b,h-.062,depth],[b,h,z+.066]],.006,m);
 }
 for(const side of [-1,1])for(const y of [1.82,1.94]){
   p.ring(.041,.005,dark,x+side*.397,y,z+.107,half);
 }
 p.bake();
}
export function monitors(parent){
 const p=parts(parent);
 const cone=new MeshStandardMaterial({color:0x292d34,roughness:.72,side:DoubleSide});
 for(const x of [-.89,.89]){
   p.pad(.43,.54,.385,.033,dark,x,.606,-.098);
   p.pad(.409,.521,.029,.013,finish(1,1,2),x,.607,.098);
   for(const [y,r] of [[.524,.148],[.767,.073]]){
     p.cyl(r,.026,dark,x,y,.125,half);
     p.ring(r*.94,.008,gold,x,y,.142);
     p.ring(r*.79,r*.094,dark,x,y,.145);
     p.turn([[0,.03],[r*.25,.024],[r*.36,.004],[r*.74,.021]],cone,x,y,.139,half);
     for(let i=0;i<4;i++)p.cyl(.005,.007,steel,x+Math.cos(i*half)*r*.94,y+Math.sin(i*half)*r*.94,.151,half);
   }
   p.line([[x,.45,-.28],[x,.41,-.37],[x*.8,.33,-.369],[x*.6,.157,-.305]],.009,dark);
 }
 p.bake();
}
export function gallery(room){
 const p=parts(room);
 for(const z of [4.05,6.52]){
   for(const x of [-3,-1,1,3]){
     p.cyl(.04,.17,steel,x,3.87,z);
     p.cyl(.091,.192,dark,x,3.735,z);
     p.cyl(.084,.016,gold,x,3.633,z);
     p.cyl(.068,.01,glow,x,3.622,z);
   }
 }
 for(let i=0;i<4;i++){
   const x=(i-1.5)*1.96;
   const z=i===0||i===3?4.05:7.05;
   p.pad(1.377,.49,.021,.01,finish(0,2,1),x,.429,z-.485);
   for(const dx of [-.62,.62])p.cyl(.019,.014,gold,x+dx,.43,z-.505,half);
   for(const dx of [-.616,.616]){
     p.cyl(.024,.31,gold,x+dx,1.43,z+.332);
     p.cyl(.052,.084,dark,x+dx,1.594,z+.332);
     p.cyl(.043,.012,glow,x+dx,1.641,z+.332);
   }
   p.bar(1.44,.024,.029,gold,x,.153,z-.463);
 }
 p.bake();
}
export function processLines(plant){
 const p=parts(plant);
 const red=new MeshStandardMaterial({color:0x9a3725,roughness:.45});
 const z0=-6.18-plant.position.z;
 // A utility header, two isolation wheels and a parallel instrument conduit beyond the handrail.
 for (const [y,r] of [[.84,.092],[1.23,.056]]){
   p.line([[9.86,-1.76,z0],[9.86,y-.25,z0],[9.93,y-.061,z0],[10.12,y,z0],
     [10.53,y,z0],[13.92,y,z0],[14.56,y,z0],[14.76,y-.053,z0],[14.83,y-.24,z0],[14.83,-1.76,z0]],r,steel);
   for(const x of [10.4,12.38,13.61]){
     for(const dx of [-.025,.025])p.cyl(r+.05,.042,steel,x+dx,y,z0,0,0,half);
     p.cyl(r+.04,.011,dark,x,y,z0,0,0,half);
     for(let i=0;i<8;i++)p.cyl(.011,.126,gold,x,y+(r+.027)*Math.sin(i*Math.PI/4),z0+(r+.027)*Math.cos(i*Math.PI/4),0,0,half);
   }
   const a=y<1?11.91:10.18;
   p.cyl(r+.036,.19,dark,a,y,z0,0,0,half);
   p.cyl(.036,.26,steel,a,y,z0+.13,half);
   p.ring(.132,.014,red,a,y,z0+.266);
   for(let i=0;i<3;i++)p.bar(.25,.014,.015,red,a,y,z0+.266,0,0,i*Math.PI/3);
   p.cyl(.03,.041,gold,a,y,z0+.268,half);
 }
 for(const x of [10.67,12.91,14.25]){
   p.bar(.08,3.27,.08,dark,x,-.2,z0-.205);
   for(const y of [.72,1.15])p.bar(.074,.053,.36,steel,x,y,z0-.056);
   p.pad(.187,.28,.124,.012,steel,x,.42,z0+.017);
   for(const dx of [-.051,.051])p.line([[x+dx,.29,z0+.049],[x+dx,.154,z0+.049],[x+dx+.033,.02,z0],[x+dx+.033,-.91,z0]],.013,dark);
 }
 p.bake();
}
export function poolTrim(scene,basin,ladderX){
 const p=parts(scene),{x,z,width,depth}=basin,far=z+depth/2;
 for(const dx of [-.24,.24]){
   p.cyl(.079,.028,steel,ladderX+dx,.016,far+.32);
   p.cyl(.045,.039,steel,ladderX+dx,.041,far+.32);
   for(let j=0;j<4;j++)p.cyl(.007,.01,dark,ladderX+dx+.06*Math.sin(j*half),.032,far+.32+.06*Math.cos(j*half));
 }
 for(const h of [-.04,-.27,-.5,-.73])for(let i=-1;i<=1;i++)p.bar(.435,.004,.012,dark,ladderX,h+.017,far-.19+i*.024);
 for(const side of [-1,1]){
   const dz=z+side*(depth/2+.174);
   p.bar(width,.008,.094,finish(1,53,1),x,.006,dz);
   for(const s of [-1,1])p.bar(width,.009,.008,steel,x,.007,dz+s*.05);
   const dx=x+side*(width/2-.083);
   for(const offset of [-1.12,0,1.12]){
     p.ring(.083,.013,steel,dx,-.39,z+offset,0,half);
     p.cyl(.071,.014,glow,dx,-.39,z+offset,0,0,half);
   }
   p.cyl(.18,.012,finish(1),x+side*2,-1.067,z);
   p.ring(.18,.012,steel,x+side*2,-1.06,z,half);
 }
 p.bake();
}
