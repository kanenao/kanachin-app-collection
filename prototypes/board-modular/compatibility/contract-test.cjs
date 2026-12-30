'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {OLD,POLICY,sha,canonical,stage,cadence}=require('./contract.cjs');
const source=path.resolve(process.argv[2]||'');
const actualBytes=fs.readFileSync(path.join(source,'updater.cjs'));
assert.equal(sha(actualBytes),OLD,'only exact public legacy fixture may be loaded');
const updater=require(path.join(source,'updater.cjs'));
const fixtureDir=fs.mkdtempSync(path.join(os.tmpdir(),'ranking-abi-proof-'));
const token=crypto.randomBytes(16).toString('hex'),keys=crypto.generateKeyPairSync('ed25519');
const publicKey=keys.publicKey.export({format:'pem',type:'spki'}),previousOffline=process.env.RANKING_OFFLINE_TEST;
process.env.RANKING_OFFLINE_TEST='1';
const syntheticBytes=Buffer.from('independent synthetic asynchronous five-argument ABI test identity, not installed code');
const synthDigest=sha(syntheticBytes);
function makeRoot(){
 const root=fs.mkdtempSync(path.join(fixtureDir,'case-'));
 fs.writeFileSync(path.join(root,'offline-abi-fixture.json'),JSON.stringify({token}));
 fs.mkdirSync(path.join(root,'.updates','v1.4.2'),{recursive:true});
 fs.writeFileSync(path.join(root,'.updates','v1.4.2','server.cjs'),'// fixture only; not executed');
 updater.activate(root,'1.4.2');
 return root;
}
function signed({abi='sync4',digest=OLD,from='1.4.2',version='1.4.3',policy=POLICY}={}){
 const raw=Buffer.from(JSON.stringify({schema:1,version,files:Object.fromEntries(updater.FILES.map(n=>[n,'// inert fixture content\n']))}));
 const scope={schema:1,sequence:1,updaterSha256:digest,abi,from,release:{schema:1,channel:'stable',version,bundle:'v'+version+'.json',sha256:sha(raw)},...policy};
 scope.signature=crypto.sign(null,canonical(scope),keys.privateKey).toString('base64');
 return {raw,scope};
}
let validations=0;
const validateSync=dir=>{assert.equal(fs.readdirSync(dir).length,updater.FILES.length);validations++};
const validateAsync=async dir=>{await new Promise(r=>setTimeout(r,10));validateSync(dir)};
// Independent test double; no copied installed updater implementation.
const synthetic={BASE:updater.BASE,manifest:updater.manifest,newer:updater.newer,readState:updater.readState,async prepare(root,from,fetcher,validate,release){
 assert.equal(arguments.length,5);
 assert(updater.newer(release.version,from));
 const response=await fetcher(updater.BASE+release.bundle);
 const files=updater.unpack(Buffer.from(await response.arrayBuffer()),release);
 const temporary=fs.mkdtempSync(path.join(root,'.updates','synthetic-'));
 try{
  for(const [n,b] of Object.entries(files))fs.writeFileSync(path.join(temporary,n),b);
  await validate(temporary);
  fs.renameSync(temporary,updater.codeDir(root,release.version));
  return release.version;
 }finally{fs.rmSync(temporary,{recursive:true,force:true})}
}};
const args=(root,pkg,asyncMode=false)=>({root,token,engine:asyncMode?synthetic:updater,engineBytes:asyncMode?syntheticBytes:actualBytes,...pkg,key:publicKey,trustedSyntheticDigest:synthDigest,validateSync,validateAsync});
const modern=()=>signed({abi:'async5-synthetic',digest:synthDigest});
const active=root=>fs.readFileSync(path.join(root,'.updates','active.json'));
async function main(){
 const old=makeRoot(),next=makeRoot(),initial=active(next);
 assert.deepEqual(await stage(args(old,signed())),{prepared:'1.4.3',active:'1.4.2',fetches:2,abi:'sync4'});
 assert.deepEqual(await stage(args(next,modern(),true)),{prepared:'1.4.3',active:'1.4.2',fetches:1,abi:'async5-synthetic'});
 assert.equal(validations,2);assert.equal(updater.readState(old),'1.4.2');assert.deepEqual(active(next),initial);
 const fail=makeRoot(),before=active(fail);
 await assert.rejects(stage({...args(fail,modern(),true),validateAsync:async()=>{throw Error('failed async validation')}}),/failed async validation/);
 assert.deepEqual(active(fail),before);assert(!fs.existsSync(updater.codeDir(fail,'1.4.3')));
 await assert.rejects(stage({...args(fail,signed()),validateSync:async()=>{}}),/sync validation required/);
 await assert.rejects(stage({...args(fail,signed()),validateSync:()=>Promise.resolve()}),/cannot be asynchronous/);
 await assert.rejects(stage(args(fail,signed({digest:'0'.repeat(64)}))),/unknown digest/);
 await assert.rejects(stage(args(fail,signed({abi:'async5-synthetic'}))),/unauthorized ABI/);
 await assert.rejects(stage({...args(fail,modern(),true),engineBytes:Buffer.from('wrong engine')}),/engine bytes mismatch/);
 await assert.rejects(stage(args(fail,signed({policy:{...POLICY,checkMs:1}}))),/unapproved cadence/);
 const wrongSignature=modern();wrongSignature.scope.signature=Buffer.alloc(64).toString('base64');
 await assert.rejects(stage(args(fail,wrongSignature,true)),/invalid offline signature/);
 await assert.rejects(stage({...args(fail,modern(),true),raw:Buffer.from('wrong bundle')}),/release bytes/);
 await assert.rejects(stage(args(fail,signed({from:'1.4.1'}))),/active version differs/);
 await assert.rejects(stage(args(fail,signed({version:'1.4.1'}))),/not an upgrade/);
 assert.deepEqual(active(fail),before);
 const attempted=makeRoot();
 await assert.rejects(stage({...args(attempted,modern(),true),engine:{...synthetic,prepare:async()=> '1.4.3'}}),/not awaited/);
 assert.equal(updater.readState(attempted),'1.4.2');
 const c=cadence(1000);assert.deepEqual(c.due(5999),{core:false,board:false});assert.deepEqual(c.due(6000),{core:true,board:false});
 c.checkedCore(6000);assert.equal(c.due(65999).core,false);assert.equal(c.due(66000).core,true);
 c.failedCore('1.4.3',66000);assert(!c.canTryCore('1.4.3',3665999));assert(c.canTryCore('1.4.4',66001));assert(c.canTryCore('1.4.3',3666000));
 assert(c.due(901000).board);c.checkedBoard(901000);assert(!c.due(902000).board);assert(!c.canTryCore('1.4.3',902000));
 c.successfulCore('1.4.3');assert(c.canTryCore('1.4.3',902000));
 delete process.env.RANKING_OFFLINE_TEST;
 await assert.rejects(stage(args(fail,signed())),/offline fixture only/);
 console.log('PASS exact public legacy sync4 vs synthetic async5, signed scope/active preservation, async rejection, no downgrade, independent cadence and failure cooldown');
}
main().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{if(previousOffline!==undefined)process.env.RANKING_OFFLINE_TEST=previousOffline;else delete process.env.RANKING_OFFLINE_TEST;fs.rmSync(fixtureDir,{recursive:true,force:true})});
