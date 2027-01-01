'use strict';
const {parentPort,workerData}=require('node:worker_threads');
const {readFile,writeFile,rename,stat,unlink}=require('node:fs/promises');
const {resolve,basename}=require('node:path');
const {createHash,randomBytes}=require('node:crypto');
const {brotliDecompressSync}=require('node:zlib');
const {sha256,filename,dir,collectorPort,offline}=workerData;
const MAX=2*1024*1024,MAX_RAW=10*1024*1024;
const verify=b=>b.length>0&&b.length<=MAX&&createHash('sha256').update(b).digest('hex')===sha256;
async function local(file){try{const info=await stat(file);if(!info.isFile()||info.size>MAX)return null;const b=await readFile(file);return verify(b)?b:null;}catch{return null;}}
async function obtain(){
 if(!/^[a-f0-9]{64}$/.test(sha256)||!/^home-v23-905-[a-f0-9]{16}\.br$/.test(filename)||basename(filename)!==filename)throw Error('invalid addon metadata');
 const file=resolve(dir,filename),old=await local(file);if(old)return old;
 if(offline)throw Error('offline fixture missing');
 // The user already uses the same repository for the existing auto updater.
 // This versioned binary is authenticated by the digest inside the update bundle.
 const url='https://raw.githubusercontent.com/kanenao/kanachin-app-collection/main/live-ranking-updates/'+filename;
 const r=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!r.ok||!r.body)throw Error('addon unavailable');
 const reader=r.body.getReader(),chunks=[];let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>MAX){await reader.cancel();throw Error('addon too large');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
 const bytes=Buffer.concat(chunks,n);if(!verify(bytes))throw Error('addon integrity mismatch');
 // Cache only the verified immutable file in this update version's directory.
 const tmp=file+'.'+randomBytes(8).toString('hex')+'.tmp';
 try{await writeFile(tmp,bytes,{flag:'wx'});await rename(tmp,file);}catch{await unlink(tmp).catch(()=>{});}
 return bytes;
}
(async()=>{
 const bytes=await obtain(),packageData=JSON.parse(brotliDecompressSync(bytes,{maxOutputLength:MAX_RAW}).toString('utf8'));
 if(packageData.schema!==1||typeof packageData.adapter!=='string'||typeof packageData.worker!=='string'||typeof packageData.assets!=='object')throw Error('invalid package');
 const mod=await import('data:text/javascript;base64,'+Buffer.from(packageData.adapter).toString('base64'));
 const server=await mod.startHomeWeb902({port:0,collectorPort,webFallback:false,buildCode:packageData.worker,assetBytes:packageData.assets});
 parentPort.postMessage({type:'ready',port:server.address().port});
})().catch(()=>{parentPort.postMessage({type:'failed'});process.exitCode=1;});
