// Offline only. Run from room3d with Playwright and Chrome installed.
import { build } from 'esbuild';
import {createRequire} from 'node:module';
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const code=(await build({stdin:{contents:`
import {finishCampus} from './cinema.js';
import {createRoom} from './space.js';
import {Matrix4,Vector3,LoadingManager,DefaultLoadingManager} from 'three';
window.extract=async()=>{
 const loaded=new Promise(resolve=>DefaultLoadingManager.onLoad=resolve);
 const campus=createRoom(()=>{}),{scene,doors,flute}=campus;
 if(${!!process.argv[3]})finishCampus(campus,()=>{});
 await loaded;
 for(const door of Object.values(doors))door.setProgress(1);
 scene.updateMatrixWorld(true);
 const pos=new Vector3(),mat=new Matrix4();
 let vertices=[];
 window.emitters=[];
 scene.traverse(o=>{
   if(o.isPointLight||o.isRectAreaLight||o.isSpotLight){
     const p=o.getWorldPosition(new Vector3());
     window.emitters.push([...p.toArray(),...o.color.toArray(),o.intensity,o.width||0,o.height||0]);
   }
 });
 scene.traverse(o=>{
  if(!o.isMesh||!o.visible||o.isReflector||o.userData.outdoorSky||o===flute)return;
  const materials=[o.material].flat();
  if(!materials.some(m=>m.visible&&!m.transparent&&!m.isMeshBasicMaterial))return;
  const g=o.geometry, attr=g.attributes.position;
  for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
   if(o.isInstancedMesh){o.getMatrixAt(k,mat);mat.premultiply(o.matrixWorld)}
   else mat.copy(o.matrixWorld);
   for(let i=0;i<(g.index?.count??attr.count);i++){
    pos.fromBufferAttribute(attr,g.index?g.index.getX(i):i).applyMatrix4(mat);
    vertices.push(pos.x,pos.y,pos.z);
   }
  }
 });
 window.tris=new Float32Array(vertices);
 return window.tris.byteLength;
};`,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'dataurl'}})).outputFiles[0].text;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage();
 await page.route('**/*',r=>{
  const path=new URL(r.request().url()).pathname;
  if(path==='/')return r.fulfill({body:'<html></html>',contentType:'text/html'});
  return existsSync('../dist'+path)?r.fulfill({path:'../dist'+path}):r.abort();
 });
 await page.goto('http://localhost/');
 await page.addScriptTag({content:code});
 const bytes=await page.evaluate(()=>window.extract());
 console.log('Geometry bytes',bytes);
 if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(await page.evaluate(()=>window.emitters)));
 for(let i=0;i<bytes;i+=1500000){
  const data=await page.evaluate(i=>{
   const arr=new Uint8Array(window.tris.buffer,i,Math.min(1500000,window.tris.byteLength-i));
   let s='';for(let j=0;j<arr.length;j+=32768)s+=String.fromCharCode(...arr.subarray(j,j+32768));
   return btoa(s)
  },i);
  writeFileSync(process.argv[2],Buffer.from(data,'base64'),{flag:i?'a':'w'});
 }
}finally{await browser.close()}
