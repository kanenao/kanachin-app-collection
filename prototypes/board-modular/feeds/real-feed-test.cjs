'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),http=require('node:http'),{spawn}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
const {signing}=require('../staged/manager.cjs');
const {BASE,INTERVAL,RETRY,canonical,stageVerifiedEnvelope,SignedFeedsProof}=require('./signed-feeds.cjs');
process.env.RANKING_OFFLINE_TEST='1';
const coreBytes=fs.readFileSync(process.argv[4]);
const base=path.resolve(process.argv[2]),input=fs.readFileSync(process.argv[3]);
assert.equal(crypto.createHash('sha256').update(input).digest('hex'),'79088f9b1772ca024fb361a161a07ed223d8907aad756e89fe852f1281f761d7');
const source=JSON.parse(input).files['live-stats.cjs'],anchor="const moduleBoard600=(()=>{const module={exports:{}};",i=source.indexOf(anchor),z=source.indexOf('\nreturn module.exports})();',i);
assert.ok(i>=0&&z>i);const code=Buffer.from(source.slice(i+anchor.length,z)+'\n');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'board-stage-')),incoming=path.join(dir,'incoming'),data=path.join(dir,'data');fs.mkdirSync(incoming);fs.mkdirSync(data);
const secret=crypto.randomBytes(32).toString('hex'),keys=crypto.generateKeyPairSync('ed25519'),key=keys.publicKey.export({type:'spki',format:'pem'}),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let p,url,port,stopProbe=false,samples=0,failures=0;
function packageFor(bytes,sequence){const manifest={service:'board',abi:1,sequence,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};manifest.signature=crypto.sign(null,signing(manifest),keys.privateKey).toString('base64');return {manifest,code:bytes.toString('base64')}}
function publish(obj){const file=path.join(incoming,'board-release.json'),tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(obj));fs.renameSync(tmp,file)}
function sign(action,payload={}){const body=JSON.stringify({action,payload}),time=String(Date.now()),nonce=crypto.randomUUID();return {method:'POST',headers:{'content-type':'application/json','x-board-time':time,'x-board-nonce':nonce,'x-board-signature':crypto.createHmac('sha256','kanachin:board-relay:v1:'+secret).update(time+'\n'+nonce+'\n'+body).digest('hex')},body}}
async function raw(req){const r=await fetch(url+'/api/internal/board-v1',{...req,signal:AbortSignal.timeout(5000)});return {status:r.status,value:await r.json()}}
async function call(a,payload){const result=await raw(sign(a,payload));assert.equal(result.status,200,JSON.stringify(result.value));return result.value}
async function wait(fn,ms=12000){const e=Date.now()+ms;while(Date.now()<e){try{const x=await fn();if(x)return x}catch{}await sleep(100)}throw Error('condition timeout')}
async function start(){
 const socket=http.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));port=socket.address().port;await new Promise(r=>socket.close(r));url='http://127.0.0.1:'+port;
 const env={PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'',TEMP:process.env.TEMP||os.tmpdir(),TMP:process.env.TMP||os.tmpdir(),RANKING_PORT:String(port),RANKING_DATA_DIR:data,RANKING_OFFLINE_TEST:'1',RANKING_AUTO_UPDATE:'0',RANKING_BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:secret,RANKING_BOARD_MODULAR_STAGE_TEST:'1',BOARD_TEST_MODULE_PUBLIC_KEY:key,BOARD_TEST_MODULE_PACKAGE_DIR:incoming};
 p=spawn(process.execPath,[path.join(base,'.updates','v1.4.3','server.cjs')],{cwd:base,env,stdio:['ignore','ignore','pipe','ipc']});let output='';p.stderr.on('data',b=>{output=(output+b.toString()).slice(-1500)});
 try{await wait(async()=>{const r=await fetch(url+'/health?summary=1');const d=await r.json();return r.ok&&d.mode==='hybrid-v1.4.3'},15000)}catch(e){console.error(output);throw e}
 return p.pid;
}
async function stop(){if(!p)return;const old=p;p=null;if(old.exitCode===null&&old.signalCode===null){const end=new Promise(r=>old.once('exit',r));if(old.connected)old.send('ranking-shutdown',()=>{});else old.kill();const timer=setTimeout(()=>old.kill(),5000);await end;clearTimeout(timer)}}
async function seq(n){return wait(async()=>{const r=await raw(sign('health'));return r.status===200&&r.value.hardThreadDeletion===true&&r.value.boardModule?.sequence===n&&r.value.boardModule?.state==='ready'&&r.value})}
(async()=>{
 try{
  const core=await start();const first=await seq(1);assert.ok(first.boardModule.testChildPid);
  const boardGuard=path.join(data,'board-modular','writer.sqlite');
  const assertGuard=()=>{const g=new DatabaseSync(boardGuard);try{assert.throws(()=>g.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE'));}finally{g.close()}};
  assertGuard();
  const coordinator=new DatabaseSync(path.join(data,'board-modular','coordinator.sqlite'));try{assert.throws(()=>coordinator.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE'))}finally{coordinator.close()}
  const invalid=sign('health');invalid.headers['x-board-signature']='0'.repeat(64);assert.equal((await raw(invalid)).status,401);
  const actor='a'.repeat(64),bucket='b'.repeat(64);
  await call('new',{actor,bucket,category:'talk',title:'Synthetic core test',body:'Fixture one'});
  await call('new',{actor,bucket,category:'talk',title:'Synthetic delete test',body:'Fixture two'});
  const queue=await call('admin',{admin:true,action:'queue'});assert.equal(queue.pending.length,2);
  const one=queue.pending.find(x=>x.body==='Fixture one'),two=queue.pending.find(x=>x.body==='Fixture two');
  await call('admin',{admin:true,action:'approve',id:one.id});await call('admin',{admin:true,action:'approve',id:two.id});
  const replay=sign('health');assert.equal((await raw(replay)).status,200);assert.equal((await raw(replay)).status,429);
  const probe=(async()=>{while(!stopProbe){try{const r=await fetch(url+'/health?summary=1',{signal:AbortSignal.timeout(2000)});const d=await r.json();assert.equal(r.status,200);assert.equal(d.mode,'hybrid-v1.4.3');assert.equal(p.pid,core);samples++}catch{failures++}await sleep(25)}})();
  try{
   const rev=Buffer.concat([code,Buffer.from('\n// same-schema revision two\n')]);const bad=packageFor(rev,2);bad.manifest.signature='A'.repeat(86)+'==';publish(bad);await sleep(600);await seq(1);
   publish(packageFor(Buffer.from('throw Error("invalid candidate")'),2));await sleep(800);await seq(1);
   fs.unlinkSync(path.join(incoming,'board-release.json'));
   const boardManifest=packageFor(rev,2).manifest,coreKeys=crypto.generateKeyPairSync('ed25519'),coreKey=coreKeys.publicKey.export({type:'spki',format:'pem'});
   const coreManifest={service:'core',abi:1,sequence:2,from:'1.4.2',to:'1.4.3',sha256:crypto.createHash('sha256').update(coreBytes).digest('hex')};
   coreManifest.signature=crypto.sign(null,canonical(coreManifest),coreKeys.privateKey).toString('base64');
   let now=Date.now(),coreInvalid=true;const requests=[];
   const readBoardState=()=>{const d=new DatabaseSync(path.join(data,'board-modular','control.sqlite'),{readOnly:true});try{return {floor:d.prepare('SELECT floor FROM release WHERE id=1').get().floor}}finally{d.close()}};
   const readCoreState=()=>({floor:1,version:'1.4.2'}); // independent pending-core fixture; no activation
   const pendingDir=path.join(dir,'core-pending');
   const feeds=new SignedFeedsProof({boardKey:key,coreKey,readBoardState,readCoreState,now:()=>now,
    fetcher:async (url,opts)=>{assert.equal(opts.redirect,'error');assert.ok(url.startsWith(BASE));const name=url.slice(BASE.length);requests.push(name);
     if(name==='board-manifest.json')return new Response(JSON.stringify(boardManifest));
     if(name==='board-v2.cjs')return new Response(rev);
     if(name==='core-manifest.json')return new Response(JSON.stringify(coreInvalid?{...coreManifest,signature:'A'.repeat(86)+'=='}:coreManifest));
     if(name==='core-v1.4.3.json')return new Response(coreBytes);
     throw Error('unapproved URL')
    },
    stageBoard:(manifest,bytes)=>stageVerifiedEnvelope({dir:incoming,service:'board',manifest,bytes,key,state:readBoardState()}),
    stageCore:(manifest,bytes)=>{const u=require(path.join(base,'updater.cjs'));u.unpack(bytes,{schema:1,channel:'stable',version:'1.4.3',bundle:'v1.4.3.json',sha256:manifest.sha256});stageVerifiedEnvelope({dir:pendingDir,service:'core',manifest,bytes,key:coreKey,state:readCoreState()})}
   });
   let result=await feeds.tick();assert.equal(result.board.state,'pending');assert.equal(result.core.state,'unavailable');assert.equal(requests.filter(x=>x==='core-v1.4.3.json').length,0);
   const before=requests.length;await feeds.tick();assert.equal(requests.length,before);
   now+=RETRY;coreInvalid=false;result=await feeds.tick();assert.equal(result.core.state,'pending');assert.equal(requests.filter(x=>x==='board-manifest.json').length,1);
   assert.equal(JSON.parse(fs.readFileSync(path.join(pendingDir,'core-pending.json'),'utf8')).manifest.sequence,2);
   const second=await seq(2);assert.notEqual(second.boardModule.testChildPid,first.boardModule.testChildPid);assertGuard();
   now+=INTERVAL;const due=await feeds.tick();assert.equal(due.board.state,'current');assert.equal(due.core.state,'pending');assert.equal(requests.filter(x=>x==='board-v2.cjs').length,1);assert.equal(requests.filter(x=>x==='core-v1.4.3.json').length,1);
   // Restarted poller with a lower pending sequence is rejected by the disk gate.
   const lower={...coreManifest,sequence:1};lower.signature=crypto.sign(null,canonical(lower),coreKeys.privateKey).toString('base64');assert.throws(()=>stageVerifiedEnvelope({dir:pendingDir,service:'core',manifest:lower,bytes:coreBytes,key:coreKey,state:readCoreState()}));
   console.log('Independent 15-minute signed feeds: invalid core signature did not block board; board actual activation, core pending only, no duplicate downloads.');
   assert.equal((await raw(replay)).status,429);assert.equal((await call('thread',{id:one.thread_id,actor,bucket})).posts[0].body,'Fixture one');
   assert.equal((await raw(sign('admin',{admin:true,action:'hard-delete-thread',id:two.thread_id,confirm:'WRONG'}))).status,400);
   await call('admin',{admin:true,action:'hard-delete-thread',id:two.thread_id,confirm:'DELETE #'+two.thread_id});assert.equal((await raw(sign('thread',{id:two.thread_id,actor,bucket}))).status,404);
   const fails=Buffer.concat([code,Buffer.from('\nif(process.argv[2]==="serve")throw Error("synthetic start failure");\n')]);publish(packageFor(fails,3));await sleep(1700);const rollback=await seq(2);assert.notEqual(rollback.boardModule.testChildPid,second.boardModule.testChildPid);
   assert.equal((await call('thread',{id:one.thread_id,actor,bucket})).posts[0].body,'Fixture one');
   fs.unlinkSync(path.join(incoming,'board-release.json'));await sleep(800);
  }finally{stopProbe=true;await probe}
  assert.equal(failures,0);assert.ok(samples>10);
  console.log('Actual core /health continuous HTTP200 same PID samples:',samples,'failures:',failures);
  await stop();await start();await seq(2);assertGuard();
  assert.equal((await raw(replay)).status,429);assert.equal((await call('thread',{id:one.thread_id,actor,bucket})).posts[0].body,'Fixture one');assert.equal((await raw(sign('thread',{id:two.thread_id,actor,bucket}))).status,404);
  publish(packageFor(code,1));await sleep(650);await seq(2);
  console.log('Actual board HTTP HMAC, replay, write/delete confirmation, exact child-only activation, rollback, writer lease, durable reboot/downgrade passed');
 }finally{stopProbe=true;await stop();await sleep(500);fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
