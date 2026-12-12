import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const save=(p,s)=>writeFileSync('dist/'+p,s);
const load=p=>readFileSync('dist/'+p,'utf8');
const config={bundle:true,format:'esm',minify:true,target:'es2022',loader:{'.webp':'dataurl'},define:{CINEMA:'true'}};
await build({...config,entryPoints:['room3d/experience.js'],outfile:'dist/cinema-campus.js'});
await build({...config,entryPoints:['room3d/world.js'],outfile:'dist/deck-world/cinema.js'});
save('cinema-room.js',load('room.js').replace(/room3d\.js\?v=[\w-]+/,'cinema-campus.js'));
save('cinema.html',load('index.html').replace(/src="room\.js[^"]*"/,'src="cinema-room.js"')
 .replace('<meta property="og:url" content="https://choyjohim-hash.github.io/command-deck/">','<meta property="og:url" content="https://choyjohim-hash.github.io/command-deck/cinema.html">')
 .replace('          <a href="https://virtual-tour','          <a href="deck-world/cinema.html">Walk the operator room</a>\n          <a href="https://virtual-tour'));
save('deck-world/cinema.html',load('deck-world/index.html').replace('deck-world/world.js','deck-world/cinema.js')
 .replace('href="./">Full tour','href="cinema.html">Full campus').replace('Walkable study','Operations suite'));

await build({...config,entryPoints:['room3d/stereo/view.js'],outfile:'dist/deck-world/stereo/view.js'});
