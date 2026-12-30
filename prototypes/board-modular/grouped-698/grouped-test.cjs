'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict'),http=require('node:http'),{spawn}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');
const {stageVerifiedEnvelope}=require('../feeds/signed-feeds.cjs');
const b=require('../bootstrap/bootstrap.cjs'),{canonical,install,recover,names}=require('../operational-integrated/installer.cjs'),{canonical:feedCanonical,INTERVAL,BASE}=require('../feeds/signed-feeds.cjs');
process.env.RANKING_OFFLINE_TEST='1';
const base=path.resolve(process.argv[2]),gated=fs.readFileSync(process.argv[3]),old=fs.readFileSync(process.argv[4]),source=fs.readFileSync(process.argv[5]);
const pair=crypto.generateKeyPairSync('ed25519'),corePair=crypto.generateKeyPairSync('ed25519'),boardPair=crypto.generateKeyPairSync('ed25519'),key=pair.publicKey.export({type:'spki',format:'pem'});
const items={oldBundle:old,gatedBundle:gated,launcher:fs.readFileSync(path.join(__dirname,'../operational-integrated/launcher.cjs')),coordinator:fs.readFileSync(path.join(__dirname,'../activation/core-activation.cjs')),feeds:fs.readFileSync(path.join(__dirname,'../feeds/signed-feeds.cjs')),guard:fs.readFileSync(path.join(__dirname,'../staged/supervisor-guard.cjs')),coreKey:Buffer.from(corePair.publicKey.export({type:'spki',format:'pem'})),boardKey:Buffer.from(boardPair.publicKey.export({type:'spki',format:'pem'}))};
for(const [k,f] of Object.entries({runtimeConfig:'runtime-config.cjs',runtimeController:'runtime-controller.cjs',status:'service-status.cjs'}))items[k]=fs.readFileSync(path.join(__dirname,'../operational',f));
items.feedConfig=Buffer.from(JSON.stringify({schema:1,origin:BASE,intervalMs:INTERVAL,boardKeySha:b.sha(items.boardKey),coreKeySha:b.sha(items.coreKey)}));
const manifest={schema:1,sequence:1,oldSupervisor:b.sha(fs.readFileSync(path.join(base,'supervisor.cjs'))),oldUpdater:b.sha(fs.readFileSync(path.join(base,'updater.cjs'))),oldLauncher:b.sha(fs.readFileSync(path.join(base,'start.cmd'))),...Object.fromEntries(Object.entries(items).map(([k,v])=>[k,b.sha(v)]))};manifest.signature=crypto.sign(null,canonical(manifest),pair.privateKey).toString('base64');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'integrated-companion-proof-')),sleep=ms=>new Promise(r=>setTimeout(r,ms));let child;
async function port(){const s=http.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p}
async function fixture(name){
 const root=path.join(tmp,name);fs.cpSync(base,root,{recursive:true,force:false,errorOnExist:true});const token=crypto.randomBytes(16).toString('hex'),confirm='INSTALL INTEGRATED OFFLINE '+token;fs.writeFileSync(path.join(root,'offline-bootstrap-fixture.json'),JSON.stringify({schema:1,token}));
 const env={PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'',TEMP:process.env.TEMP||os.tmpdir(),TMP:process.env.TMP||os.tmpdir(),RANKING_PORT:String(await port()),RANKING_OFFLINE_TEST:'1',RANKING_AUTO_UPDATE:'1',RANKING_BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:crypto.randomBytes(32).toString('hex')};
 if(process.platform==='win32')for(const k of ['ComSpec','WINDIR','USERPROFILE','LOCALAPPDATA','APPDATA','HOMEDRIVE','HOMEPATH','PATHEXT','ProgramFiles','ProgramFiles(x86)'])if(process.env[k])env[k]=process.env[k];
 return {root,confirm,env,manifest,items,key};
}
function launch(f,env=f.env){return spawn(process.execPath,[path.join(f.root,'supervisor.cjs')],{cwd:f.root,env,stdio:['ignore','ignore','ignore','ipc']})}
function exit(p){return new Promise(r=>{if(p.exitCode!==null||p.signalCode!==null)return r(p.exitCode);p.once('exit',r)})}
function msg(p,kind,timeout=30000){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{cleanup();reject(Error(kind+' timeout'))},timeout);function cleanup(){clearTimeout(timer);p.off('message',on);p.off('exit',onExit)}function on(m){if(m?.kind===kind){cleanup();resolve(m)}}function onExit(){cleanup();reject(Error('companion exited before '+kind))}p.on('message',on);p.once('exit',onExit)})}
async function stop(p){if(!p)return;const done=exit(p);if(p.connected)p.send('stop',()=>{});await done}
function envelope(f,action,payload={}){const body=JSON.stringify({action,payload}),time=String(Date.now()),nonce=crypto.randomUUID();return {method:'POST',headers:{connection:'close','content-type':'application/json','x-board-time':time,'x-board-nonce':nonce,'x-board-signature':crypto.createHmac('sha256','kanachin:board-relay:v1:'+f.env.BOARD_HOME_LINK_SECRET).update(time+'\n'+nonce+'\n'+body).digest('hex')},body,signal:AbortSignal.timeout(8000)}}
async function call(f,a,p){const r=await fetch('http://127.0.0.1:'+f.env.RANKING_PORT+'/api/internal/board-v1',envelope(f,a,p));assert.equal(r.status,200);return r.json()}
async function expectSequence(f,n){const end=Date.now()+12000;while(Date.now()<end){try{const h=await call(f,'health');if(h.boardModule?.sequence===n&&h.boardModule.externalBoardOpen)return h.boardModule.testChildPid}catch{}await sleep(100)}throw Error('sequence timeout')}
async function health(f,version){const r=await fetch('http://127.0.0.1:'+f.env.RANKING_PORT+'/health?summary=1',{headers:{connection:'close'},signal:AbortSignal.timeout(10000)});assert.equal(r.status,200);assert.equal((await r.json()).mode,'hybrid-v'+version)}

