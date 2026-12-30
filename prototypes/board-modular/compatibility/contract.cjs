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
 return stageAuthorized({root,engine,from:scope.from,legacyActive:scope.from,release:scope.release,raw,abi,validateSync,validateAsync});
}
async function stageAuthorized({root,engine,from,legacyActive,release:rawRelease,raw,abi,validateSync,validateAsync,authorization=null}){
 if(engine.readState(root)!==legacyActive)throw Error('legacy active differs from signed expectation');
 const active=path.join(root,'.updates','active.json');
 if(!fs.lstatSync(active).isFile())throw Error('unsafe active pointer');
 const before=fs.readFileSync(active);
 const release=engine.manifest({...rawRelease});
 if(!engine.newer(release.version,from))throw Error('not an upgrade');
 const destination=engine.codeDir?engine.codeDir(root,release.version):path.join(root,'.updates','v'+release.version);
 try{fs.lstatSync(destination);throw Error('existing candidate path requires review')}catch(e){if(e.code!=='ENOENT')throw e}
 const manifestBytes=Buffer.from(JSON.stringify(release)),fetches=[];
 const mockFetch=async url=>{fetches.push(url);if(url===engine.BASE+'manifest.json')return new Response(manifestBytes);if(url===engine.BASE+release.bundle)return new Response(raw);throw Error('offline fetch path rejected')};
 const checkActive=()=>{if(!fs.readFileSync(active).equals(before)||engine.readState(root)!==legacyActive)throw Error('active pointer changed unexpectedly')};
 let next;
 try{
  if(abi==='sync4'){
   if(typeof validateSync!=='function'||validateSync.constructor.name==='AsyncFunction')throw Error('sync validation required');
   next=await engine.prepare(root,from,mockFetch,dir=>{const result=validateSync(dir);if(result&&typeof result.then==='function')throw Error('legacy validation cannot be asynchronous')});
  }else{
   if(typeof validateAsync!=='function')throw Error('async validation required');
   let completed=false;
   next=await engine.prepare(root,from,mockFetch,async dir=>{await validateAsync(dir);completed=true},authorization?{...release,authorization}:release);
   if(!completed)throw Error('asynchronous validation was not awaited');
  }
  if(next!==release.version)throw Error('staged version mismatch');
 }finally{checkActive()}
 return {prepared:next,active:from,fetches:fetches.length,abi};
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
// Exact signed integrated fixture profile. This list mirrors the bootstrap
// envelope and the loader independently verifies every signed module byte.
const INTEGRATED_NAMES=['oldBundle','gatedBundle','launcher','coordinator','feeds','guard','coreKey','boardKey','runtimeConfig','runtimeController','status','feedConfig','compatibility'];
const EXTRA_NAMES=['inputReview','inputReviewKey','publicAdapter','publicLegacy'];
function profileNames(m){return m.updaterAbi==='async5-synthetic'?[...INTEGRATED_NAMES,...EXTRA_NAMES]:INTEGRATED_NAMES}
function integratedCanonical(m){return Buffer.from(JSON.stringify(['kanachin-operational-integrated-offline-companion-v2',m.schema,m.sequence,m.oldSupervisor,m.oldUpdater,m.oldLauncher,m.updaterAbi,m.legacyActive,m.firstDelayMs,m.checkMs,m.failedVersionCooldownMs,m.boardCheckMs,...(m.updaterAbi==='async5-synthetic'?[m.reviewFingerprint]:[]),...profileNames(m).map(k=>m[k])]))}
function readRegular(file){const st=fs.lstatSync(file);if(!st.isFile()||st.size<1||st.size>262144)throw Error('unsafe exact input');return fs.readFileSync(file)}
function fingerprint(key){return sha(crypto.createPublicKey(key).export({type:'spki',format:'der'}))}
const INPUT_FIELDS=['schema','purpose','sequence','engineVersion','updaterAbi','expectedActive','targetVersion','supervisorSha256','updaterSha256','launcherSha256','signature'];
function inputCanonical(m){return Buffer.from(JSON.stringify(['kanachin-offline-exact-input-review-v1',...INPUT_FIELDS.slice(0,-1).map(k=>m[k])]))}
function verifiedIntegratedProfile({root,manifest,key,reviewFingerprint,items=null,installed=false}){
 if(process.env.RANKING_OFFLINE_TEST!=='1'||!['sync4','async5-synthetic'].includes(manifest?.updaterAbi)||manifest.legacyActive!=='1.4.2'||manifest.schema!==1||manifest.sequence!==1)throw Error('unsupported integrated fixture ABI');
 for(const [k,v] of Object.entries(POLICY))if(manifest[k]!==v)throw Error('unapproved cadence');
 if(!crypto.verify(null,integratedCanonical(manifest),crypto.createPublicKey(key),Buffer.from(manifest.signature,'base64')))throw Error('integrated ABI scope signature rejected');
 const original=installed?path.join(root,'.integrated-proof','legacy-supervisor.cjs.bak'):path.join(root,'supervisor.cjs');
 for(const [name,file] of [['oldSupervisor',original],['oldUpdater',path.join(root,'updater.cjs')],['oldLauncher',path.join(root,'start.cmd')]])if(sha(readRegular(file))!==manifest[name])throw Error('unrecognized input bytes');
 if(manifest.updaterAbi==='sync4'){
  if(manifest.oldUpdater!==OLD||manifest.oldSupervisor!=='cb3d5710ebe0a52c977b236c3ce455c7e2057805fc17227c6fe990002db3b1eb'||manifest.oldLauncher!=='d5126f9571da3049de599df91e06003f86bd79eef28d1ae534b043bc6f0da14e')throw Error('unrecognized public legacy pin');
 }else{
  const get=(k,n)=>items?items[k]:readRegular(path.join(root,'.integrated-proof','compatibility',n));
  const reviewBytes=get('inputReview','input-review.json'),reviewKey=get('inputReviewKey','input-review-public.pem'),engineBytes=get('publicAdapter','public-async-adapter.cjs'),legacy=get('publicLegacy','public-legacy.cjs');
  for(const [k,b] of Object.entries({inputReview:reviewBytes,inputReviewKey:reviewKey,publicAdapter:engineBytes,publicLegacy:legacy}))if(!Buffer.isBuffer(b)||sha(b)!==manifest[k])throw Error('reviewed module digest mismatch');
  if(!DIGEST.test(reviewFingerprint||'')||manifest.reviewFingerprint!==reviewFingerprint||fingerprint(reviewKey)!==reviewFingerprint||fingerprint(key)===reviewFingerprint||['core-public.pem','board-public.pem'].some((n,i)=>fingerprint(items?items[i===0?'coreKey':'boardKey']:readRegular(path.join(root,'.integrated-proof',n)))===reviewFingerprint)||sha(legacy)!==OLD)throw Error('independent review pin rejected');
  const m=JSON.parse(reviewBytes);if(Object.keys(m).length!==INPUT_FIELDS.length||INPUT_FIELDS.some(k=>!Object.hasOwn(m,k))||m.schema!==1||m.purpose!=='synthetic-async5-input-only'||m.sequence!==1||m.engineVersion!=='1.1.0'||m.updaterAbi!==manifest.updaterAbi||m.expectedActive!==manifest.legacyActive||m.targetVersion!=='1.4.3'||m.supervisorSha256!==manifest.oldSupervisor||m.updaterSha256!==manifest.oldUpdater||m.launcherSha256!==manifest.oldLauncher||typeof m.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(m.signature)||!crypto.verify(null,inputCanonical(m),crypto.createPublicKey(reviewKey),Buffer.from(m.signature,'base64')))throw Error('reviewed exact input rejected');
 }
 return {abi:manifest.updaterAbi,legacyActive:manifest.legacyActive};
}
async function stageIntegrated({root,manifest,key,reviewFingerprint,engine,coreFrom,release,raw,authorization}){
 const scope=verifiedIntegratedProfile({root,manifest,key,reviewFingerprint,installed:true});
 if(sha(raw)!==release.sha256)throw Error('integrated bundle digest mismatch');
 return stageAuthorized({root,engine,from:coreFrom,legacyActive:scope.legacyActive,release,raw,abi:scope.abi,validateSync:engine.testFiles,validateAsync:engine.testFilesAsync,authorization});
}
module.exports={OLD,POLICY,sha,canonical,stage,cadence,integratedCanonical,verifiedIntegratedProfile,stageIntegrated,profileNames,inputCanonical,fingerprint};
