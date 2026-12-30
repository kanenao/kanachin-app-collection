'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict'),net=require('node:net');
const {CoreActivationProof}=require('../activation/core-activation.cjs'),{canonical,stageVerifiedEnvelope}=require('../feeds/signed-feeds.cjs'),{stageBundle}=require('../bootstrap/bootstrap.cjs');
process.env.RANKING_OFFLINE_TEST='1';
const base=path.resolve(process.argv[2]),baseline=fs.readFileSync(process.argv[3]),old=fs.readFileSync(process.argv[4]),source=fs.readFileSync(process.argv[5]);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
assert.equal(sha(baseline),'72fc834d7733f40e6257ff92b3c199ea7dd8f40a485278378b5adf3a6ab7f74c');assert.equal(sha(old),'c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b');assert.equal(sha(source),'79088f9b1772ca024fb361a161a07ed223d8907aad756e89fe852f1281f761d7');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'trial-gate-proof-')),root=path.join(tmp,'install');fs.cpSync(base,root,{recursive:true,force:false,errorOnExist:true});
const token=crypto.randomBytes(16).toString('hex'),confirm='CORE OFFLINE '+token;fs.writeFileSync(path.join(root,'core-activation-fixture.json'),JSON.stringify({schema:1,token}));
const incoming=path.join(root,'incoming');fs.mkdirSync(incoming);
const pair=crypto.generateKeyPairSync('ed25519'),boardPair=crypto.generateKeyPairSync('ed25519'),key=pair.publicKey.export({type:'spki',format:'pem'}),boardKey=boardPair.publicKey.export({type:'spki',format:'pem'}),secret=crypto.randomBytes(32).toString('hex');
let c,url,env;
function core(sequence,to){const j=JSON.parse(baseline);j.version=to;for(const [k,v] of Object.entries(j.files))j.files[k]=v.replaceAll('1.4.3',to);const bytes=Buffer.from(JSON.stringify(j)+'\n'),manifest={service:'core',abi:1,sequence,from:'1.4.3',to,sha256:sha(bytes)};manifest.signature=crypto.sign(null,canonical(manifest),pair.privateKey).toString('base64');return {manifest,bytes}}
function board(sequence){const v=JSON.parse(source).files['live-stats.cjs'],a="const moduleBoard600=(()=>{const module={exports:{}};",i=v.indexOf(a),z=v.indexOf('\nreturn module.exports})();',i);assert.ok(i>=0&&z>i);const bytes=Buffer.from(v.slice(i+a.length,z)+'\n// trial gate test revision '+sequence+'\n'),manifest={service:'board',abi:1,sequence,sha256:sha(bytes)};manifest.signature=crypto.sign(null,canonical(manifest),boardPair.privateKey).toString('base64');return {manifest,bytes}}
function request(action,payload={}){const body=JSON.stringify({action,payload}),time=String(Date.now()),nonce=crypto.randomUUID();return {method:'POST',headers:{connection:'close','content-type':'application/json','x-board-time':time,'x-board-nonce':nonce,'x-board-signature':crypto.createHmac('sha256','kanachin:board-relay:v1:'+secret).update(time+'\n'+nonce+'\n'+body).digest('hex')},body}}
async function raw(req){const r=await fetch(url+'/api/internal/board-v1',{...req,signal:AbortSignal.timeout(10000)});return {status:r.status,data:await r.json()}}
async function call(a,p){const x=await raw(request(a,p));assert.equal(x.status,200,JSON.stringify(x.data));return x.data}
async function health(version){const r=await fetch(url+'/health?summary=1',{headers:{connection:'close'},signal:AbortSignal.timeout(10000)});assert.equal(r.status,200);assert.equal((await r.json()).mode,'hybrid-v'+version)}
async function boardSeq(n,open=true){const end=Date.now()+12000;while(Date.now()<end){try{const r=await call('health');if(r.boardModule?.sequence===n&&r.boardModule.state==='ready'&&r.boardModule.externalBoardOpen===open)return r.boardModule.testChildPid}catch{}await sleep(100)}throw Error('board gate/sequence timeout')}
async function port(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p}
(async()=>{
 try{
  stageBundle(root,'1.4.2',old);const u=require(path.join(root,'updater.cjs'));u.activate(root,'1.4.2');
  env={PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'',TEMP:process.env.TEMP||os.tmpdir(),TMP:process.env.TMP||os.tmpdir(),RANKING_PORT:String(await port()),RANKING_OFFLINE_TEST:'1',RANKING_BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:secret,BOARD_TEST_MODULE_PUBLIC_KEY:boardKey,BOARD_TEST_MODULE_PACKAGE_DIR:incoming};url='http://127.0.0.1:'+env.RANKING_PORT;
  const actor='a'.repeat(64),bucket='b'.repeat(64);
  c=new CoreActivationProof({root,confirm,baseline,key,env:{...env,RANKING_CORE_BOOTSTRAP_TRIAL:'1'},baselineKind:'trial-gate'});await c.start();await boardSeq(1,false);assert.equal((await raw(request('new',{actor,bucket,category:'talk',title:'Blocked bootstrap fixture',body:'Blocked bootstrap fixture'}))).status,503);await c.close();
  c=new CoreActivationProof({root,confirm,baseline,key,env,baselineKind:'trial-gate'});const active=await c.start();assert.equal(active.version,'1.4.3');const first=await boardSeq(1,true);assert.equal((await call('admin',{admin:true,action:'queue'})).pending.length,0);
  console.log('Initial bootstrap trial remains externally closed even after core health, approved startup opens gate');
  const newPost=(title)=>request('new',{actor,bucket,category:'talk',title,body:title});
  assert.equal((await raw(newPost('Keep fixture'))).status,200);let q=await call('admin',{admin:true,action:'queue'});const keep=q.pending.find(x=>x.body==='Keep fixture');await call('admin',{admin:true,action:'approve',id:keep.id});
  const board2=board(2);stageVerifiedEnvelope({dir:incoming,service:'board',manifest:board2.manifest,bytes:board2.bytes,key:boardKey,state:{floor:1}});assert.notEqual(await boardSeq(2,true),first);assert.equal(c.child.pid,active.pid);await health('1.4.3');
  console.log('Committed core allows board-only update without core PID change');
  const blockedPost=newPost('Blocked trial fixture'),blockedDelete=request('admin',{admin:true,action:'hard-delete-thread',id:keep.thread_id,confirm:'DELETE #'+keep.thread_id});
  async function verifyClosed(expected){
   await health(expected);await boardSeq(2,false);
   assert.equal((await raw(blockedPost)).status,503);assert.equal((await raw(blockedDelete)).status,503);assert.equal((await raw(request('thread',{id:keep.thread_id,actor,bucket}))).status,503);
   const invalid=request('health');invalid.headers['x-board-signature']='0'.repeat(64);assert.equal((await raw(invalid)).status,401);
  }
  const bad=core(2,'1.4.4');await c.stage(bad.manifest,bad.bytes);let before=false,trial=false;
  const rolled=await c.applyPending({beforeStopProbe:async()=>{await verifyClosed('1.4.3');before=true},trialProbe:async()=>{await verifyClosed('1.4.4');trial=true;throw Error('fixture rejects healthy trial')}});
  assert.ok(before&&trial);assert.equal(rolled.updated,false);assert.equal(rolled.version,'1.4.3');await boardSeq(2,true);await health('1.4.3');assert.equal(c.state().floor,1);
  const read=await call('thread',{id:keep.thread_id,actor,bucket});assert.equal(read.posts[0].body,'Keep fixture');q=await call('admin',{admin:true,action:'queue'});assert.equal(q.pending.some(x=>x.body==='Blocked trial fixture'),false);
  console.log('Old stop gate and healthy uncommitted trial: signed external writes/read-budget operations rejected; bad HMAC rejected; rollback reopens gate without data mutation');
  const good=core(3,'1.4.5');await c.stage(good.manifest,good.bytes);const commitPost=newPost('Only after commit fixture');const board3=board(3);let verifiedTrial=false;
  const applied=await c.applyPending({trialProbe:async()=>{await verifyClosed('1.4.5');assert.equal((await raw(commitPost)).status,503);
   stageVerifiedEnvelope({dir:incoming,service:'board',manifest:board3.manifest,bytes:board3.bytes,key:boardKey,state:{floor:2}});await sleep(1000);assert.ok(await boardSeq(2,false));verifiedTrial=true;
  }});
  assert.ok(verifiedTrial);assert.equal(applied.updated,true);assert.equal(applied.version,'1.4.5');await health('1.4.5');await boardSeq(3,true);assert.equal(c.child.pid,applied.pid);assert.equal(c.state().floor,3);assert.equal(u.readState(root),'1.4.2');
  // The exact request rejected before commit was NOT consumed or executed.
  assert.equal((await raw(commitPost)).status,200);assert.equal((await raw(commitPost)).status,429);q=await call('admin',{admin:true,action:'queue'});assert.equal(q.pending.filter(x=>x.body==='Only after commit fixture').length,1);assert.equal(q.pending.some(x=>x.body==='Blocked trial fixture'),false);
  assert.equal((await call('thread',{id:keep.thread_id,actor,bucket})).posts[0].body,'Keep fixture');
  console.log('Atomic commit reopens board gate; deferred signed board revision applies only after commit with same core PID; exact blocked request executes once only after commit');
 }finally{try{await c?.close()}finally{await sleep(700);fs.rmSync(tmp,{recursive:true,force:true,maxRetries:8,retryDelay:250})}}
})().catch(e=>{console.error(e);process.exitCode=1});
