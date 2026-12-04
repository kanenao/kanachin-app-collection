'use strict';
// Single-writer local persistence adapter. Caller owns scheduling and data directory.
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {createViewerStore}=require('./kick-viewer-store.cjs');
const MAX_BYTES=128*1024*1024,FLUSH_INTERVAL=60000;
function createPersistentViewerStore(dataDir,{store=createViewerStore()}={}){
 if(typeof dataDir!=='string'||!dataDir.trim())throw Error('data directory required');
 const dir=path.resolve(dataDir),file=path.join(dir,'kick-viewer-observations-v1.json');
 let dirty=false,lastFlush=null;
 function load(now=Date.now()){
  if(dirty)return {status:'pending-write'};
  try{
   const info=fs.statSync(file);
   if(!info.isFile()||info.size>MAX_BYTES)return {status:'invalid'};
   const raw=fs.readFileSync(file);
   if(raw.length>MAX_BYTES)return {status:'invalid'};
   if(!store.restore(JSON.parse(raw.toString('utf8')),now))return {status:'invalid'};
   return {status:'loaded'};
  }catch(e){return {status:e.code==='ENOENT'?'missing':'invalid'};}
 }
 function ingest(snapshot,now=Date.now()){
  const added=store.ingest(snapshot,now);
  if(added>0)dirty=true;
  return added;
 }
 function flush(now=Date.now(),{force=false}={}){
  if(!Number.isFinite(now))return {status:'invalid-time'};
  if(!dirty)return {status:'clean'};
  if(!force&&lastFlush!==null&&(now<lastFlush||now-lastFlush<FLUSH_INTERVAL))return {status:'deferred'};
  let temp=null,fd=null;
  try{
   const raw=Buffer.from(JSON.stringify(store.dump()),'utf8');
   if(raw.length>MAX_BYTES)return {status:'too-large'};
   fs.mkdirSync(dir,{recursive:true});
   temp=path.join(dir,'.kick-viewers-'+randomUUID()+'.tmp');
   fd=fs.openSync(temp,'wx',0o600);
   fs.writeFileSync(fd,raw);fs.fsyncSync(fd);fs.closeSync(fd);fd=null;
   fs.renameSync(temp,file);temp=null;
   dirty=false;lastFlush=now;
   return {status:'saved',bytes:raw.length};
  }catch(e){return {status:'write-failed',code:typeof e?.code==='string'?e.code:'unknown'};}
  finally{if(fd!==null)try{fs.closeSync(fd);}catch{}if(temp)try{fs.unlinkSync(temp);}catch{}}
 }
 return {load,ingest,flush,summary:(row,now)=>store.summary(row,now)};
}
module.exports={createPersistentViewerStore};
