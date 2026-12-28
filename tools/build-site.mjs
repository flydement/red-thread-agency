// Build the published A5 site: node tools/build-site.mjs <source folder> <output folder>
// Joins the page's scripts and stylesheets, in page order, into a few minified files.
// The source files are published too: the worker and lazy loaders still open some by name.
// Joined files are named after their content and kept on the device by sw.js. GitHub Pages marks every file
// as new on each publish, so without that a returning player would download everything again.
import {createHash} from 'node:crypto';
import {cpSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';

const [src,out]=process.argv.slice(2).map(p=>p&&resolve(p));
if(!src||!out)throw Error('usage: build-site.mjs <source folder> <output folder>');
const {transformSync}=createRequire(join(process.env.ESBUILD_HOME||process.cwd(),'/'))('esbuild');
// A new joined file starts at each of these. Fixed names, not sizes: an edit then only changes its own group.
const STARTS=['config','relationshipOrientation','engine','ui','n2','m386ExperienceDetails','r4TownProgress','m3Desk'].map(n=>'js/'+n+'.js');
// main.js reads its own script address, so it stays a separate file.
const KEEP=new Set(['js/main.js']);

mkdirSync(out,{recursive:true});
for(const dir of ['assets','js'])cpSync(join(src,dir),join(out,dir),{recursive:true});
for(const f of readdirSync(src))if(/\.(html|css)$/.test(f))cpSync(join(src,f),join(out,f));

const read=f=>readFileSync(join(src,f),'utf8');
const built=[];
function emit(prefix,ext,code){
  const name=prefix+createHash('sha256').update(code).digest('hex').slice(0,10)+'.'+ext;
  writeFileSync(join(out,name),code);built.push(name);return name;
}
let html=read('index.html');
// Swap the first matched tag for `tags` and drop the others; everything else stays as written.
function swap(found,tags){
  found.forEach(([tag],i)=>{
    if(html.split(tag).length!==2)throw Error('tag is not unique: '+tag);
    html=html.replace(tag,()=>i?'':tags);
  });
}

const css=[...html.matchAll(/<link rel="stylesheet" href="([\w-]+\.css)(?:\?[^"]*)?"\s*\/?>/g)];
if(!css.length)throw Error('no stylesheets found');
const style=css.map(m=>read(m[1])).join('\n');
if(/@import/.test(style))throw Error('@import cannot be joined');
swap(css,'<link rel="stylesheet" href="'+emit('app-','css',transformSync(style,{loader:'css',minify:true}).code)+'" />');

// Positions below refer to the page after the stylesheets were joined.
const js=[...html.matchAll(/<script src="(js\/[\w-]+\.js)(?:\?[^"]*)?"><\/script>/g)].filter(m=>!KEEP.has(m[1]));
if(js.length!==new Set(js.map(m=>m[1])).size)throw Error('a script is listed twice');
const source=m=>{
  const code=read(m[1]);
  // One strict file would switch its whole chunk to strict mode, so every file must already be strict,
  // either at the top or inside the function that wraps it.
  if(!/^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*(?:\(\(\)\s*=>\s*\{\s*|\(function\s*\(\)\s*\{\s*)?(['"])use strict\1/.test(code))throw Error(m[1]+' must start with "use strict"');
  return code;
};
for(const f of STARTS)if(!js.some(m=>m[1]===f))throw Error('group start is not on the page: '+f);
const at=html.indexOf('js/main.js');
if(at<0)throw Error('main.js not found');
let files=0;
// Scripts before and after main.js are joined separately, so the page order never changes.
for(const group of [js.filter(m=>m.index<at),js.filter(m=>m.index>at)]){
  if(!group.length)continue;
  const chunks=[];
  for(const m of group){
    if(!chunks.length||STARTS.includes(m[1]))chunks.push([]);
    chunks.at(-1).push(source(m));
  }
  files+=chunks.length;
  swap(group,chunks.map(list=>'<script src="'+emit('js/app-','js',transformSync(list.join('\n;\n'),{loader:'js',minify:true,target:'es2022',charset:'utf8'}).code)+'"></script>').join('\n  '));
}
// Only the joined files go through the worker. Their name changes with their content, so a kept copy is never stale.
writeFileSync(join(out,'sw.js'),`'use strict';
const NAME='a5-app',FILES=${JSON.stringify(built)}.map(f=>new URL(f,self.registration.scope).href),JOINED=/\\/app-[0-9a-f]{10}\\.(?:js|css)$/;
const keep=async(c,url)=>{if(await c.match(url))return;const r=await fetch(url);if(r.ok)await c.put(url,r);};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(NAME).then(c=>Promise.allSettled(FILES.map(f=>keep(c,f)))).catch(()=>{}));});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await self.clients.claim();
  try{const c=await caches.open(NAME);for(const r of await c.keys())if(!FILES.includes(r.url))await c.delete(r);}catch{}
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope)||!JOINED.test(e.request.url))return;
  e.respondWith((async()=>{
    const c=await caches.open(NAME).catch(()=>null),hit=await c?.match(e.request.url).catch(()=>null);if(hit)return hit;
    const r=await fetch(e.request);if(c&&r.ok)e.waitUntil(c.put(e.request.url,r.clone()).catch(()=>{}));return r;
  })());
});
`);
if(html.split('</body>').length!==2)throw Error('expected one </body>');
html=html.replace('</body>',()=>"  <script>addEventListener('load',()=>navigator.serviceWorker?.register('sw.js').catch(()=>{}));</script>\n</body>");
writeFileSync(join(out,'index.html'),html.replace(/\n(?:[ \t]*\n)+/g,'\n'));
console.log('Built '+js.length+' scripts into '+files+' files and '+css.length+' stylesheets into 1');
