process.chdir(require('node:path').join(__dirname,'..'));
const {chromium}=require(process.env.PLAYWRIGHT_PATH || 'playwright');
(async()=>{const browser=await chromium.launch({channel:"chrome",headless:true,args:["--enable-unsafe-swiftshader"]});try{
const p=await browser.newPage({viewport:{width:960,height:580}});p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,350)));p.setDefaultTimeout(20000);
await p.route("**/*",r=>{let u=new URL(r.request().url());if(u.origin!=="http://127.0.0.1:8721")return r.abort();const f='dist'+u.pathname+(u.pathname.endsWith("/")?"index.html":"");return r.fulfill({path:f})});
await p.route("http://127.0.0.1:8721/",r=>r.fulfill({contentType:"text/html",body:'<body></body>'}));await p.goto("http://127.0.0.1:8721/");
const code=require("esbuild").buildSync({entryPoints:['room3d/probe-source.js'],bundle:true,write:false,loader:{'.webp':'dataurl'}}).outputFiles[0].text;
await p.addScriptTag({content:code});await p.waitForTimeout(2600);
const fs=require('fs');fs.mkdirSync('dist/materials/probes',{recursive:true});
for(const room of ['outside','deck','reception','lab','lounge','trophy','pool','plant']){
 const data=await p.evaluate(room=>capture(room),room);
 if(!data.startsWith("data:image/webp"))throw Error(data.slice(0,30));
 fs.writeFileSync('dist/materials/probes/'+room+'.webp',Buffer.from(data.split(',')[1],'base64'));console.log(room,data.length);
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
