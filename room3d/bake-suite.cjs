process.chdir(require('node:path').join(__dirname,'..'));
const {chromium}=require(process.env.PLAYWRIGHT_PATH || 'playwright');
(async()=>{const browser=await chromium.launch({channel:"chrome",headless:true,args:["--enable-unsafe-swiftshader"]});try{
const p=await browser.newPage({viewport:{width:960,height:580}});p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,350)));p.setDefaultTimeout(20000);
await p.route("**/*",r=>{let u=new URL(r.request().url());if(u.origin!=="http://127.0.0.1:8721")return r.abort();const f='dist'+u.pathname+(u.pathname.endsWith("/")?"index.html":"");return r.fulfill({path:f})});
await p.route('**/index.html-bake',r=>r.fulfill({contentType:'text/html',body:require('fs').readFileSync('dist/deck-world/index.html','utf8').replace(/<script type="module".*?<\/script>/,'')}));
await p.goto("http://127.0.0.1:8721/deck-world/index.html-bake");
const fs=require('fs');
const src=fs.readFileSync('room3d/world.js','utf8')+'\n'+fs.readFileSync('room3d/suite-capture.js','utf8');
const code=require('esbuild').buildSync({stdin:{contents:src,resolveDir:require('path').resolve('room3d')},bundle:true,write:false,define:{CINEMA:'true',CAPTURE:'true'},loader:{'.webp':'dataurl'}}).outputFiles[0].text;
await p.addScriptTag({content:code});await p.waitForTimeout(4000);
for(const x of [-3,0,3]){
 const data=await p.evaluate(x=>capture(x),x);
 if(!data.startsWith('data:image/webp'))throw Error(data.slice(0,30));
 fs.writeFileSync('dist/materials/probes/suite'+x+'.webp',Buffer.from(data.split(',')[1],'base64'));console.log(x,data.length);
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
