import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';import zlib from 'node:zlib';
import {buildSharedWorker902} from '../tools/home-web-905.mjs';
const read=p=>fs.readFileSync(p),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const root='live-ranking-updates/',m=JSON.parse(read(root+'home-v23-905.json'));
assert.equal(m.version,'1.4.5');assert.equal(m.filename,'home-v23-905-'+m.sha256.slice(0,16)+'.br');
const b=read(root+m.filename),v=read(root+'v1.4.5.json');assert.equal(sha(b),m.sha256);assert.equal(sha(v),m.bundleSHA256);assert.ok(b.length<2*1024*1024&&v.length<2*1024*1024);
const p=JSON.parse(zlib.brotliDecompressSync(b));assert.equal(p.schema,1);assert.equal(p.adapter,read('tools/home-web-905.mjs').toString());assert.equal(p.worker,await buildSharedWorker902());
for(const [name,data] of Object.entries(p.assets))assert.equal(data,read('.'+name).toString('base64'));
const base=JSON.parse(read(root+'v1.4.2.json')),candidate=JSON.parse(v);assert.equal(candidate.version,'1.4.5');assert.deepEqual(Object.keys(candidate.files),Object.keys(base.files));for(const f of Object.keys(base.files))if(!['image-relay.cjs','server.cjs','dashboard.html'].includes(f))assert.equal(candidate.files[f],base.files[f]);
const managed=candidate.files['image-relay.cjs'];assert.ok(managed.includes(m.sha256));assert.ok(managed.includes(m.filename));assert.ok(managed.includes('worker_threads'));assert.equal(JSON.parse(read(root+'manifest.json')).version,'1.4.2');
console.log('PASS versioned artifact hash, decoded shared source parity, updater size and unchanged stable/collector data modules');

// Simulate GitHub download with only the exact repository URL accepted. No real
// network request. Verify cache creation, offline reuse and rejection of tampering.
const {Worker}=await import('node:worker_threads'),os=await import('node:os'),path=await import('node:path');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'home-package905-')),source=read('tools/home-web-worker-905.cjs').toString();
async function launch(dir,bytes,offline){
 const injected=`const originalFetch=globalThis.fetch;globalThis.fetch=async(input,init)=>{const u=String(input);if(u==='https://raw.githubusercontent.com/kanenao/kanachin-app-collection/main/live-ranking-updates/${m.filename}'){if(${offline})throw Error('offline network called');if(init.redirect!=='error')throw Error('unsafe redirect');return new Response(Buffer.from(${JSON.stringify(bytes.toString('base64'))},'base64'));}throw Error('unexpected network');};\n`;
 const w=new Worker(injected+source,{eval:true,workerData:{sha256:m.sha256,filename:m.filename,dir,collectorPort:19405,offline}});
 try{return await new Promise((yes,no)=>{const t=setTimeout(()=>no(Error('worker timeout')),30000);w.once('message',msg=>{clearTimeout(t);yes(msg);});w.once('error',err=>{clearTimeout(t);no(err);});});}finally{await w.terminate();}
}
try{
 assert.equal((await launch(tmp,b,false)).type,'ready');assert.equal(sha(read(path.join(tmp,m.filename))),m.sha256);
 assert.equal((await launch(tmp,Buffer.alloc(0),true)).type,'ready');
 const bad=fs.mkdtempSync(path.join(tmp,'bad-'));assert.equal((await launch(bad,Buffer.from('corrupt'),false)).type,'failed');assert.equal(fs.existsSync(path.join(bad,m.filename)),false);
 console.log('PASS bounded fixed-source download, verified disk cache, offline reuse, and tampered payload rejection');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
