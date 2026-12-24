// Build the published A5 site: node tools/build-site.mjs <source folder> <output folder>
// Joins the page's scripts and stylesheets, in page order, into a few minified files.
// The source files are published too: the worker and lazy loaders still open some by name.
import {createHash} from 'node:crypto';
import {cpSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';

const [src,out]=process.argv.slice(2).map(p=>p&&resolve(p));
if(!src||!out)throw Error('usage: build-site.mjs <source folder> <output folder>');
const {transformSync}=createRequire(join(process.env.ESBUILD_HOME||process.cwd(),'/'))('esbuild');
const CHUNKS=4;
// main.js reads its own script address, so it stays a separate file.
const KEEP=new Set(['js/main.js']);

mkdirSync(out,{recursive:true});
for(const dir of ['assets','js'])cpSync(join(src,dir),join(out,dir),{recursive:true});
for(const f of readdirSync(src))if(/\.(html|css)$/.test(f))cpSync(join(src,f),join(out,f));

const read=f=>readFileSync(join(src,f),'utf8');
function emit(prefix,ext,code){
  const name=prefix+createHash('sha256').update(code).digest('hex').slice(0,10)+'.'+ext;
  writeFileSync(join(out,name),code);return name;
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
const total=js.reduce((n,m)=>n+read(m[1]).length,0),at=html.indexOf('js/main.js');
if(at<0)throw Error('main.js not found');
let files=0;
// Scripts before and after main.js are joined separately, so the page order never changes.
for(const group of [js.filter(m=>m.index<at),js.filter(m=>m.index>at)]){
  if(!group.length)continue;
  const chunks=[[]];let size=0;
  for(const code of group.map(source)){
    if(size>=total/CHUNKS*chunks.length)chunks.push([]);
    chunks.at(-1).push(code);size+=code.length;
  }
  files+=chunks.length;
  swap(group,chunks.map(list=>'<script src="'+emit('js/app-','js',transformSync(list.join('\n;\n'),{loader:'js',minify:true,target:'es2022',charset:'utf8'}).code)+'"></script>').join('\n  '));
}
writeFileSync(join(out,'index.html'),html.replace(/\n(?:[ \t]*\n)+/g,'\n'));
console.log('Built '+js.length+' scripts into '+files+' files and '+css.length+' stylesheets into 1');
