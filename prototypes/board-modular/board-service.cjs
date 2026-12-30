'use strict';
// Prototype only: not imported by production or the installed supervisor.
const {fork}=require('node:child_process');
const {verify,createHash}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const childPath=path.join(__dirname,'board-child.cjs');
const maxBytes=256*1024;
function canonical(m){return Buffer.from(JSON.stringify(['kanachin-board-module-proof-v1',m.service,m.sequence,m.abi,m.sha256]));}
function fail(status=503){return Object.assign(Error('board unavailable'),{status});}
function validPackage(m,bytes,key,minimum){
 if(!m||m.service!=='board'||m.abi!==1||!Number.isSafeInteger(m.sequence)||m.sequence<=minimum||!Buffer.isBuffer(bytes)||bytes.length>maxBytes||bytes.length===0||!/^[a-f0-9]{64}$/.test(m.sha256)||typeof m.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(m.signature))throw Error('invalid package');
 if(createHash('sha256').update(bytes).digest('hex')!==m.sha256||!verify(null,canonical(m),key,Buffer.from(m.signature,'base64')))throw Error('unverified package');
}
function exited(p){return new Promise((resolve,reject)=>{if(p.exitCode!==null||p.signalCode!==null)return resolve();p.once('exit',resolve);p.once('error',reject);});}
function deadline(p,timeout){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(fail()),timeout)})]).finally(()=>clearTimeout(t));}
class BoardServiceProof{
 constructor({dir,filename,key,secret,timeout=2500}){
  if(typeof secret!=='string'||secret.length<32)throw Error('dedicated key required');
  this.dir=dir;this.filename=filename;this.key=key;this.secret=secret;this.timeout=timeout;this.seq=0;this.phase='offline';this.pending=new Map();this.id=0;this.child=null;this.package=null;this.busy=false;this.unsafe=false;
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
 }
 start(pkg,mode,db){
  const p=fork(childPath,[mode,pkg.source,pkg.manifest.sha256,db],{env:{PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'',BOARD_HOME_LINK_SECRET:this.secret},stdio:['ignore','ignore','ignore','ipc']});
  let ready=false;
  const started=deadline(new Promise((resolve,reject)=>{
   p.on('message',m=>{
    if(m?.kind==='ready'&&!ready){ready=true;resolve(p);}
    if(m?.kind==='failed'&&!ready)reject(fail());
    if(m?.kind==='result'&&this.child===p){const x=this.pending.get(m.id);if(x){this.pending.delete(m.id);m.ok?x.resolve(m.data):x.reject(fail(m.status));}}
   });
   p.once('error',reject);p.once('exit',()=>{if(!ready)reject(fail());if(this.child===p){this.child=null;this.phase='offline';this.rejectPending();}});
  }),this.timeout);
  return {p,started};
 }
 rejectPending(){for(const x of this.pending.values())x.reject(fail());this.pending.clear();}
 async stop(p){if(!p)return;const done=exited(p);if(p.connected)try{p.send({kind:'drain'},()=>{})}catch{}try{await deadline(done,this.timeout)}catch{p.kill();try{await deadline(done,this.timeout)}catch(e){this.unsafe=true;this.phase='quarantined';throw e}}}
 async launch(pkg,db=this.filename,mode='serve'){
  const {p,started}=this.start(pkg,mode,db);
  try{await started;if(mode==='preflight')await deadline(exited(p),this.timeout);return p;}
  catch(e){await this.stop(p);throw e;}
 }
 status(){return {state:this.phase,sequence:this.seq};}
 async call(headers,body){
  const p=this.child;if(this.phase!=='ready'||!p?.connected||this.pending.size>=8||typeof body!=='string'||Buffer.byteLength(body)>8192)throw fail();
  const id=++this.id;const result=new Promise((resolve,reject)=>this.pending.set(id,{resolve,reject}));
  try{p.send({kind:'request',id,headers:{'x-board-time':headers['x-board-time'],'x-board-nonce':headers['x-board-nonce'],'x-board-signature':headers['x-board-signature']},body},e=>{if(e){const x=this.pending.get(id);this.pending.delete(id);x?.reject(fail());}});return await deadline(result,this.timeout);}
  finally{this.pending.delete(id);}
 }
 async install(manifest,bytes){
  if(this.busy||this.unsafe)throw fail();
  validPackage(manifest,bytes,this.key,this.seq);
  this.busy=true;const last=this.package;let staged,oldStopped=false;
  try{
   const staging=fs.mkdtempSync(path.join(this.dir,'pkg-'));const source=path.join(staging,'board.cjs');
   fs.writeFileSync(source,bytes,{flag:'wx',mode:0o400});staged={manifest:{...manifest},source};
   const scratch=fs.mkdtempSync(path.join(this.dir,'preflight-'));
   try{await this.launch(staged,path.join(scratch,'board-v1.sqlite'),'preflight');}finally{fs.rmSync(scratch,{recursive:true,force:true});}
   this.phase='updating';const prior=this.child;
   // Stop accepting new requests, allow outstanding replies to drain, then close.
   const until=Date.now()+this.timeout;while(this.pending.size&&Date.now()<until)await new Promise(r=>setTimeout(r,10));
   this.rejectPending();this.child=null;await this.stop(prior);oldStopped=true;
   this.child=await this.launch(staged);this.package=staged;this.seq=manifest.sequence;this.phase='ready';return this.status();
  }catch(e){
   if(this.unsafe){this.phase='quarantined';}
   else if(oldStopped&&last){try{this.child=await this.launch(last);this.phase='ready';}catch{this.phase='offline';}}
   else if(!this.child)this.phase='offline';
   throw e;
  }finally{this.busy=false;}
 }
 async close(){this.phase='offline';const p=this.child;this.child=null;this.rejectPending();await this.stop(p);}
}
module.exports={BoardServiceProof,canonical};
