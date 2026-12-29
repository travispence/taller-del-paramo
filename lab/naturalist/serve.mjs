// Local, read-only comparison. An older generation is read straight from
// the sibling checkout's object database. Neither worktree is switched.
import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile, realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {extname, join, sep} from 'node:path';

const here=fileURLToPath(new URL('.',import.meta.url));
const taller=await realpath(join(here,'../..'));
const game=await realpath(join(taller,'../cajas-expedition'));
const port=Number(process.env.NATURALIST_PORT||8796);
if(!Number.isInteger(port)||port<1||port>65535) throw Error('Invalid NATURALIST_PORT');
const revision='1978a4e292b61f0e91b1c9adab1539c1b6e87343';
// The flight team's changes landed between the first specimen plates and
// the matched game runs. Leave both controls reproducible.
const control='d0654fa86e26fbe4c7a52dfde5d289af55fe1c7d';
const run=promisify(execFile);
const types={'.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.html':'text/html',
 '.csv':'text/csv','.tsv':'text/tab-separated-values','.css':'text/css','.md':'text/plain','.txt':'text/plain','.svg':'image/svg+xml','.webp':'image/webp',
 '.jpg':'image/jpeg','.png':'image/png','.gltf':'model/gltf+json','.glb':'model/gltf-binary',
 '.animal':'application/octet-stream','.bin':'application/octet-stream','.mp3':'audio/mpeg','.webm':'video/webm','.mp4':'video/mp4'};
const mount='/lab/naturalist/';
const flight='/experiments/flight/';
const archive=new Map();
async function original(path,hash=revision) {
  const key=hash+':'+path;
  if(!archive.has(key)){
    const task=run('git',['show',hash+':'+path.slice(1)],{
      cwd:game,encoding:'buffer',maxBuffer:32*1024*1024
    }).then(({stdout})=>stdout);
    archive.set(key,task);
    // Avoid retaining an entire second set of game textures and sounds.
    task.then(data=>{if(data.length>256*1024)archive.delete(key)},()=>archive.delete(key));
  }
  return archive.get(key);
}
let previous=new Set(),matched=new Set();
try { previous=new Set(JSON.parse(await original('/files.json')));
  matched=new Set(JSON.parse(await original('/files.json',control))); }
catch { console.warn('Local Git baseline unavailable. Only current specimens can be opened.'); }
let current,stamp=0;
async function gameFiles(){
  if(!current || Date.now()-stamp>1000){
    current=new Set(JSON.parse(await readFile(join(game,'files.json'),'utf8')));
    stamp=Date.now();
  }
  return current;
}
async function safeRead(root,path){
  const file=await realpath(join(root,path));
  if(!file.startsWith(root+sep))throw Error('Outside root');
  return readFile(file);
}
const server=createServer(async(req,res)=>{
  const stop=status=>{res.writeHead(status);res.end()};
  if(!['GET','HEAD'].includes(req.method)||!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))return stop(403);
  try {
    const url=new URL(req.url,'http://127.0.0.1:'+port);
    let path=url.pathname;
    if(path==='/'||path===mount.slice(0,-1)){
      res.writeHead(302,{Location:mount+url.search});return res.end();
    }
    if(path==='/favicon.ico')return stop(204);
    const baseline=path.startsWith('/control/')?control:path.startsWith('/before/')?revision:null;
    const before=Boolean(baseline);
    if(before)path=path.slice(baseline===control?8:7);
    if(path.endsWith('/'))path+='index.html';
    if(!/^\/[\w./-]+$/.test(path)||path.includes('/.'))return stop(404);
    const mime=types[extname(path)];
    if(!mime)return stop(404);
    let data;
    const study=path.startsWith(mount)&&!before;
    if(!before&&path==='/assets/GLTFExporter.js'){
      const code=await safeRead(taller,'node_modules/three/examples/jsm/exporters/GLTFExporter.js');
      data=Buffer.from(code.toString().replace("from 'three';","from '/experiments/flight/vendor/three.module.js';"));
    }else if(!before&&/^\/examples\/plants\/[a-z0-9-]+\/reference\.webp$/.test(path))data=await safeRead(taller,path);
    else if(study && !path.endsWith('/serve.mjs')) data=await safeRead(here.slice(0,-1),path.slice(mount.length));
    else if(!before && /^\/experiments\/polylepis\/references\/field-0[1-6]\.webp$/.test(path))data=await safeRead(taller,path);
    else {
      const allowed=baseline===control?matched:before?previous:await gameFiles();
      if(!allowed.has(path))return stop(path===flight+'data/scenery.json'?204:404);
      data=before?await original(path,baseline):await safeRead(game,path);
      // Provide read-only access to the original renderer for isolated plates.
      // The exploration game never requests this module variant.
      if(before&&path===flight+'js/llaviucu/forest.js'&&url.search==='?study')
        data=Buffer.concat([data,Buffer.from('\nexport {forestMaterial,wrapBark};\n')]);
    }
    const frame=['botanical/index.html','llaviucu/index.html'].some(p=>path===flight+p)&&url.searchParams.has('inPlayer');
    const rangeHeaders={};
    let status=200;
    if(study&&mime==='video/mp4'){
      rangeHeaders['Accept-Ranges']='bytes';
      const total=data.length;
      const range=req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
      if(req.method==='GET'&&range&&(range[1]||range[2])){
        const start=range[1]?Number(range[1]):Math.max(0,total-Number(range[2]));
        const end=range[1]&&range[2]?Math.min(total-1,Number(range[2])):total-1;
        if(start>=total||start>end){
          res.writeHead(416,{'Content-Range':'bytes */'+total});return res.end();
        }
        status=206;
        rangeHeaders['Content-Range']='bytes '+start+'-'+end+'/'+total;
        data=data.subarray(start,end+1);
      }
      rangeHeaders['Content-Length']=data.length;
    }
    res.writeHead(status,{...rangeHeaders,'Content-Type':mime+(mime.startsWith('text/')?'; charset=utf-8':''),
      'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'self'; connect-src 'self' blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors "+(frame?"'self'":"'none'")});
    res.end(req.method==='HEAD'?undefined:data);
  }catch(e){if(e.code!=='ENOENT')console.warn(req.url,e.message);stop(404);}
});
server.listen(port,'127.0.0.1',()=>console.log('Naturalist workshop at http://127.0.0.1:'+port+mount));
