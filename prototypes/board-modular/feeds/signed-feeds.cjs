'use strict';
// OFFLINE fixture only. No default fetcher, no production deployment/update.
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const BASE='https://raw.githubusercontent.com/kanenao/kanachin-app-collection/main/live-ranking-updates/signed-services-v1/';
const INTERVAL=15*60*1000,RETRY=60*1000,MAX_BOARD=262144,MAX_CORE=2097152;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const validHash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const version=x=>typeof x==='string'&&/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(x);
function newer(a,b){if(!version(a)||!version(b))return false;const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false;}
const canonical=m=>Buffer.from(JSON.stringify(m.service==='board'?['kanachin-board-module-v1',m.service,m.abi,m.sequence,m.sha256]:['kanachin-core-release-v1',m.service,m.abi,m.sequence,m.from,m.to,m.sha256]));
function inspect(m,service,key,state){
 if(!m||typeof m!=='object'||Array.isArray(m)||m.service!==service||m.abi!==1||!Number.isSafeInteger(m.sequence)||m.sequence<2||!validHash(m.sha256)||typeof m.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(m.signature))throw Error('invalid signed manifest');
 const expected=service==='board'?['service','abi','sequence','sha256','signature']:['service','abi','sequence','from','to','sha256','signature'];
 if(Object.keys(m).length!==expected.length||expected.some(k=>!Object.hasOwn(m,k)))throw Error('unexpected manifest field');
 if(!crypto.verify(null,canonical(m),key,Buffer.from(m.signature,'base64')))throw Error('signature rejected');
 if(!state||!Number.isSafeInteger(state.floor)||state.floor<1)throw Error('sequence state unavailable');
 if(m.sequence<=state.floor)return null;
 if(service==='core'&&(!version(state.version)||m.from!==state.version||!newer(m.to,m.from)))throw Error('core version mismatch');
 return {manifest:m,package:service==='board'?'board-v'+m.sequence+'.cjs':'core-v'+m.to+'.json',limit:service==='board'?MAX_BOARD:MAX_CORE};
}
function durableDecision(service,m,state,candidate){
 if(!candidate){
  const matches=service==='board'?m.sequence===(state.activeSequence??state.floor):m.to===state.version;
  return {state:matches?'current':'not-new',sequence:m.sequence};
 }
 // Core owner journal separately records activation floor and highest attempted
 // sequence. A rejected candidate is not installed, not a download to retry.
 if(state.seen!==undefined){
  if(!Number.isSafeInteger(state.seen)||state.seen<state.floor)throw Error('invalid durable seen');
  if(state.pending!==null&&state.pending!==undefined&&(!Number.isSafeInteger(state.pending)||state.pending<=state.floor||state.pending>state.seen||!validHash(state.pendingSha)||(service==='core'&&!version(state.pendingVersion))))throw Error('invalid durable pending');
  if(m.sequence<=state.seen){
   if(state.pending===m.sequence){
    if(state.pendingSha!==m.sha256||(service==='core'&&state.pendingVersion!==m.to))throw Error('durable pending mismatch');
    return {state:'pending',sequence:m.sequence};
   }
   return {state:'rejected',sequence:m.sequence};
  }
 }
 return null;
}
async function download(fetcher,name,max){
 if(!/^(?:board-manifest\.json|core-manifest\.json|board-v[1-9][0-9]{0,15}\.cjs|core-v\d{1,4}\.\d{1,4}\.\d{1,4}\.json)$/.test(name))throw Error('invalid path');
 const url=BASE+name,r=await fetcher(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),headers:{accept:'application/json,text/plain'}});
 if(!r.ok||!r.body||r.redirected===true||(r.url&&r.url!==url)){await r.body?.cancel();throw Error('feed unavailable')}
 if(Number(r.headers.get('content-length')||0)>max){await r.body.cancel();throw Error('feed oversized')}
 const reader=r.body.getReader(),chunks=[];let n=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>max){await reader.cancel();throw Error('feed oversized')}chunks.push(Buffer.from(value))}}
 finally{reader.releaseLock()}
 return Buffer.concat(chunks,n);
}
function atomicEnvelope(dir,file,payload){
 if(!['board-release.json','core-pending.json'].includes(file))throw Error('invalid stage path');
 fs.mkdirSync(dir,{recursive:true,mode:0o700});if(!fs.lstatSync(dir).isDirectory())throw Error('unsafe stage');
 const dest=path.join(dir,file);try{if(!fs.lstatSync(dest).isFile())throw Error('unsafe package')}catch(e){if(e.code!=='ENOENT')throw e}
 const tmp=path.join(dir,'.stage-'+crypto.randomBytes(12).toString('hex'));let fd;
 try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,JSON.stringify(payload));fs.fsyncSync(fd);fs.closeSync(fd);fd=null;fs.renameSync(tmp,dest);if(process.platform!=='win32'){const d=fs.openSync(dir,'r');try{fs.fsyncSync(d)}finally{fs.closeSync(d)}}}
 finally{if(fd!==null&&fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(tmp)}catch{}}
}
function stageVerifiedEnvelope({dir,service,manifest,bytes,key,state}){
 const file=service==='board'?'board-release.json':'core-pending.json',max=service==='board'?MAX_BOARD:MAX_CORE;
 if(!['board','core'].includes(service)||!Buffer.isBuffer(bytes)||bytes.length>max||hash(bytes)!==manifest.sha256||!inspect(manifest,service,crypto.createPublicKey(key),state))throw Error('invalid stage');
 const dest=path.join(dir,file);
 try{
  const stat=fs.lstatSync(dest);if(!stat.isFile()||stat.size>max*2+16384)throw Error('unsafe pending');
  const old=JSON.parse(fs.readFileSync(dest,'utf8')),oldRaw=Buffer.from(old.code,'base64');
  if(oldRaw.toString('base64')!==old.code||oldRaw.length>max||hash(oldRaw)!==old.manifest?.sha256)throw Error('invalid pending');
  // Signature is checked before stale-floor decision; do not replace uncertain bytes.
  inspect(old.manifest,service,crypto.createPublicKey(key),state);
  if(old.manifest.sequence>manifest.sequence||old.manifest.sequence===manifest.sequence&&old.manifest.sha256!==manifest.sha256)throw Error('pending regression');
  if(old.manifest.sequence===manifest.sequence)return;
 }catch(e){if(e.code!=='ENOENT')throw e}
 atomicEnvelope(dir,file,{manifest,code:bytes.toString('base64')});
}
class SignedFeedsProof{
 constructor({fetcher,boardKey,coreKey,readBoardState,readCoreState,stageBoard,stageCore,now=Date.now,compatPolicy=null}){
  if(process.env.RANKING_OFFLINE_TEST!=='1'||typeof fetcher!=='function')throw Error('offline injected fetcher required');
  this.fetcher=fetcher;this.keys={board:crypto.createPublicKey(boardKey),core:crypto.createPublicKey(coreKey)};
  this.read={board:readBoardState,core:readCoreState};this.stage={board:stageBoard,core:stageCore};this.now=now;
  for(const p of ['board','core'])if(typeof this.read[p]!=='function'||typeof this.stage[p]!=='function')throw Error('explicit service state and staging required');
  this.compatPolicy=compatPolicy===null?null:Object.freeze({...compatPolicy});
  if(this.compatPolicy&&(this.compatPolicy.coreCheckMs!==60000||this.compatPolicy.coreFirstDelayMs!==5000||this.compatPolicy.coreCooldownMs!==3600000))throw Error('invalid integrated cadence');
  this.failedCore=null;this.interval={board:INTERVAL,core:this.compatPolicy?.coreCheckMs||INTERVAL};
  this.next={board:0,core:this.compatPolicy?this.now()+this.compatPolicy.coreFirstDelayMs:0};this.pending={board:null,core:null};this.busy={board:false,core:false};this.latest={board:{state:'waiting'},core:{state:'waiting'}};
 }
 async check(service){
  if(!['board','core'].includes(service))throw Error('invalid service');
  const at=this.now();if(this.busy[service]||at<this.next[service])return this.latest[service];
  this.busy[service]=true;
  try{
   const current=await this.read[service]();
   const raw=await download(this.fetcher,service+'-manifest.json',16384),m=JSON.parse(raw.toString('utf8')),candidate=inspect(m,service,this.keys[service],current);
   const known=durableDecision(service,m,current,candidate);
   if(known){this.latest[service]={...known,checkedAt:at};this.next[service]=at+this.interval[service];return this.latest[service]}
   const previous=this.pending[service];
   if(previous&&m.sequence<previous.sequence)throw Error('pending sequence regression');
   if(previous&&m.sequence===previous.sequence&&m.sha256!==previous.sha256)throw Error('pending sequence digest changed');
   if(previous&&m.sequence===previous.sequence){this.latest[service]={state:'pending',sequence:m.sequence,checkedAt:at};this.next[service]=at+this.interval[service];return this.latest[service]}
   if(service==='core'&&this.compatPolicy&&this.failedCore?.version===m.to&&at<this.failedCore.until){this.latest.core={state:'unavailable',checkedAt:at};this.next.core=at+this.interval.core;return this.latest.core}
   const bytes=await download(this.fetcher,candidate.package,candidate.limit);
   if(!bytes.length||hash(bytes)!==m.sha256)throw Error('package digest mismatch');
   // Recheck actual persisted activation floor after download; no lower version staging.
   const after=await this.read[service]();
   const afterCandidate=inspect(m,service,this.keys[service],after),afterKnown=durableDecision(service,m,after,afterCandidate);
   if(afterKnown){this.latest[service]={...afterKnown,checkedAt:at};this.next[service]=at+this.interval[service];return this.latest[service]}
   try{await this.stage[service](m,bytes)}catch(e){if(service==='core'&&this.compatPolicy)this.failedCore={version:m.to,until:this.now()+this.compatPolicy.coreCooldownMs};throw e}
   if(service==='core'&&this.failedCore?.version===m.to)this.failedCore=null;
   this.pending[service]={sequence:m.sequence,sha256:m.sha256};
   this.latest[service]={state:'pending',sequence:m.sequence,checkedAt:at};this.next[service]=at+this.interval[service];return this.latest[service];
  }catch{
   // Public diagnostics expose availability only; no URLs, keys, source or error payload.
   this.latest[service]={state:'unavailable',checkedAt:at};this.next[service]=at+RETRY;return this.latest[service];
  }finally{this.busy[service]=false}
 }
 // Independent clocks/failure paths; neither stops or restarts another service.
 async tick(){const result=await Promise.all([this.check('board'),this.check('core')]);return {board:result[0],core:result[1]}}
 start(){if(this.timer)return;void this.tick();this.timer=setInterval(()=>void this.tick(),30000);this.timer.unref()}
 stop(){clearInterval(this.timer);this.timer=null}
}
module.exports={BASE,INTERVAL,RETRY,canonical,inspect,atomicEnvelope,stageVerifiedEnvelope,SignedFeedsProof};
