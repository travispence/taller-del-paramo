// Package the same viewer and its local static ES modules for opening via file://.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {photos} from './reach.mjs';
const here=new URL('./',import.meta.url), root=new URL('../../',here);
const output=new URL('out/stream-reaches.html',root);
const key=url=>'taller/'+url.pathname.slice(root.pathname.length);
const read=url=>readFile(url,'utf8');
const data=(mime,bytes)=>'data:'+mime+';base64,'+Buffer.from(bytes).toString('base64');
const imports={};
async function packModule(url){
  const id=key(url);
  if(Object.hasOwn(imports,id))return;
  let source=await read(url);
  const deps=[];
  source=source.replace(/(\bfrom\s*)(["'])(\.[^"']+)\2/g,(_,from,quote,path)=>{
    const dep=new URL(path,url);deps.push(dep);return from+quote+key(dep)+quote;
  });
  imports[id]=data('text/javascript',source);
  for(const dep of deps)await packModule(dep);
}
const entry=new URL('viewer.mjs',here);
await packModule(entry);
const images={};
for(const id of [...Object.keys(photos),'turfTile','stoneTile'])images[id]=data('image/webp',await readFile(new URL('photos/'+id+'.webp',here)));
const style=await read(new URL('reaches.css',here));
const license=await read(new URL('vendor/three/LICENSE',root));
const html=(await read(new URL('index.html',here)))
  .replace('href="photos/steps.webp"',()=> 'href="'+images.steps+'"')
  .replace('<link rel="stylesheet" href="reaches.css">',()=>'<style>'+style+'</style>')
  .replace('<script type="module" src="viewer.mjs"></script>',()=>[
    '<!-- '+license+' -->',
    '<script type="importmap">'+JSON.stringify({imports})+'</script>',
    '<script type="application/json" id="packed-photos">'+JSON.stringify(images)+'</script>',
    '<script type="module">import "'+key(entry)+'";</script>',
  ].join('\n'));
await mkdir(new URL('./',output),{recursive:true});
await writeFile(output,html);
console.log(output.pathname);