const raw=fs.readFileSync(process.argv[6]),older=fs.readFileSync(process.argv[7]);
function blob(x){return crypto.createHash('sha1').update('blob '+x.length+'\0').update(x).digest('hex')}
assert.equal(blob(raw),'99380b176b57f5027d09acf7f8fb7acf290b5428');assert.equal(blob(older),'b480d94b44fd50886ffe624a5b529433db61738b');
function packageFor(bytes,sequence){const manifest={service:'board',abi:1,sequence,sha256:b.sha(bytes)};manifest.signature=crypto.sign(null,feedCanonical(manifest),boardPair.privateKey).toString('base64');return {manifest,bytes}}
function publish(f,p){const dir=path.join(f.root,'integrated-fixture-feed');b.atomic(path.join(dir,'board-v'+p.manifest.sequence+'.cjs'),p.bytes);b.atomic(path.join(dir,'board-manifest.json'),Buffer.from(JSON.stringify(p.manifest)))}
function stage(f,p,h){stageVerifiedEnvelope({dir:path.join(f.root,'integrated-fixture-incoming'),service:'board',...p,key:items.boardKey.toString('utf8'),state:{floor:h.floor,seen:h.seen,activeSequence:h.sequence}})}
const actor='a'.repeat(64),bucket='b'.repeat(64),posterId='a'.repeat(16),auth={actor,bucket,posterId},admin={admin:true};
const dbPath=f=>path.join(f.root,'core-data-fixture','board-v1.sqlite');
async function state(f,predicate){const end=Date.now()+15000;while(Date.now()<end){try{const h=await call(f,'health');if(predicate(h))return h}catch{}await sleep(100)}throw Error('board state timeout')}
async function response(f,action,payload){return fetch('http://127.0.0.1:'+f.env.RANKING_PORT+'/api/internal/board-v1',envelope(f,action,payload))}
async function approve(f,id){await call(f,'admin',{...admin,action:'approve',id})}
async function queue(f){return call(f,'admin',{...admin,action:'queue'})}
async function erase(f,id,threadId,number){await call(f,'admin',{...admin,action:'delete-individual-post',id,threadId,number,confirm:'DELETE #'+threadId+'/'+number})}
function seed(f){
 const abs=path.join(f.root,'fixture-legacy-board.cjs'),s=JSON.parse(source).files['live-stats.cjs'],a="const moduleBoard600=(()=>{const module={exports:{}};",i=s.indexOf(a),z=s.indexOf('\nreturn module.exports})();',i);assert.ok(i>=0&&z>i);
 fs.writeFileSync(abs,s.slice(i+a.length,z));fs.mkdirSync(path.dirname(dbPath(f)),{recursive:true});const mod=require(abs),store=mod.createBoard600({filename:dbPath(f)});try{
 store.handle('new',{category:'talk',title:'Existing title',body:'Existing first',...auth});store.handle('admin',{...admin,action:'approve',id:1});
 store.handle('new',{category:'talk',title:'Old full',body:'Old full first',actor:'c'.repeat(64),bucket:'d'.repeat(64)});store.handle('admin',{...admin,action:'approve',id:2});
 }finally{store.close()}
 const d=new DatabaseSync(dbPath(f));try{d.exec('BEGIN');const add=d.prepare("INSERT INTO board_posts(thread_id,num,name,body,created,state) VALUES(2,?,'fixture','retained',?,'public')");for(let i=2;i<=1000;i++)add.run(i,Date.now());d.exec('UPDATE board_threads SET last_num=1000 WHERE id=2; COMMIT')}finally{d.close()}
}
(async()=>{
 let running=false,monitor,checks=0,errors=0;
 try{
  const good=await fixture('grouped');seed(good);const installed=await install(good);assert.equal(installed.updated,true);assert.equal(installed.version,'1.4.3');
  // Start with no candidate, verify previous signed nonce against the next child.
  child=launch(good);const ready=await msg(child,'ready');assert.equal(ready.version,'1.4.3');
  const initial=await state(good,h=>h.boardModule?.sequence===1&&h.boardModule.externalBoardOpen);assert.equal(initial.tripcode,undefined);
  assert.equal((await call(good,'thread',{id:1})).posts[0].body,'Existing first');
  const nonce=envelope(good,'health'),url='http://127.0.0.1:'+good.env.RANKING_PORT+'/api/internal/board-v1';assert.equal((await fetch(url,nonce)).status,200);
  // First signed module staged using the exact signed feed envelope. The operational
  // feed interval is untouched: no simulated clock, no production feed access.
  const p2=packageFor(raw,2);publish(good,p2);
  running=true;monitor=(async()=>{while(running){try{await health(good,'1.4.3');checks++}catch{errors++}await sleep(50)}})();
  stage(good,p2,initial.boardModule);
  const newer=await state(good,h=>h.boardModule?.sequence===2&&h.tripcode&&h.adminPostModeration&&h.hardThreadDeletion&&h.boardModule.externalBoardOpen);
  assert.notEqual(newer.boardModule.testChildPid,initial.boardModule.testChildPid);
  let same=msg(child,'fixture-cycle');child.send({kind:'fixture-cycle-now'});assert.equal((await same).corePid,ready.corePid);
  assert.equal((await fetch(url,nonce)).status,429);
  const bad=await response(good,'admin',{action:'queue'});assert.equal(bad.status,403);
  await erase(good,1,1,1);let thread=await call(good,'thread',{id:1});assert.equal(thread.thread.title,'Existing title');assert.deepEqual(thread.posts[0],{number:1,state:'deleted'});
  const token=crypto.createHmac('sha256','board-tripcode-v1:'+good.env.BOARD_HOME_LINK_SECRET).update('fixture-only-passphrase').digest('hex').slice(0,16);
  const a2={actor:'e'.repeat(64),bucket:'f'.repeat(64),posterId:'c'.repeat(16)};
  await call(good,'reply',{id:1,body:'Trip fixture',name:'Synthetic',tripToken:token,...a2});
  let pending=(await queue(good)).pending.find(p=>p.body==='Trip fixture');assert.ok(pending);await approve(good,pending.id);assert.equal((await call(good,'thread',{id:1})).posts.at(-1).tripToken,token);
  const last=(await call(good,'admin',{...admin,action:'thread-posts',id:2,offset:900})).posts.at(-1);assert.equal(last.number,1000);await erase(good,last.id,2,1000);assert.deepEqual((await call(good,'thread',{id:2,offset:900})).posts.at(-1),{number:1000,state:'deleted'});
  assert.equal((await response(good,'reply',{id:2,body:'over',...a2})).status,423);
  await call(good,'new',{category:'talk',title:'Successor',body:'next',previousThreadId:2,...a2});const successor=(await queue(good)).pending.find(p=>p.title==='Successor');await approve(good,successor.id);
  assert.equal((await call(good,'thread',{id:2})).thread.nextThreadId,successor.thread_id);
  // Candidate passes disposable preflight but fails actual writer startup.
  const failed=Buffer.concat([raw,Buffer.from("\nconst originalCreate=module.exports.createBoard600;module.exports.createBoard600=opts=>{if(require('node:path').basename(opts.filename)==='board-v1.sqlite')throw Error('fixture actual writer failure');return originalCreate(opts)};\n")]);
  stage(good,packageFor(failed,3),newer.boardModule);
  const rollback=await state(good,h=>h.boardModule?.sequence===2&&h.boardModule.rejected===3&&h.boardModule.state==='ready');assert.ok(rollback.tripcode);assert.notEqual(rollback.boardModule.testChildPid,newer.boardModule.testChildPid);
  assert.equal((await call(good,'thread',{id:1})).posts.at(-1).tripToken,token);
  // A signed newer-sequence wrapper of the old module simulates fallback schema behaviour.
  stage(good,packageFor(older,4),rollback.boardModule);const oldH=await state(good,h=>h.boardModule?.sequence===4);assert.equal(oldH.tripcode,undefined);
  thread=await call(good,'thread',{id:1});assert.equal(thread.posts.at(-1).tripToken,undefined);assert.ok(!JSON.stringify(thread).includes('fixture-only-passphrase'));
  await erase(good,pending.id,1,2);assert.deepEqual((await call(good,'thread',{id:1})).posts.at(-1),{number:2,state:'deleted'});
  stage(good,packageFor(raw,5),oldH.boardModule);const final=await state(good,h=>h.boardModule?.sequence===5&&h.tripcode);
  assert.throws(()=>stage(good,p2,final.boardModule));assert.deepEqual((await call(good,'thread',{id:1})).posts.at(-1),{number:2,state:'deleted'});
  const d=new DatabaseSync(dbPath(good),{readOnly:true});try{const row=d.prepare('SELECT trip_token,name,body,poster_id,author_role FROM board_posts WHERE id=?').get(pending.id);assert.deepEqual({...row},{trip_token:null,name:'',body:'',poster_id:null,author_role:null});assert.ok(!JSON.stringify(d.prepare('SELECT * FROM board_posts WHERE thread_id=1').all()).includes('fixture-only-passphrase'))}finally{d.close()}
  await call(good,'admin',{...admin,action:'hard-delete-thread',id:successor.thread_id,confirm:'DELETE #'+successor.thread_id});assert.equal((await call(good,'thread',{id:2})).thread.nextDeleted,true);
  // Exclusive SQLite writer lease cannot be obtained concurrently.
  const lease=new DatabaseSync(path.join(good.root,'core-data-fixture','board-modular','writer.sqlite'));try{assert.throws(()=>lease.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE'))}finally{lease.close()}
  same=msg(child,'fixture-cycle');child.send({kind:'fixture-cycle-now'});assert.equal((await same).corePid,ready.corePid);
  running=false;await monitor;assert.equal(errors,0);assert.ok(checks>=10);
  console.log('Grouped signed board module: ranking PID unchanged, HTTP200 checks',checks,'failures',errors,'legacy rows, nonce, #1/#1000 tombstones, successor, trip token cleanup, rollback, lease PASS');
  await stop(child);child=null;
  // Restart is only a disposable proof of durable board state, not part of a module swap.
  publish(good,packageFor(raw,6));child=launch(good);const restart=await msg(child,'ready');await state(good,h=>h.boardModule?.sequence===6&&h.tripcode);assert.deepEqual((await call(good,'thread',{id:1})).posts[0],{number:1,state:'deleted'});assert.equal((await call(good,'thread',{id:2})).thread.nextDeleted,true);same=msg(child,'fixture-cycle');child.send({kind:'fixture-cycle-now'});assert.equal((await same).corePid,restart.corePid);console.log('Durable migration and real-clock signed fixture feed activation PASS');
 }finally{running=false;await monitor;try{await stop(child)}finally{await sleep(1000);fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:250})}}
})().catch(e=>{console.error(e);process.exitCode=1});
