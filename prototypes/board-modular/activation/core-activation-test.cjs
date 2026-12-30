'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict'),net=require('node:net');
const {CoreActivationProof}=require('./core-activation.cjs'),{BASE,canonical,stageVerifiedEnvelope,SignedFeedsProof}=require('../feeds/signed-feeds.cjs'),{stageBundle}=require('../bootstrap/bootstrap.cjs');
process.env.RANKING_OFFLINE_TEST='1';
const base=path.resolve(process.argv[2]),baseline=fs.readFileSync(process.argv[3]),old=fs.readFileSync(process.argv[4]),source=fs.readFileSync(process.argv[5]);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
assert.equal(sha(baseline),'e5db382e6e88c5ecd6e0d4ee0ff7c9c228c3c54cead3dadc8c3c3eba596e290e');assert.equal(sha(old),'c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b');assert.equal(sha(source),'79088f9b1772ca024fb361a161a07ed223d8907aad756e89fe852f1281f761d7');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'core-activation-proof-')),root=path.join(tmp,'install');fs.cpSync(base,root,{recursive:true,force:false,errorOnExist:true});
const token=crypto.randomBytes(16).toString('hex'),confirm='CORE OFFLINE '+token;fs.writeFileSync(path.join(root,'core-activation-fixture.json'),JSON.stringify({schema:1,token}));
const incoming=path.join(root,'incoming');fs.mkdirSync(incoming);
const pair=crypto.generateKeyPairSync('ed25519'),boardPair=crypto.generateKeyPairSync('ed25519'),key=pair.publicKey.export({type:'spki',format:'pem'}),boardKey=boardPair.publicKey.export({type:'spki',format:'pem'}),secret=crypto.randomBytes(32).toString('hex');
let coordinator,url,env,stopProbe=false,probe;
function signedCore(sequence,to){const j=JSON.parse(baseline);j.version=to;for(const [k,v] of Object.entries(j.files))j.files[k]=v.replaceAll('1.4.3',to);const bytes=Buffer.from(JSON.stringify(j)+'\n');assert.ok(bytes.length<=2097152);const manifest={service:'core',abi:1,sequence,from:'1.4.3',to,sha256:sha(bytes)};manifest.signature=crypto.sign(null,canonical(manifest),pair.privateKey).toString('base64');return {manifest,bytes}}
function signedBoard(){const v=JSON.parse(source).files['live-stats.cjs'],a="const moduleBoard600=(()=>{const module={exports:{}};",i=v.indexOf(a),z=v.indexOf('\nreturn module.exports})();',i);assert.ok(i>=0&&z>i);const bytes=Buffer.from(v.slice(i+a.length,z)+'\n// isolated test revision two\n');const manifest={service:'board',abi:1,sequence:2,sha256:sha(bytes)};manifest.signature=crypto.sign(null,canonical(manifest),boardPair.privateKey).toString('base64');return {manifest,bytes}}
function request(action,payload={}){const body=JSON.stringify({action,payload}),time=String(Date.now()),nonce=crypto.randomUUID();return {method:'POST',headers:{'connection':'close','content-type':'application/json','x-board-time':time,'x-board-nonce':nonce,'x-board-signature':crypto.createHmac('sha256','kanachin:board-relay:v1:'+secret).update(time+'\n'+nonce+'\n'+body).digest('hex')},body,signal:AbortSignal.timeout(10000)}}
async function raw(req){const r=await fetch(url+'/api/internal/board-v1',{...req,signal:AbortSignal.timeout(10000)});return {status:r.status,data:await r.json()}}
async function call(a,p){const x=await raw(request(a,p));assert.equal(x.status,200,JSON.stringify(x.data));return x.data}
async function health(version){const r=await fetch(url+'/health?summary=1',{headers:{connection:'close'},signal:AbortSignal.timeout(10000)});assert.equal(r.status,200);assert.equal((await r.json()).mode,'hybrid-v'+version)}
async function boardSeq(n){const end=Date.now()+12000;while(Date.now()<end){try{const r=await call('health');if(r.boardModule?.sequence===n&&r.boardModule.state==='ready')return r.boardModule.testChildPid}catch{}await sleep(100)}throw Error('board sequence timeout')}
async function freePort(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p}
function make(){return new CoreActivationProof({root,confirm,baseline,key,env})}
(async()=>{
 try{
  stageBundle(root,'1.4.2',old);const u=require(path.join(root,'updater.cjs'));u.activate(root,'1.4.2');
  env={PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'',TEMP:process.env.TEMP||os.tmpdir(),TMP:process.env.TMP||os.tmpdir(),RANKING_PORT:String(await freePort()),RANKING_OFFLINE_TEST:'1',RANKING_AUTO_UPDATE:'1',RANKING_BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:secret,BOARD_TEST_MODULE_PUBLIC_KEY:boardKey,BOARD_TEST_MODULE_PACKAGE_DIR:incoming};url='http://127.0.0.1:'+env.RANKING_PORT;
  coordinator=make();const first=await coordinator.start();assert.equal(first.version,'1.4.3');const board1=await boardSeq(1),pid1=first.pid;
  const actor='a'.repeat(64),bucket='b'.repeat(64);
  await call('new',{actor,bucket,category:'talk',title:'Core fixture',body:'Preserved across updates'});await call('new',{actor,bucket,category:'talk',title:'Delete fixture',body:'Synthetic only'});
  const queue=await call('admin',{admin:true,action:'queue'}),post=queue.pending.find(x=>x.body==='Preserved across updates'),deleted=queue.pending.find(x=>x.body==='Synthetic only');
  await call('admin',{admin:true,action:'approve',id:post.id});await call('admin',{admin:true,action:'approve',id:deleted.id});await call('admin',{admin:true,action:'hard-delete-thread',id:deleted.thread_id,confirm:'DELETE #'+deleted.thread_id});
  let replay=request('health');assert.equal((await raw(replay)).status,200);assert.equal((await raw(replay)).status,429);
  let samples=0,failures=0;probe=(async()=>{while(!stopProbe){try{await health('1.4.3');assert.equal(coordinator.child.pid,pid1);samples++}catch{failures++}await sleep(25)}})();
  const board=signedBoard();stageVerifiedEnvelope({dir:incoming,service:'board',manifest:board.manifest,bytes:board.bytes,key:boardKey,state:{floor:1}});assert.notEqual(await boardSeq(2),board1);
  await sleep(350);stopProbe=true;await probe;assert.equal(failures,0);assert.ok(samples>5);assert.equal(coordinator.child.pid,pid1);
  console.log('Board-only signed update: actual core same PID health samples',samples,'failures',failures);
  const checkBoard=async()=>{await boardSeq(2);console.log('board seq2 ready');assert.equal((await call('thread',{id:post.thread_id,actor,bucket})) .posts[0].body,'Preserved across updates');console.log('saved post verified');assert.equal((await raw(request('thread',{id:deleted.thread_id,actor,bucket}))).status,404);console.log('deleted post absent');const reject=await raw(replay);assert.ok([401,429].includes(reject.status));replay=request('health');assert.equal((await raw(replay)).status,200)};
  const fail=signedCore(2,'1.4.4'),forged={...fail.manifest,signature:'A'.repeat(86)+'=='};await assert.rejects(coordinator.stage(forged,fail.bytes));assert.equal(coordinator.child.pid,pid1);
  console.log('begin signed 1.4.4 stage');const stage1=await coordinator.stage(fail.manifest,fail.bytes);console.log('stage1 done');assert.equal(stage1.pid,pid1);await health('1.4.3');assert.equal(coordinator.state().floor,1);
  console.log('begin failed core trial');const rolled=await coordinator.applyPending({failHealth:true});console.log('failed core rollback returned',rolled.version,rolled.boardEnabled);assert.equal(rolled.updated,false);assert.equal(rolled.version,'1.4.3');assert.notEqual(rolled.pid,pid1);assert.equal(coordinator.state().floor,1);assert.equal(coordinator.state().seen,2);console.log('verify rollback board');await checkBoard();assert.equal(u.readState(root),'1.4.2');
  await assert.rejects(coordinator.stage(fail.manifest,fail.bytes));
  console.log('Signed core failure -> actual active rollback; local fixture transition ms',rolled.localTransitionMs);
  console.log('begin interrupted stage');const interrupted=signedCore(3,'1.4.5');await coordinator.stage(interrupted.manifest,interrupted.bytes);await assert.rejects(coordinator.applyPending({interruptAfterStop:true}));assert.equal(coordinator.state().phase,'stopped');assert.equal(coordinator.state().run,'idle');await coordinator.close();
  coordinator=make();const resumed=await coordinator.start();assert.equal(resumed.version,'1.4.3');assert.equal(coordinator.state().seen,3);assert.equal(coordinator.state().floor,1);await checkBoard();
  console.log('Confirmed-stop interruption -> journal resumes verified previous active, no sequence replay');
  console.log('begin success stage');const good=signedCore(4,'1.4.6');let stage2;
  const feed=new SignedFeedsProof({boardKey,coreKey:key,now:()=>Date.now(),readBoardState:()=>({floor:2}),readCoreState:()=>({floor:coordinator.state().floor,version:coordinator.active().version}),
   fetcher:async(url,opts)=>{assert.ok(url.startsWith(BASE));assert.equal(opts.redirect,'error');const name=url.slice(BASE.length);if(name==='board-manifest.json')return new Response(JSON.stringify(board.manifest));if(name==='core-manifest.json')return new Response(JSON.stringify(good.manifest));if(name==='core-v1.4.6.json')return new Response(good.bytes);throw Error('unapproved fixture URL')},
   stageBoard:()=>{throw Error('already active board must not stage')},
   stageCore:async(m,bytes)=>{stage2=await coordinator.stage(m,bytes);assert.equal(stage2.pid,resumed.pid);await health('1.4.3')}
  });
  coordinator.autoCoreRequested=false;assert.deepEqual(await coordinator.cycle(feed),{state:'disabled'});coordinator.autoCoreRequested=true;
  const cycle=await coordinator.cycle(feed),applied=cycle.activation;assert.equal(cycle.feeds.board.state,'current');assert.equal(cycle.feeds.core.state,'pending');assert.ok(stage2);assert.equal(applied.updated,true);assert.equal(applied.version,'1.4.6');assert.notEqual(applied.pid,resumed.pid);const active=coordinator.state();assert.equal(active.active,4);assert.equal(active.previous,1);assert.equal(active.floor,4);assert.equal(active.run,'running');await health('1.4.6');await checkBoard();assert.equal(u.readState(root),'1.4.2');await assert.rejects(coordinator.stage(interrupted.manifest,interrupted.bytes));
  console.log('Signed core-only activation committed active/previous/floor; local fixture transition ms',applied.localTransitionMs);
  await coordinator.close();coordinator=make();assert.equal((await coordinator.start()).version,'1.4.6');await checkBoard();await coordinator.close();
  coordinator=make();const startupRollback=await coordinator.start({failHealth:true});assert.equal(startupRollback.version,'1.4.3');assert.equal(coordinator.state().active,1);assert.equal(coordinator.state().floor,4);assert.equal(coordinator.state().seen,4);await checkBoard();await assert.rejects(coordinator.stage(good.manifest,good.bytes));
  console.log('Durable accepted core restart + failed startup rollback preserves floor and board; original legacy active pointer unchanged');
  await coordinator.close();coordinator=null;const {DatabaseSync}=require('node:sqlite'),d=new DatabaseSync(path.join(root,'.core-activation-proof','journal.sqlite'));d.prepare("UPDATE state SET run='quarantined',pid=NULL WHERE id=1").run();d.close();coordinator=make();await assert.rejects(coordinator.start());assert.equal(coordinator.child,null);await assert.rejects(coordinator.close());
  console.log('Uncertain durable run state refused without launching a second actual core.');
 }finally{stopProbe=true;await probe?.catch(()=>{});try{await coordinator?.close()}finally{await sleep(700);fs.rmSync(tmp,{recursive:true,force:true,maxRetries:8,retryDelay:250})}}
})().catch(e=>{console.error(e);process.exitCode=1});
