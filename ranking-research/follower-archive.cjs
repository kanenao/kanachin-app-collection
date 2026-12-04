'use strict';
// Single writer. Flush in the collector process, not the ranking HTTP request path.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {createFollowerStore}=require('./follower-history.cjs');
function openFollowerArchive(file,{storeOptions={},maxBytes=128*1024*1024,io=fs,nonce=()=>crypto.randomUUID()}={}){
 if(typeof file!=='string'||!file||!Number.isSafeInteger(maxBytes)||maxBytes<1024)throw Error('invalid archive configuration');
 const target=path.resolve(file),store=createFollowerStore(storeOptions);
 let dirty=false,fd;
 try{fd=io.openSync(target,'r');}catch(e){if(e.code!=='ENOENT')throw e;}
 if(fd!==undefined){
  try{
   const stat=io.fstatSync(fd);
   if(!stat.isFile()||stat.size>maxBytes)throw Error('invalid archive size or type');
   const raw=io.readFileSync(fd);
   if(raw.length>maxBytes)throw Error('archive too large');
   store.restore(JSON.parse(raw.toString('utf8')));
  }finally{io.closeSync(fd);}
 }
 function observe(o){const accepted=store.observe(o);if(accepted)dirty=true;return accepted;}
 function flush(){
  if(!dirty)return false;
  const raw=JSON.stringify(store.snapshot());
  if(Buffer.byteLength(raw,'utf8')>maxBytes)throw Error('archive too large');
  io.mkdirSync(path.dirname(target),{recursive:true});
  const temp=target+'.'+nonce()+'.tmp';
  let handle,created=false;
  try{
   handle=io.openSync(temp,'wx',0o600);created=true;
   io.writeFileSync(handle,raw,'utf8');io.fsyncSync(handle);io.closeSync(handle);handle=undefined;
   io.renameSync(temp,target);created=false;dirty=false;return true;
  }finally{
   if(handle!==undefined)try{io.closeSync(handle);}catch{}
   if(created)try{io.unlinkSync(temp);}catch{}
  }
 }
 return {observe,flush,profile:store.profile,ranking:store.ranking,get dirty(){return dirty;}};
}
// Structured observations only; does not infer why a count changed.
function followerEvidence(archive,platform,id){
 const p=archive.profile(platform,id);
 return {schema:1,platform:p.platform,id:p.id,kind:'follower-observation',status:p.status,
  count:p.status==='ok'?p.count:null,observedAt:p.observedAt,source:p.source||null,
  changes:Object.fromEntries(Object.entries(p.changes).map(([k,v])=>[k,p.status==='ok'&&v?{...v}:null]))};
}
module.exports={openFollowerArchive,followerEvidence};
