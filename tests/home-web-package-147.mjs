import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';import zlib from 'node:zlib';
import {buildSharedWorker902} from '../tools/home-web-905.mjs';
import {adaptHomeWeb147,patchClassicCopyright147} from '../tools/build-home-web-147.mjs';
const base='live-ranking-updates/',r=p=>fs.readFileSync(p),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const m=JSON.parse(r(base+'home-web-147.json')),v=r(base+'v1.4.7.json'),addon=r(base+m.filename),oldRaw=r(base+'v1.4.6.json'),old=JSON.parse(oldRaw),c=JSON.parse(v);
assert.equal(m.version,'1.4.7');assert.equal(m.filename,'home-v23-147-'+m.sha256.slice(0,16)+'.br');assert.equal(sha(v),m.bundleSHA256);assert.equal(sha(addon),m.sha256);
assert.equal(sha(oldRaw),'e292f47bfe812993194908fa1e182345cc6f50d325c874c4219659410360dd06');assert.ok(v.length<2*1024*1024&&addon.length<2*1024*1024);
assert.equal(JSON.parse(r(base+'manifest.json')).version,'1.4.6');assert.equal(c.version,'1.4.7');assert.deepEqual(Object.keys(c.files),Object.keys(old.files));
for(const f of Object.keys(old.files))if(!['server.cjs','dashboard.html','image-relay.cjs'].includes(f))assert.equal(c.files[f],old.files[f],f);
assert.equal(c.files['server.cjs'],old.files['server.cjs'].replaceAll('1.4.6','1.4.7'));
assert.equal(c.files['dashboard.html'],patchClassicCopyright147(old.files['dashboard.html'].replaceAll('1.4.6','1.4.7')));
const oldAddon=r(base+'home-v23-911-fb23b8425fff51d5.br');assert.equal(sha(oldAddon),'fb23b8425fff51d519ae55e4c9dca273e7f93b68c4cd28c88d4623a522c9a5ad');
const before=JSON.parse(zlib.brotliDecompressSync(oldAddon)),after=JSON.parse(zlib.brotliDecompressSync(addon));
assert.equal(after.schema,1);assert.deepEqual(after.assets,before.assets);assert.equal(after.adapter,adaptHomeWeb147(r('tools/home-web-905.mjs').toString()));assert.equal(after.worker,await buildSharedWorker902());
assert.match(after.worker,/summonOfficialLink913/);assert.match(after.worker,/summonAuto914/);assert.match(after.worker,/rankingCopyright915/);assert.match(after.worker,/kanachinCopyright916/);assert.ok(c.files['image-relay.cjs'].includes(m.sha256));assert.ok(c.files['image-relay.cjs'].includes(m.filename));assert.match(c.files['image-relay.cjs'],/sec-fetch-dest/);
for(const [f,s] of Object.entries(c.files))assert.ok(Buffer.byteLength(s)<=512*1024,f);
console.log('v1.4.7 exact candidate source parity, old assets and immutable manifest pass');
// Exercise the exact fixed-source addon loader, local hash validation and offline reuse.
const {Worker}=await import('node:worker_threads'),os=await import('node:os'),path=await import('node:path');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'home-package147-')),source=r('tools/home-web-worker-905.cjs').toString().replace('home-v23-905-[a-f0-9]{16}','home-v23-147-[a-f0-9]{16}');
assert.ok(c.files['image-relay.cjs'].includes(JSON.stringify(source)));
async function launch(dir,bytes,offline){
 const injected="globalThis.fetch=async(input,init)=>{const u=String(input);if(u==='https://raw.githubusercontent.com/kanenao/kanachin-app-collection/main/live-ranking-updates/"+m.filename+"'){if("+String(offline)+")throw Error('offline network called');if(init.redirect!=='error')throw Error('unsafe redirect');return new Response(Buffer.from("+JSON.stringify(bytes.toString('base64'))+",'base64'));}throw Error('unexpected network');};\n";
 const w=new Worker(injected+source,{eval:true,workerData:{sha256:m.sha256,filename:m.filename,dir,collectorPort:19417,offline}});
 try{return await new Promise((yes,no)=>{const t=setTimeout(()=>no(Error('worker timeout')),30000);w.once('message',msg=>{clearTimeout(t);yes(msg);});w.once('error',err=>{clearTimeout(t);no(err);});});}finally{await w.terminate();}
}
const bad=fs.mkdtempSync(path.join(os.tmpdir(),'home-package147-bad-'));
try{
 assert.equal((await launch(tmp,addon,false)).type,'ready');assert.equal(sha(r(path.join(tmp,m.filename))),m.sha256);
 assert.equal((await launch(tmp,Buffer.alloc(0),true)).type,'ready');assert.equal((await launch(bad,Buffer.from('corrupt'),false)).type,'failed');assert.equal(fs.existsSync(path.join(bad,m.filename)),false);
 console.log('fixed addon source, hash cache, no network offline and corrupt refusal PASS');
}finally{fs.rmSync(tmp,{recursive:true,force:true});fs.rmSync(bad,{recursive:true,force:true});}
