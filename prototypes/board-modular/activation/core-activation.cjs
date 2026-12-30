'use strict';
// OFFLINE fixture only. No production updater, no real keys or installed data.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),crypto=require('node:crypto'),{spawn}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
const {inspect}=require('../feeds/signed-feeds.cjs');
const BASELINE='e5db382e6e88c5ecd6e0d4ee0ff7c9c228c3c54cead3dadc8c3c3eba596e290e',GATED_BASELINE='72fc834d7733f40e6257ff92b3c199ea7dd8f40a485278378b5adf3a6ab7f74c',OPERATIONAL_BASELINE='75dfe6bc39011d97629548c7ab83d6b27741e16c9fc781deb385376bebbe5dae',MAX=2097152;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
function dir(p){fs.mkdirSync(p,{recursive:true,mode:0o700});if(!fs.lstatSync(p).isDirectory())throw Error('unsafe fixture directory');return p}
function file(p){try{if(!fs.lstatSync(p).isFile())throw Error('unsafe fixture file')}catch(e){if(e.code!=='ENOENT')throw e}return p}
function exclusive(p){let d;try{d=new DatabaseSync(file(p));d.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');return d}catch(e){try{d?.close()}catch{}throw Error('owner lock unavailable')}}
async function portFree(port){const s=net.createServer();try{await new Promise((r,j)=>{s.once('error',j);s.listen(port,'127.0.0.1',r)});return true}catch{return false}finally{if(s.listening)await new Promise(r=>s.close(r))}}
function tx(db,fn){db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
class CoreActivationProof{
 constructor({root,confirm,baseline,key,env,baselineKind='standard',compatibility=null}){
  if(process.env.RANKING_OFFLINE_TEST!=='1'||env.RANKING_OFFLINE_TEST!=='1')throw Error('offline fixture only');
  root=fs.realpathSync(root);const marker=JSON.parse(fs.readFileSync(file(path.join(root,'core-activation-fixture.json')),'utf8'));
  this.baselineHash=baselineKind==='standard'?BASELINE:baselineKind==='trial-gate'?GATED_BASELINE:baselineKind==='operational'?OPERATIONAL_BASELINE:null;this.operational=baselineKind==='operational';this.gated=baselineKind==='trial-gate'||this.operational;
  if(marker.schema!==1||!/^[a-f0-9]{32}$/.test(marker.token)||confirm!=='CORE OFFLINE '+marker.token||hash(baseline)!==this.baselineHash)throw Error('fixture confirmation or baseline invalid');
  this.root=root;this.data=dir(path.join(root,'core-data-fixture'));this.env={...env,RANKING_DATA_DIR:this.data,RANKING_AUTO_UPDATE:'0',RANKING_OFFLINE_TEST:'1',RANKING_BOARD_MODULAR_STAGE_TEST:'1'};
  this.port=Number(env.RANKING_PORT);if(!Number.isInteger(this.port)||this.port<1024||this.port>65535)throw Error('fixture port');
  this.url='http://127.0.0.1:'+this.port;this.key=crypto.createPublicKey(key);
  this.compatibility=compatibility;if(compatibility){if(!this.operational)throw Error('integrated ABI policy requires operational fixture');compatibility.adapter.verifiedIntegratedProfile({root,manifest:compatibility.manifest,key:compatibility.key,reviewFingerprint:compatibility.reviewFingerprint,installed:true})}
  this.u=compatibility?.engine||require(path.join(root,'updater.cjs'));this.store=dir(path.join(root,'.core-activation-proof'));
  this.lease=exclusive(path.join(this.store,'owner.sqlite'));
  try{
   this.db=new DatabaseSync(file(path.join(this.store,'journal.sqlite')));
   this.db.exec("PRAGMA busy_timeout=1200; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS releases(seq INTEGER PRIMARY KEY,version TEXT UNIQUE NOT NULL,manifest TEXT,raw BLOB NOT NULL,status TEXT NOT NULL); CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY CHECK(id=1),active INTEGER NOT NULL,previous INTEGER,floor INTEGER NOT NULL,seen INTEGER NOT NULL,pending INTEGER,phase TEXT NOT NULL,run TEXT NOT NULL,pid INTEGER); CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,at INTEGER NOT NULL,event TEXT NOT NULL);");
   tx(this.db,()=>{this.db.prepare('INSERT OR IGNORE INTO releases VALUES(1,?,?,?,?)').run('1.4.3',null,baseline,'active');this.db.exec("INSERT OR IGNORE INTO state VALUES(1,1,NULL,1,1,NULL,'idle','idle',NULL)")});
   this.child=null;this.expectedExit=false;this.closed=false;this.busy=false;this.retentionBlocked=false;this.cycleBusy=false;this.autoCoreRequested=env.RANKING_AUTO_UPDATE!=='0';this.timer=null;
  }catch(e){try{this.db?.close()}catch{}this.lease.close();throw e}
 }
 assertCompatibility(){const p=this.compatibility;if(p){const verified=p.adapter.verifiedIntegratedProfile({root:this.root,manifest:p.manifest,key:p.key,reviewFingerprint:p.reviewFingerprint,installed:true});if(this.u.readState(this.root)!==verified.legacyActive)throw Error('legacy active pointer mismatch')}}
 state(){return this.db.prepare('SELECT * FROM state WHERE id=1').get()}
 event(name){this.db.prepare('INSERT INTO events(at,event) VALUES(?,?)').run(Date.now(),name)}
 active(){return this.release(this.state().active)}
 feedState(){const s=this.state(),a=this.active(),p=s.pending!==null?this.release(s.pending):null;return {floor:s.floor,seen:s.seen,version:a.version,pending:s.pending,pendingSha:p?hash(p.bytes):null,pendingVersion:p?.version||null}}
 statusState(){const s=this.state(),a=this.db.prepare('SELECT version FROM releases WHERE seq=?').get(s.active),retained=this.db.prepare('SELECT count(*) AS n FROM releases WHERE length(raw)>0').get().n;return {state:s.run==='quarantined'?'quarantined':s.run==='running'&&['idle','staged'].includes(s.phase)?'running':s.phase==='idle'?'offline':'updating',activeVersion:a?.version||null,activationFloor:s.floor,seenSequence:s.seen,pendingSequence:s.pending,retainedPackages:retained}}
 release(seq){
  const r=this.db.prepare('SELECT * FROM releases WHERE seq=?').get(seq);if(!r)throw Error('release missing');
  const bytes=Buffer.from(r.raw);if(!bytes.length||bytes.length>MAX)throw Error('release archived or oversized');
  if(seq===1){if(r.version!=='1.4.3'||hash(bytes)!==this.baselineHash||r.manifest!==null)throw Error('baseline changed')}
  else{const m=JSON.parse(r.manifest);if(m.sequence!==seq||m.to!==r.version||hash(bytes)!==m.sha256||!inspect(m,'core',this.key,{floor:1,version:m.from}))throw Error('release verification failed')}
  const files=this.u.unpack(bytes,{schema:1,channel:'stable',version:r.version,bundle:'v'+r.version+'.json',sha256:hash(bytes)});
  return {seq,version:r.version,bytes,files};
 }
 verifyFiles(release){
  const base=path.join(this.root,'.updates','v'+release.version);
  if(!fs.lstatSync(base).isDirectory())throw Error('unsafe version directory');
  const actual=fs.readdirSync(base).sort(),expected=Object.keys(release.files).sort();if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('unexpected staged core files');
  for(const [name,source] of Object.entries(release.files)){const f=file(path.join(base,name));if(!fs.readFileSync(f).equals(Buffer.from(source)))throw Error('staged core bytes changed')}
  return path.join(base,'server.cjs');
 }
  // Clean ONLY unselected code artifacts created by this proof. Unknown files,
 // altered bytes or non-directory paths are retained, never recursively removed.
 cleanupRetired(){
  const s=this.state(),keep=new Set([s.active,s.previous,s.pending].filter(x=>x!==null));let blocked=0,cleared=0;
  const rows=this.db.prepare('SELECT seq,version FROM releases WHERE length(raw)>0').all();
  for(const row of rows){if(keep.has(row.seq))continue;
   try{
    const r=this.release(row.seq),base=path.join(this.root,'.updates','v'+r.version);
    if(this.u.readState(this.root)===r.version)throw Error('legacy active protected');
    let exists=true;try{if(!fs.lstatSync(base).isDirectory())throw Error('unsafe retired directory')}catch(e){if(e.code==='ENOENT')exists=false;else throw e}
    if(exists){
     const names=fs.readdirSync(base);
     // A partially interrupted prior cleanup is safe to resume if all remaining
     // files are members of the exact signed whitelist and match byte-for-byte.
     for(const name of names){if(!Object.hasOwn(r.files,name))throw Error('unknown retired file');const f=file(path.join(base,name));if(!fs.readFileSync(f).equals(Buffer.from(r.files[name])))throw Error('changed retired file')}
     for(const name of names)fs.unlinkSync(path.join(base,name));fs.rmdirSync(base);
    }
    tx(this.db,()=>{this.db.prepare("UPDATE releases SET raw=X'' WHERE seq=?").run(row.seq);this.event('archive-code:'+row.version)});cleared++;
   }catch{blocked++}
  }
  const retained=this.db.prepare('SELECT count(*) AS n FROM releases WHERE length(raw)>0').get().n;
  this.retentionBlocked=blocked>0;return {retained,blocked,cleared};
 }
 async stage(manifest,bytes){
  if(this.closed||this.busy)throw Error('coordinator busy');this.busy=true;
  try{
   const s=this.state(),current=this.active();
   if(s.phase!=='idle'||s.run!=='running'||!this.child||manifest.sequence<=s.seen||bytes.length>MAX||hash(bytes)!==manifest.sha256||!inspect(manifest,'core',this.key,{floor:s.floor,version:current.version}))throw Error('stage not authorized');
   if(this.db.prepare('SELECT seq FROM releases WHERE version=?').get(manifest.to))throw Error('immutable version already used');
   this.assertCompatibility();if(this.cleanupRetired().retained>=3)throw Error('retained package capacity; cleanup required');
   const m={schema:1,channel:'stable',version:manifest.to,bundle:'v'+manifest.to+'.json',sha256:manifest.sha256};
   this.u.unpack(bytes,m);let count=0;
   const fetcher=async target=>{count++;if(target===this.u.BASE+'manifest.json')return new Response(JSON.stringify(m));if(target===this.u.BASE+m.bundle)return new Response(bytes);throw Error('unapproved fixture path')};
   const p=this.compatibility,originalPid=this.child.pid;
   const integrated=p?await p.adapter.stageIntegrated({root:this.root,manifest:p.manifest,key:p.key,reviewFingerprint:p.reviewFingerprint,engine:this.u,coreFrom:current.version,release:m,raw:bytes,authorization:{manifest,floor:s.floor}}):null;
   const staged=integrated?integrated.prepared:await this.u.prepare(this.root,current.version,fetcher,this.u.testFiles);
   if(integrated)count=integrated.fetches;
   if(staged!==manifest.to||count!==(p?.manifest.updaterAbi==='async5-synthetic'?1:2)||this.state().run!=='running'||!this.child||this.child.pid!==originalPid)throw Error('stage invariant');
   tx(this.db,()=>{this.db.prepare("INSERT INTO releases VALUES(?,?,?,?, 'staged')").run(manifest.sequence,manifest.to,JSON.stringify(manifest),bytes);this.db.prepare("UPDATE state SET seen=?,pending=?,phase='staged' WHERE id=1").run(manifest.sequence,manifest.sequence);this.event('staged')});
   return {prepared:staged,active:current.version,pid:this.child.pid};
  }finally{this.busy=false}
 }
 async writerFree(){
  const folder=dir(path.join(this.data,'board-modular')),end=Date.now()+4000;
  while(Date.now()<end){let lease;try{lease=exclusive(path.join(folder,'writer.sqlite'));lease.close();return true}catch{}await sleep(100)}
  return false;
 }
 boardEnvelope(){
  const body=JSON.stringify({action:'health',payload:{}}),time=String(Date.now()),nonce=crypto.randomUUID(),sig=crypto.createHmac('sha256','kanachin:board-relay:v1:'+this.env.BOARD_HOME_LINK_SECRET).update(time+'\n'+nonce+'\n'+body).digest('hex');
  return {method:'POST',headers:{'connection':'close','content-type':'application/json','x-board-time':time,'x-board-nonce':nonce,'x-board-signature':sig},body,signal:AbortSignal.timeout(1500)};
 }
 async launch(release,{trial=false,failHealth=false,allowBoardDegraded=false}={}){
  if(this.child||this.state().run!=='idle'||!(await portFree(this.port)))throw Error('core ownership uncertain');
  const script=this.verifyFiles(release),requestBoard=this.env.RANKING_BOARD_ENABLED==='1';
  const boardEnabled=requestBoard&&await this.writerFree();
  if(requestBoard&&!boardEnabled&&!allowBoardDegraded)throw Error('board ownership not free');
  tx(this.db,()=>{this.db.prepare("UPDATE state SET run='starting',pid=NULL WHERE id=1").run();this.event('starting:'+release.version)});
  const env={...this.env,RANKING_BOARD_ENABLED:boardEnabled?'1':'0'};if(this.gated)env.RANKING_CORE_GATE_SEQ=String(release.seq);
  if(failHealth)delete env.BOARD_TEST_MODULE_PUBLIC_KEY; // explicit fixture fault
  const child=spawn(process.execPath,[script],{cwd:this.root,env,stdio:['ignore','ignore','ignore','ipc']});
  this.child=child;this.expectedExit=false;let exited=false,spawnError=false,ready=false;
  child.once('error',()=>{spawnError=true});
  child.once('exit',()=>{exited=true;if(ready&&!this.expectedExit&&this.child===child){tx(this.db,()=>{this.db.prepare("UPDATE state SET run='quarantined' WHERE id=1").run();this.event('unexpected-exit')})}});
  this.db.prepare('UPDATE state SET pid=? WHERE id=1').run(child.pid||null);
  const until=Date.now()+7000;let successes=0;
  while(!exited&&!spawnError&&Date.now()<until){
   try{
    const r=await fetch(this.url+'/health?summary=1',{headers:{connection:'close'},signal:AbortSignal.timeout(1500)}),j=await r.json();let ok=r.ok&&j.mode==='hybrid-v'+release.version;
    if(ok&&boardEnabled){const br=await fetch(this.url+'/api/internal/board-v1',this.boardEnvelope()),bj=await br.json();ok=br.ok&&bj.hardThreadDeletion===true&&bj.boardModule?.state==='ready'}
    if(ok){if(++successes>=3){ready=true;tx(this.db,()=>{this.db.prepare("UPDATE state SET run=?,pid=? WHERE id=1").run(trial?'trial':'running',child.pid);this.event('healthy:'+release.version)});return {version:release.version,pid:child.pid,boardEnabled}}}else successes=0;
   }catch{successes=0}
   await sleep(100);
  }
  return null;
 }
  async drainBoard(child){
  const token=crypto.randomBytes(16).toString('hex');
  if(!child.connected)throw Error('board drain IPC unavailable');
  await new Promise((resolve,reject)=>{
   let timer;const clean=()=>{clearTimeout(timer);child.off('message',message);child.off('exit',exit);child.off('error',error)};
   const message=m=>{if(m?.kind!=='ranking-board-drained'||m.token!==token)return;clean();m.ok===true?resolve():reject(Error('board drain rejected'))};
   const exit=()=>{clean();reject(Error('core exited before board drain confirmation'))},error=()=>{clean();reject(Error('board drain IPC error'))};
   timer=setTimeout(()=>{clean();reject(Error('board drain unconfirmed'))},10000);
   child.on('message',message);child.once('exit',exit);child.once('error',error);
   try{child.send({kind:'ranking-board-drain',token},e=>{if(e){clean();reject(Error('board drain send failed'))}})}catch{clean();reject(Error('board drain send failed'))}
  });
  this.event('board-drain-confirmed');
 }
 async stopCore(){
  const child=this.child;if(!child){if(this.state().run!=='idle')throw Error('no owned child');return;}
  this.expectedExit=true;let exited=child.exitCode!==null||child.signalCode!==null;
  if(this.operational){try{if(exited)throw Error('core already exited without drain');await this.drainBoard(child)}catch(e){tx(this.db,()=>{this.db.prepare("UPDATE state SET run='quarantined' WHERE id=1").run();this.event('board-drain-unconfirmed')});throw e}exited=child.exitCode!==null||child.signalCode!==null}
  if(!exited){let timer,deadline;const end=new Promise(r=>child.once('exit',()=>{exited=true;r()}));if(child.connected)try{child.send('ranking-shutdown',()=>{})}catch{}else child.kill();
   try{timer=setTimeout(()=>{try{child.kill()}catch{}},3000);await Promise.race([end,new Promise(r=>{deadline=setTimeout(r,6000)})])}finally{clearTimeout(timer);clearTimeout(deadline)}
  }
  if(!exited){this.db.prepare("UPDATE state SET run='quarantined' WHERE id=1").run();throw Error('core exit uncertain')}
  this.child=null;tx(this.db,()=>{this.db.prepare("UPDATE state SET run='idle',pid=NULL WHERE id=1").run();this.event('core-exit-confirmed')});
 }
 rejectPending(reason){
  tx(this.db,()=>{const s=this.state();if(s.pending!==null)this.db.prepare("UPDATE releases SET status='rejected' WHERE seq=?").run(s.pending);this.db.prepare("UPDATE state SET pending=NULL,phase='idle' WHERE id=1").run();this.event(reason)});this.cleanupRetired();
 }
 async start({failHealth=false}={}){
  if(this.closed||this.busy||this.child||this.state().run!=='idle')throw Error('dirty or busy core journal');
  this.busy=true;try{
   const s=this.state();
   if(['stopping','stopped','trial'].includes(s.phase))this.rejectPending('interrupted-confirmed-stop-rollback');
   else if(!['idle','staged'].includes(s.phase))throw Error('uncertain transition');
   let selected=this.active(),result=null;
   try{result=await this.launch(selected,{allowBoardDegraded:true,failHealth})}catch(e){if(this.state().run==='quarantined')throw e}
   if(result)return result;
   await this.stopCore();const now=this.state();if(now.previous===null)throw Error('no verified startup rollback');
   const previous=this.release(now.previous);result=await this.launch(previous,{allowBoardDegraded:true});if(!result){await this.stopCore();throw Error('startup rollback failed')}
   tx(this.db,()=>{this.db.prepare("UPDATE releases SET status='rejected' WHERE seq=?").run(now.active);this.db.prepare("UPDATE releases SET status='active' WHERE seq=?").run(previous.seq);if(now.pending!==null)this.db.prepare("UPDATE releases SET status='rejected' WHERE seq=?").run(now.pending);this.db.prepare("UPDATE state SET active=?,previous=NULL,pending=NULL,phase='idle' WHERE id=1").run(previous.seq);this.event('startup-rollback')});this.cleanupRetired();
   return result;
  }finally{this.busy=false}
 }
 async applyPending({failHealth=false,interruptAfterStop=false,beforeStopProbe=null,trialProbe=null}={}){
  if((beforeStopProbe||trialProbe)&&!this.gated)throw Error('probe hooks restricted to trial-gate fixture');
  if(this.closed||this.busy)throw Error('coordinator busy');const s=this.state();
  if(s.phase!=='staged'||s.pending===null||s.run!=='running'||!this.child)throw Error('no ready staged core');
  // Re-verify immutable signed stored package and exact staged files BEFORE stopping.
  const current=this.active(),candidate=this.release(s.pending);this.assertCompatibility();this.verifyFiles(candidate);this.busy=true;
  const at=Date.now();try{
   tx(this.db,()=>{this.db.prepare("UPDATE state SET phase='stopping' WHERE id=1").run();this.event('prepare-stop')});
   if(beforeStopProbe){try{await beforeStopProbe()}catch(e){this.db.prepare("UPDATE state SET phase='staged' WHERE id=1").run();throw e}}
   try{this.assertCompatibility()}catch(e){this.db.prepare("UPDATE state SET phase='staged' WHERE id=1").run();throw e}
   await this.stopCore();tx(this.db,()=>{this.db.prepare("UPDATE state SET phase='stopped' WHERE id=1").run();this.event('stop-confirmed')});
   if(interruptAfterStop)throw Error('fixture interruption after confirmed stop');
   let next=null;
   try{tx(this.db,()=>{this.db.prepare("UPDATE state SET phase='trial' WHERE id=1").run();this.event('trial')});next=await this.launch(candidate,{trial:true,failHealth})}catch(e){if(this.state().run==='quarantined')throw e}
   if(next){
    try{
     // Fixture-only probe can prove external operations stay closed while healthy
     // candidate is not yet committed. Failure follows the actual rollback path.
     if(trialProbe)await trialProbe(next);
     tx(this.db,()=>{this.db.prepare("UPDATE releases SET status='previous' WHERE seq=?").run(current.seq);this.db.prepare("UPDATE releases SET status='active' WHERE seq=?").run(candidate.seq);this.db.prepare("UPDATE state SET active=?,previous=?,floor=?,pending=NULL,phase='idle',run='running' WHERE id=1").run(candidate.seq,current.seq,candidate.seq);this.event('commit-active')});
    }catch(e){await this.stopCore();next=null}
    if(next){this.cleanupRetired();return {...next,updated:true,localTransitionMs:Date.now()-at}}
   }
   await this.stopCore();this.rejectPending('trial-rejected');
   const rollback=await this.launch(current,{allowBoardDegraded:true});if(!rollback){await this.stopCore();throw Error('verified rollback failed')}
   return {...rollback,updated:false,localTransitionMs:Date.now()-at};
  }finally{this.busy=false}
 }
 async cycle(feeds,{beforeApply=null}={}){
  if(this.closed||!this.autoCoreRequested)return {state:'disabled'};
  if(this.cycleBusy)return {state:'busy'};this.cycleBusy=true;
  try{const feedsStatus=await feeds.tick(),s=this.state();
   if(!this.closed&&feedsStatus.core?.state==='pending'&&feedsStatus.core.sequence===s.pending&&s.phase==='staged'&&s.run==='running'){if(beforeApply)await beforeApply();return {state:'checked',feeds:feedsStatus,activation:await this.applyPending()};}
   return {state:'checked',feeds:feedsStatus,activation:null};
  }finally{this.cycleBusy=false}
 }
 startAuto(feeds){if(this.timer||!this.autoCoreRequested||this.closed)return;const check=()=>{void this.cycle(feeds).catch(()=>{})};check();this.timer=setInterval(check,30000);this.timer.unref()}
 stopAuto(){clearInterval(this.timer);this.timer=null}
 async close(){if(this.closed)return;if(this.busy||this.cycleBusy)throw Error('busy coordinator');this.stopAuto();this.closed=true;try{await this.stopCore()}finally{this.db.close();this.lease.close()}}
}
module.exports={CoreActivationProof};
