'use strict';
// Offline ABI contract proof, not a production updater or installer.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const OLD='a6f363e13f1e0c760b8efe3729158fa95c5ce593bde10ecdd92a4140e2b97290';
const DIGEST=/^[a-f0-9]{64}$/,VERSION=/^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
const POLICY=Object.freeze({firstDelayMs:5000,checkMs:60000,failedVersionCooldownMs:3600000,boardCheckMs:900000});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function fixture(root,token){
 if(process.env.RANKING_OFFLINE_TEST!=='1'||typeof token!=='string'||!/^[a-f0-9]{32}$/.test(token))throw Error('offline fixture only');
 root=fs.realpathSync(root);
 const marker=path.join(root,'offline-abi-fixture.json');
 if(!fs.lstatSync(marker).isFile())throw Error('unsafe fixture marker');
 if(JSON.parse(fs.readFileSync(marker,'utf8')).token!==token)throw Error('fixture token mismatch');
 return root;
}
function canonical(m){
 const r=m?.release;
 return Buffer.from(JSON.stringify(['kanachin-abi-contract-offline-v1',m?.schema,m?.sequence,m?.updaterSha256,m?.abi,m?.from,r?.schema,r?.channel,r?.version,r?.bundle,r?.sha256,m?.firstDelayMs,m?.checkMs,m?.failedVersionCooldownMs,m?.boardCheckMs]));
}
function verify(m,raw,key,trustedSyntheticDigest){
 if(m?.schema!==1||m.sequence!==1||!DIGEST.test(m.updaterSha256||'')||!VERSION.test(m.from||'')||!Buffer.isBuffer(raw)||raw.length>2*1024*1024||typeof m.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(m.signature))throw Error('invalid offline signed scope');
 const expected=m.updaterSha256===OLD?'sync4':(DIGEST.test(trustedSyntheticDigest||'')&&trustedSyntheticDigest!==OLD&&m.updaterSha256===trustedSyntheticDigest?'async5-synthetic':null);
 if(!expected||m.abi!==expected)throw Error('unknown digest or unauthorized ABI');
 const r=m.release;
 if(r?.schema!==1||r.channel!=='stable'||!VERSION.test(r.version||'')||r.bundle!=='v'+r.version+'.json'||!DIGEST.test(r.sha256||'')||sha(raw)!==r.sha256)throw Error('invalid release bytes');
 for(const [k,v] of Object.entries(POLICY))if(m[k]!==v)throw Error('unapproved cadence');
 if(!crypto.verify(null,canonical(m),crypto.createPublicKey(key),Buffer.from(m.signature,'base64')))throw Error('invalid offline signature');
 return expected;
}
// This function deliberately does not load code from a path. The test harness
// supplies the reviewed public updater or a synthetic mock and its bytes.
async function stage({root,token,engine,engineBytes,scope,raw,key,trustedSyntheticDigest,validateSync,validateAsync}){
 root=fixture(root,token);
 const abi=verify(scope,raw,key,trustedSyntheticDigest);
 if(!Buffer.isBuffer(engineBytes)||sha(engineBytes)!==scope.updaterSha256)throw Error('engine bytes mismatch');
 if(engine.readState(root)!==scope.from)throw Error('active version differs from signed from');
 const active=path.join(root,'.updates','active.json');
 if(!fs.lstatSync(active).isFile())throw Error('unsafe active pointer');
 const before=fs.readFileSync(active);
 const release=engine.manifest({...scope.release});
 if(!engine.newer(release.version,scope.from))throw Error('not an upgrade');
 const manifestBytes=Buffer.from(JSON.stringify(release)),fetches=[];
 const mockFetch=async url=>{fetches.push(url);if(url===engine.BASE+'manifest.json')return new Response(manifestBytes);if(url===engine.BASE+release.bundle)return new Response(raw);throw Error('offline fetch path rejected')};
 const checkActive=()=>{if(!fs.readFileSync(active).equals(before)||engine.readState(root)!==scope.from)throw Error('active pointer changed unexpectedly')};
 let next;
 try{
  if(abi==='sync4'){
   if(typeof validateSync!=='function'||validateSync.constructor.name==='AsyncFunction')throw Error('sync validation required');
   next=await engine.prepare(root,scope.from,mockFetch,dir=>{const result=validateSync(dir);if(result&&typeof result.then==='function')throw Error('legacy validation cannot be asynchronous')});
  }else{
   if(typeof validateAsync!=='function')throw Error('async validation required');
   let completed=false;
   next=await engine.prepare(root,scope.from,mockFetch,async dir=>{await validateAsync(dir);completed=true},release);
   if(!completed)throw Error('asynchronous validation was not awaited');
  }
  if(next!==release.version)throw Error('staged version mismatch');
 }finally{checkActive()}
 return {prepared:next,active:scope.from,fetches:fetches.length,abi};
}
// Model the independent check loops without timers, a network or a live child.
// Core cooldown is per failed version; successful board updates do not alter it.
function cadence(start=0){
 if(!Number.isSafeInteger(start)||start<0)throw Error('invalid clock');
 let nextCore=start+POLICY.firstDelayMs,nextBoard=start+POLICY.boardCheckMs,failed=null;
 return {
  due(now){return {core:now>=nextCore,board:now>=nextBoard}},
  checkedCore(now){nextCore=now+POLICY.checkMs},
  checkedBoard(now){nextBoard=now+POLICY.boardCheckMs},
  failedCore(version,now){if(!VERSION.test(version))throw Error('invalid failed version');failed={version,until:now+POLICY.failedVersionCooldownMs}},
  canTryCore(version,now){return !failed||failed.version!==version||now>=failed.until},
  successfulCore(version){if(failed?.version===version)failed=null}
 };
}
module.exports={OLD,POLICY,sha,canonical,stage,cadence};
