'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict'),net=require('node:net'),{DatabaseSync}=require('node:sqlite');
const pinned=path.resolve(process.argv[2]),{CoreActivationProof}=require(path.join(pinned,'activation/core-activation.cjs')),{canonical,stageVerifiedEnvelope}=require(path.join(pinned,'feeds/signed-feeds.cjs')),{stageBundle}=require(path.join(pinned,'bootstrap/bootstrap.cjs'));
process.env.RANKING_OFFLINE_TEST='1';
const base=path.resolve(process.argv[3]),baseline=fs.readFileSync(process.argv[4]),candidate=fs.readFileSync(process.argv[5]),old=fs.readFileSync(process.argv[6]),source=fs.readFileSync(process.argv[7]),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
assert.equal(sha(baseline),'75dfe6bc39011d97629548c7ab83d6b27741e16c9fc781deb385376bebbe5dae');assert.equal(sha(candidate),'b9b94f275cbd2f60c2610540f09074ed4fe03235e188ad77d6b42e7e339810b7');assert.equal(sha(old),'c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b');assert.equal(sha(source),'79088f9b1772ca024fb361a161a07ed223d8907aad756e89fe852f1281f761d7');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ban-core-proof-')),root=path.join(tmp,'install'),data=path.join(root,'core-data-fixture');
fs.cpSync(base,root,{recursive:true,force:false,errorOnExist:true});fs.mkdirSync(data);
// Keep exact original updater test command/env/timeout/status; only capture
// its otherwise suppressed stdout/stderr if a fixture child fails.
const cp=require('node:child_process'),originalSpawnSync=cp.spawnSync,updates=path.join(root,'.updates')+path.sep;
function safeTail(f,env){const bytes=fs.readFileSync(f);let out=bytes.subarray(Math.max(0,bytes.length-16384)).toString('utf8');for(const [k,v] of Object.entries(env||{}))if(/SECRET|TOKEN|PASSWORD|PRIVATE_KEY/i.test(k)&&typeof v==='string'&&v.length>=8)out=out.split(v).join('[REDACTED]');return out;}
cp.spawnSync=function(exe,args,opts){
 const target=Array.isArray(args)?args.find(v=>typeof v==='string'&&path.isAbsolute(v)&&v.startsWith(updates)):null;
 if(exe!==process.execPath||!target||opts?.stdio!=='ignore')return originalSpawnSync(exe,args,opts);
 const scratch=fs.mkdtempSync(path.join(tmp,'test-output-')),out=path.join(scratch,'out'),err=path.join(scratch,'err');let a,b,r;
 try{a=fs.openSync(out,'wx',0o600);b=fs.openSync(err,'wx',0o600);r=originalSpawnSync(exe,args,{...opts,stdio:['ignore',a,b]});fs.closeSync(a);a=null;fs.closeSync(b);b=null;
  if(r.status!==0){console.error('ORIGINAL UPDATER CHILD FAILURE',path.basename(target),r.status,r.signal||'none',r.error?.code||'none');console.error(safeTail(out,opts.env||process.env));console.error(safeTail(err,opts.env||process.env));}return r;
 }finally{if(a!=null)fs.closeSync(a);if(b!=null)fs.closeSync(b);fs.rmSync(scratch,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
};
require(path.join(root,'updater.cjs'));cp.spawnSync=originalSpawnSync;

const token=crypto.randomBytes(16).toString('hex'),confirm='CORE OFFLINE '+token;fs.writeFileSync(path.join(root,'core-activation-fixture.json'),JSON.stringify({schema:1,token}));fs.writeFileSync(path.join(root,'offline-bootstrap-fixture.json'),JSON.stringify({schema:1,token}));
const incoming=path.join(root,'incoming');fs.mkdirSync(incoming);
const corePair=crypto.generateKeyPairSync('ed25519'),boardPair=crypto.generateKeyPairSync('ed25519'),keys={core:Buffer.from(corePair.publicKey.export({type:'spki',format:'pem'})),board:Buffer.from(boardPair.publicKey.export({type:'spki',format:'pem'}))},secret=crypto.randomBytes(32).toString('hex');
const DAY=86400000,t0=Math.floor(Date.now()/1000)*1000,icon=id=>'https://files.kick.com/images/user/'+id+'/profile_image/conversion/fixture.webp',stamp=at=>new Date(at).toISOString().slice(0,19).replace('T',' '),ev=(type,at)=>({type,createdAt:stamp(at)}),row=(slug,id,type,at)=>({...ev(type,at),slug,profilePicture:icon(id)});
const resp=(status,body)=>({status,body});let c,url,env,probe,stopProbe=false;
function fixture(now,mode){
 const first=mode==='first',recent=mode==='error'?resp(503,{}):mode==='rate'?resp(429,{}):first?resp(200,[row('known_jp','888','BAN',t0-2*DAY),row('still_banned','999','BAN',t0-DAY),row('outside_scope','777','BAN',t0-DAY)]):resp(200,[row('known_jp','888','UNBAN',t0+120000)]);
 const users={known_jp:resp(200,{slug:'known_jp',profilePicture:icon('888'),isBanned:first,actions:[ev('BAN',t0-60*DAY),ev('UNBAN',t0-20*DAY),ev('BAN',t0-2*DAY),...(first?[]:[ev('UNBAN',t0+120000)])]}),still_banned:resp(200,{slug:'still_banned',profilePicture:icon('999'),isBanned:true,actions:[ev('BAN',t0-DAY)]})};
 const p=path.join(data,'ban-history-source-fixture.json'),tmp=p+'.new';fs.writeFileSync(tmp,JSON.stringify({schema:1,token,now,recent,users}));fs.renameSync(tmp,p);
}
const grouped=fs.readFileSync(process.argv[8]);assert.equal(crypto.createHash('sha1').update('blob '+grouped.length+'\0').update(grouped).digest('hex'),'99380b176b57f5027d09acf7f8fb7acf290b5428');
const scheduled=fs.readFileSync(process.argv[9]),scheduledCore=fs.readFileSync(process.argv[10]);assert.equal(sha(scheduledCore),'54c9c36f6871b1c96ea5f2dae18d17daaf010e6a697fb53e8d2604cb52dda16a');assert.equal(crypto.createHash('sha1').update('blob '+scheduled.length+'\0').update(scheduled).digest('hex'),'c4a04b107596fd44ba7a59227de8c8804fd7fb26');
function board(n,bytes=grouped){const manifest={service:'board',abi:1,sequence:n,sha256:sha(bytes)};manifest.signature=crypto.sign(null,canonical(manifest),boardPair.privateKey).toString('base64');return {manifest,bytes}}
function core(bytes,seq,from,to){const manifest={service:'core',abi:1,sequence:seq,from,to,sha256:sha(bytes)};manifest.signature=crypto.sign(null,canonical(manifest),corePair.privateKey).toString('base64');return {manifest,bytes}}
function request(action,payload={}){const body=JSON.stringify({action,payload}),time=String(Date.now()),nonce=crypto.randomUUID();return {method:'POST',headers:{connection:'close','content-type':'application/json','x-board-time':time,'x-board-nonce':nonce,'x-board-signature':crypto.createHmac('sha256','kanachin:board-relay:v1:'+secret).update(time+'\n'+nonce+'\n'+body).digest('hex')},body}}
async function raw(req){const r=await fetch(url+'/api/internal/board-v1',{...req,signal:AbortSignal.timeout(10000)});return {status:r.status,data:await r.json()}}
async function call(a,p){const r=await raw(request(a,p));assert.equal(r.status,200,JSON.stringify(r.data));return r.data}
async function health(v){const r=await fetch(url+'/health?summary=1',{headers:{connection:'close'},signal:AbortSignal.timeout(10000)});assert.equal(r.status,200);assert.equal((await r.json()).mode,'hybrid-v'+v)}
async function waitBoard(n){const end=Date.now()+15000;while(Date.now()<end){try{const h=(await call('health')).boardModule;if(h.sequence===n&&h.externalBoardOpen)return h}catch{}await sleep(100)}throw Error('board sequence timeout')}
function stateBoard(){const d=new DatabaseSync(path.join(data,'board-modular','control.sqlite'),{readOnly:true});try{const r=d.prepare('SELECT floor,seen,pending,pending_sha,rejected,active FROM release WHERE id=1').get();return {floor:r.floor,seen:r.seen,pending:r.pending,pendingSha:r.pending_sha,rejected:r.rejected,activeSequence:JSON.parse(r.active).manifest.sequence}}finally{d.close()}}
async function boardUpdate(n,v,bytes=grouped){
 const pkg=board(n,bytes),pid=c.child.pid;let samples=0,failures=0;stopProbe=false;
 probe=(async()=>{while(!stopProbe){try{await health(v);assert.equal(c.child.pid,pid);samples++}catch{failures++}await sleep(25)}})();
 try{stageVerifiedEnvelope({dir:incoming,service:'board',manifest:pkg.manifest,bytes:pkg.bytes,key:keys.board,state:stateBoard()});await waitBoard(n);await sleep(350);}finally{stopProbe=true;await probe}
 assert.equal(failures,0);assert.ok(samples>5);assert.equal(c.child.pid,pid);return samples;
}
function tick(){const child=c.child,request=crypto.randomUUID();return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{cleanup();reject(Error('fixture tick timeout'))},10000);function cleanup(){clearTimeout(timer);child.off('message',on);child.off('exit',onExit)}function on(m){if(m?.kind==='ranking-ban-fixture-result'&&m.request===request){cleanup();resolve(m.ok)}}function onExit(){cleanup();reject(Error('core exited during fixture tick'))}child.on('message',on);child.once('exit',onExit);child.send({kind:'ranking-ban-fixture-tick',request,token},e=>{if(e){cleanup();reject(e)}})})}
async function shared(){const r=await fetch(url+'/api/home-archive/kickbans-history-697',{headers:{connection:'close'},signal:AbortSignal.timeout(10000)});return {status:r.status,data:await r.json()}}
const boardDb=path.join(data,'board-v1.sqlite');
const actor='a'.repeat(64),bucket='b'.repeat(64),a2={actor:'e'.repeat(64),bucket:'f'.repeat(64),posterId:'c'.repeat(16)},admin={admin:true};
const trip=crypto.createHmac('sha256','board-tripcode-v1:'+secret).update('fixture-only-passphrase').digest('hex').slice(0,16);
function seedBoard(){
 const abs=path.join(root,'fixture-legacy-board.cjs'),v=JSON.parse(source).files['live-stats.cjs'],a="const moduleBoard600=(()=>{const module={exports:{}};",i=v.indexOf(a),z=v.indexOf('\nreturn module.exports})();',i);assert.ok(i>=0&&z>i);fs.writeFileSync(abs,v.slice(i+a.length,z));
 const store=require(abs).createBoard600({filename:boardDb});try{
 store.handle('new',{category:'talk',title:'Existing title',body:'Existing first',actor,bucket,posterId:'a'.repeat(16)});store.handle('admin',{...admin,action:'approve',id:1});
 store.handle('new',{category:'talk',title:'Old full',body:'Old full first',actor:'c'.repeat(64),bucket:'d'.repeat(64)});store.handle('admin',{...admin,action:'approve',id:2});
 }finally{store.close()}
 const d=new DatabaseSync(boardDb);try{d.exec('BEGIN');const add=d.prepare("INSERT INTO board_posts(thread_id,num,name,body,created,state) VALUES(2,?,'fixture','retained',?,'public')");for(let i=2;i<=1000;i++)add.run(i,Date.now());d.exec('UPDATE board_threads SET last_num=1000 WHERE id=2; COMMIT')}finally{d.close()}
}
let successorId,tripId,dueId,cancelId,legacyHiddenId;
function seededSchedule(){
 const file=path.join(root,'scheduled-module-fixture.cjs');fs.writeFileSync(file,scheduled);const oldTime=Date.now()-DAY-5000,store=require(file).createBoard600({filename:boardDb,clock:()=>oldTime,allowScheduledDeletion:()=>true});
 try{for(const [i,title] of ['Due scheduled fixture','Cancelled legacy fixture','Legacy hidden fixture'].entries()){const a={actor:String(i+4).repeat(64),bucket:String(i+7).repeat(64),posterId:'e'.repeat(16)};store.handle('new',{category:'talk',title,body:'Synthetic dated post',name:'Fixture',tripToken:trip,...a});const p=store.handle('admin',{...admin,action:'queue'}).pending.find(x=>x.title===title);store.handle('admin',{...admin,action:'approve',id:p.id});store.handle('admin',{...admin,action:'remove-thread',id:p.thread_id,...(i===2?{}:{confirm:'SCHEDULE DELETE #'+p.thread_id})});if(i===0)dueId=p.thread_id;if(i===1)cancelId=p.thread_id;if(i===2)legacyHiddenId=p.thread_id;}}finally{store.close()}}
function dueRow(id){const db=new DatabaseSync(boardDb,{readOnly:true});try{return db.prepare('SELECT id,scheduled_delete_at,removed,state FROM board_threads WHERE id=?').get(id)}finally{db.close()}}
function duePosts(id){const db=new DatabaseSync(boardDb,{readOnly:true});try{return db.prepare('SELECT count(*) n FROM board_posts WHERE thread_id=?').get(id).n}finally{db.close()}}
function supportedCore(version){const j=JSON.parse(scheduledCore),prev=j.version;j.version=version;for(const [k,v] of Object.entries(j.files))j.files[k]=v.replaceAll(prev,version);return Buffer.from(JSON.stringify(j)+'\n')}

async function verifyBoard(){
 const h=await call('health');assert.equal(h.tripcode,true);assert.equal(h.adminPostModeration,true);assert.equal(h.hardThreadDeletion,true);
 const thread=await call('thread',{id:1});assert.equal(thread.thread.title,'Existing title');assert.deepEqual(thread.posts[0],{number:1,state:'deleted'});assert.equal(thread.posts.at(-1).tripToken,trip);
 const full=await call('thread',{id:2,offset:900});assert.deepEqual(full.posts.at(-1),{number:1000,state:'deleted'});assert.equal(full.thread.nextThreadId,successorId);
 const lease=new DatabaseSync(path.join(data,'board-modular','writer.sqlite'));try{assert.throws(()=>lease.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE'))}finally{lease.close()}
}
async function groupedActions(){
 const erase=(id,threadId,number)=>call('admin',{...admin,action:'delete-individual-post',id,threadId,number,confirm:'DELETE #'+threadId+'/'+number});
 await erase(1,1,1);await call('reply',{id:1,body:'Trip fixture',name:'Synthetic',tripToken:trip,...a2});let q=await call('admin',{...admin,action:'queue'});const p=q.pending.find(x=>x.body==='Trip fixture');assert.ok(p);tripId=p.id;await call('admin',{...admin,action:'approve',id:p.id});
 const last=(await call('admin',{...admin,action:'thread-posts',id:2,offset:900})).posts.at(-1);assert.equal(last.number,1000);await erase(last.id,2,1000);
 assert.equal((await raw(request('reply',{id:2,body:'over',...a2}))).status,423);
 await call('new',{category:'talk',title:'Successor',body:'next',previousThreadId:2,...a2});q=await call('admin',{...admin,action:'queue'});const succ=q.pending.find(x=>x.title==='Successor');assert.ok(succ);await call('admin',{...admin,action:'approve',id:succ.id});successorId=succ.thread_id;await verifyBoard();
}
async function port(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p}
function journalEvents(){const d=new DatabaseSync(path.join(root,'.core-activation-proof','journal.sqlite'),{readOnly:true});try{return d.prepare('SELECT event FROM events ORDER BY id').all().map(x=>x.event)}finally{d.close()}}
let bootCompatibility=null;
async function bootstrapReviewed(){
 const contract=require(path.join(pinned,'compatibility/contract.cjs')),reviewContract=require(path.join(pinned,'compatibility/reviewed-input-contract.cjs')),installer=require(path.join(pinned,'operational-integrated/installer.cjs'));
 const boot=crypto.generateKeyPairSync('ed25519'),reviewer=crypto.generateKeyPairSync('ed25519'),key=boot.publicKey.export({type:'spki',format:'pem'}),reviewKey=Buffer.from(reviewer.publicKey.export({type:'spki',format:'pem'})),reviewFingerprint=reviewContract.fingerprint(reviewKey);
 const identities={'supervisor.cjs':Buffer.from('inert grouped reviewed supervisor'),'updater.cjs':Buffer.from('inert grouped reviewed async5 updater'),'start.cmd':Buffer.from('inert grouped reviewed launcher')};
 const review={schema:1,purpose:'synthetic-async5-input-only',sequence:1,engineVersion:'1.1.0',updaterAbi:'async5-synthetic',expectedActive:'1.4.2',targetVersion:'1.4.3',supervisorSha256:sha(identities['supervisor.cjs']),updaterSha256:sha(identities['updater.cjs']),launcherSha256:sha(identities['start.cmd'])};
 review.signature=crypto.sign(null,reviewContract.inputCanonical(review),reviewer.privateKey).toString('base64');
 const items={oldBundle:old,gatedBundle:baseline,coreKey:keys.core,boardKey:keys.board,inputReview:Buffer.from(JSON.stringify(review)),inputReviewKey:reviewKey,publicLegacy:fs.readFileSync(path.join(base,'updater.cjs'))};
 for(const [k,n] of Object.entries({launcher:'operational-integrated/launcher.cjs',coordinator:'activation/core-activation.cjs',feeds:'feeds/signed-feeds.cjs',guard:'staged/supervisor-guard.cjs',runtimeConfig:'operational/runtime-config.cjs',runtimeController:'operational/runtime-controller.cjs',status:'operational/service-status.cjs',compatibility:'compatibility/contract.cjs',publicAdapter:'compatibility/public-async-adapter.cjs'}))items[k]=fs.readFileSync(path.join(pinned,n));
 const {BASE,INTERVAL}=require(path.join(pinned,'feeds/signed-feeds.cjs'));items.feedConfig=Buffer.from(JSON.stringify({schema:1,origin:BASE,intervalMs:INTERVAL,coreCheckMs:60000,coreFirstDelayMs:5000,coreCooldownMs:3600000,boardKeySha:sha(keys.board),coreKeySha:sha(keys.core)}));
 const manifest={schema:1,sequence:1,updaterAbi:'async5-synthetic',legacyActive:'1.4.2',...contract.POLICY,reviewFingerprint,oldSupervisor:review.supervisorSha256,oldUpdater:review.updaterSha256,oldLauncher:review.launcherSha256,...Object.fromEntries(Object.entries(items).map(([k,v])=>[k,sha(v)]))};
 manifest.signature=crypto.sign(null,installer.canonical(manifest),boot.privateKey).toString('base64');
 for(const [n,v] of Object.entries(identities))fs.writeFileSync(path.join(root,n),v);
 const out=await installer.install({root,confirm:'INSTALL INTEGRATED OFFLINE '+token,manifest,items,key,env,reviewFingerprint});assert.equal(out.updated,true);assert.equal(out.version,'1.4.3');
 const dir=path.join(root,'.integrated-proof','compatibility'),adapter=require(path.join(dir,'contract.cjs'));adapter.verifiedIntegratedProfile({root,manifest,key,reviewFingerprint,installed:true});
 const publicPath=path.join(dir,'public-legacy.cjs'),engine=require(path.join(dir,'public-async-adapter.cjs'))(require(publicPath),publicPath,keys.core);
 bootCompatibility={manifest,key,reviewFingerprint,adapter,engine};
 assert.equal(engine.readState(root),'1.4.2');console.log('Actual reviewed bootstrap activated offline public async adapter; inert existing inputs not executed');
}
function make(){const Installed=require(path.join(root,'.integrated-proof','activation','core-activation.cjs')).CoreActivationProof;return new Installed({root,confirm,baseline,key:keys.core,env,baselineKind:'operational',compatibility:bootCompatibility})}
(async()=>{
 try{
  // Seed only the synthetic official ranking observations before any core owns the db.
  stageBundle(root,'1.4.2',old);stageBundle(root,'1.4.3',baseline);const updater=require(path.join(root,'updater.cjs'));updater.activate(root,'1.4.2');
  const oldApi=require(path.join(root,'.updates','v1.4.2','live-stats.cjs')).homeArchiveApi308,archive=oldApi.createHomeArchive308(data,oldApi,{clock:()=>t0,recoveryEnabled:false,endedEventEnabled:false});
  try{const frame={status:'ok',home:true,fetchedAt:new Date(t0).toISOString(),stale:false,entries:[['known_jp',888],['still_banned',999]].map(([id,bid])=>({id,name:id,viewerBroadcasterId288:bid,viewers:100,startedAt:new Date(t0-3600000).toISOString(),viewerObservationVerified287:true,viewerObservedAt287:t0,profilePicture:icon(bid)}))},rows=oldApi.creatorObservation292('kick',frame,t0);assert.equal(rows.length,2);assert.equal(await oldApi.saveCreatorObservations292(archive.storage,'kick',rows,t0),2);}finally{archive.close()}
  env={PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'',TEMP:process.env.TEMP||os.tmpdir(),TMP:process.env.TMP||os.tmpdir(),RANKING_PORT:String(await port()),RANKING_OFFLINE_TEST:'1',RANKING_AUTO_UPDATE:'1',RANKING_BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:secret,BOARD_TEST_MODULE_PUBLIC_KEY:keys.board.toString('utf8'),BOARD_TEST_MODULE_PACKAGE_DIR:incoming,RANKING_BAN_SHARED_FIXTURE:'1'};url='http://127.0.0.1:'+env.RANKING_PORT;
  seedBoard();seededSchedule();fixture(t0,'first');await bootstrapReviewed();c=make();const first=await c.start();assert.equal(first.version,'1.4.3');await waitBoard(1);const oldRoute=await shared();assert.ok(oldRoute.status!==200||oldRoute.data.shared!==true);assert.equal(updater.readState(root),'1.4.2');
  await call('new',{actor:'1'.repeat(64),bucket:'2'.repeat(64),category:'talk',title:'Integration fixture',body:'Preserved board fixture'});const q=await call('admin',{admin:true,action:'queue'}),post=q.pending[0];assert.ok(post);await call('admin',{admin:true,action:'approve',id:post.id});
  const replay=request('health');assert.equal((await raw(replay)).status,200);
  const samples1=await boardUpdate(2,'1.4.3');assert.equal(c.child.pid,first.pid);await groupedActions();
  assert.ok(dueRow(dueId).scheduled_delete_at<Date.now());assert.ok(duePosts(dueId)>0);await call('admin',{...admin,action:'restore-thread',id:cancelId});await call('admin',{...admin,action:'remove-thread',id:cancelId});assert.equal(dueRow(cancelId).scheduled_delete_at,null);
  console.log('Board-only signed update before core integration: same PID, health samples',samples1);
  const pkg=core(candidate,2,'1.4.3','1.4.4');const prepared=await c.stage(pkg.manifest,pkg.bytes);assert.equal(prepared.pid,first.pid);await health('1.4.3');
  const applied=await c.applyPending({trialProbe:async()=>{assert.equal(await tick(),false,'uncommitted candidate must not collect');const r=await shared();assert.equal(r.data.rows?.length||0,0);assert.equal((await raw(request('new',{actor,bucket,category:'talk',title:'Blocked',body:'Blocked'}))).status,503)}});
  assert.equal(applied.updated,true);assert.equal(applied.version,'1.4.4');assert.notEqual(applied.pid,first.pid);await health('1.4.4');await waitBoard(2);await verifyBoard();
  assert.equal(await tick(),true);let d=(await shared()).data;assert.equal(d.shared,true);assert.equal(d.rows.length,3);assert.equal(d.rows.filter(x=>x.type==='ban-report').length,2);assert.equal(d.rows.find(x=>x.releaseAt)?.banAt,t0-60*DAY);assert.ok(!JSON.stringify(d).includes('outside_scope'));
  fixture(t0+120000,'release');assert.equal(await tick(),true);d=(await shared()).data;assert.equal(d.rows.filter(x=>x.releaseAt).length,2);assert.equal(d.rows.find(x=>x.releaseAt===t0+120000).banAt,t0-2*DAY);
  assert.equal((await call('thread',{id:post.thread_id,actor,bucket})).posts[0].body,'Preserved board fixture');assert.ok([401,429].includes((await raw(replay)).status));assert.equal(updater.readState(root),'1.4.2');
  const samples2=await boardUpdate(3,'1.4.4');assert.equal(c.child.pid,applied.pid);await verifyBoard();assert.deepEqual((await shared()).data,d);
  console.log('Signed core only transition, actual committed archive, BAN pair/reban and legacy pointer, board-only same PID samples',samples2);
  fixture(t0+240000,'error');assert.equal(await tick(),true);d=(await shared()).data;assert.equal(d.stale,true);assert.equal(d.sourceStatus,'unavailable');assert.equal(d.rows.length,3);
  const j=JSON.parse(candidate);j.version='1.4.5';for(const [k,v] of Object.entries(j.files))j.files[k]=v.replaceAll('1.4.4','1.4.5');const trialBytes=Buffer.from(JSON.stringify(j)+'\n'),trial=core(trialBytes,3,'1.4.4','1.4.5');
  await c.stage(trial.manifest,trial.bytes);
  const rollback=await c.applyPending({trialProbe:async()=>{assert.equal(await tick(),false);assert.deepEqual((await shared()).data,d);throw Error('intentional fixture trial rejection')}});
  assert.equal(rollback.updated,false);assert.equal(rollback.version,'1.4.4');await health('1.4.4');await waitBoard(3);await verifyBoard();assert.deepEqual((await shared()).data,d);assert.equal((await call('thread',{id:post.thread_id,actor,bucket})).posts[0].body,'Preserved board fixture');assert.ok([401,429].includes((await raw(replay)).status));
  fixture(t0+120000+30*DAY,'error');assert.equal((await shared()).data.rows.filter(x=>x.releaseAt).length,1);fixture(t0+120000+30*DAY+1,'error');assert.equal((await shared()).data.rows.filter(x=>x.releaseAt).length,0);assert.equal((await shared()).data.rows.filter(x=>!x.releaseAt).length,1);
  const events=journalEvents();assert.ok(events.lastIndexOf('board-drain-confirmed')<events.lastIndexOf('core-exit-confirmed'));assert.equal(updater.readState(root),'1.4.2');
  await call('admin',{...admin,action:'delete-individual-post',id:tripId,threadId:1,number:2,confirm:'DELETE #1/2'});assert.deepEqual((await call('thread',{id:1})).posts.at(-1),{number:2,state:'deleted'});
  // Supply exact #712 as a signed board-only package while prior core has no callback.
  const retainedBan=(await shared()).data;const beforeSchedule=await boardUpdate(4,'1.4.4',scheduled);assert.equal((await call('health')).scheduledThreadDeletion,undefined);assert.ok(dueRow(dueId));assert.ok(duePosts(dueId)>0);
  assert.equal((await raw(request('admin',{...admin,action:'remove-thread',id:1,confirm:'SCHEDULE DELETE #1'}))).status,503);
  // Prior trial sequence 3 (version 1.4.5) was rejected, so use fresh monotonic fixture versions.
  const bad=core(supportedCore('1.4.6'),4,'1.4.4','1.4.6');await c.stage(bad.manifest,bad.bytes);
  const rejected=await c.applyPending({beforeStopProbe:async()=>{assert.ok(dueRow(dueId))},trialProbe:async()=>{assert.equal((await call('health')).scheduledThreadDeletion,undefined);assert.ok(dueRow(dueId));assert.equal(await tick(),false);await sleep(62000);assert.ok(dueRow(dueId));assert.ok(duePosts(dueId)>0);throw Error('reject scheduled core trial')}});
  assert.equal(rejected.updated,false);assert.equal(rejected.version,'1.4.4');assert.equal((await call('health')).scheduledThreadDeletion,undefined);assert.ok(dueRow(dueId));assert.ok(duePosts(dueId)>0);
  const good=core(supportedCore('1.4.7'),5,'1.4.4','1.4.7');await c.stage(good.manifest,good.bytes);
  const committed=await c.applyPending({trialProbe:async()=>{assert.equal((await call('health')).scheduledThreadDeletion,undefined);assert.equal(await tick(),false);assert.ok(dueRow(dueId))}});assert.equal(committed.updated,true);assert.equal(committed.version,'1.4.7');
  // No board requests here: read-only SQLite observation and ranking HTTP only.
  // The actual unaccelerated minute timer must catch up after commit.
  const samePid=c.child.pid,until=Date.now()+70000;let checks=0;while(Date.now()<until&&dueRow(dueId)){await health('1.4.7');assert.equal(c.child.pid,samePid);checks++;await sleep(500)}
  assert.equal(dueRow(dueId),undefined);assert.equal(duePosts(dueId),0);assert.ok(checks>0);assert.equal(dueRow(cancelId).scheduled_delete_at,null);assert.equal(dueRow(legacyHiddenId).scheduled_delete_at,null);assert.ok(duePosts(cancelId)>0&&duePosts(legacyHiddenId)>0);
  const h=await call('health');assert.equal(h.scheduledThreadDeletion,true);assert.equal(h.boardModule.sequence,4);
  // Explicit fresh 24h schedule, restore cancellation, and repeat removal reset.
  const n=await call('new',{category:'talk',title:'New scheduled recovery fixture',body:'Synthetic future',actor:'9'.repeat(64),bucket:'8'.repeat(64)});const newPost=(await call('admin',{...admin,action:'queue'})).pending.find(x=>x.title==='New scheduled recovery fixture');await call('admin',{...admin,action:'approve',id:newPost.id});const rid=newPost.thread_id;
  const remove=()=>call('admin',{...admin,action:'remove-thread',id:rid,confirm:'SCHEDULE DELETE #'+rid});
  const firstDue=(await remove()).scheduledDeletionAt;assert.ok(firstDue>=Date.now()+DAY-2000);await call('admin',{...admin,action:'restore-thread',id:rid});assert.equal(dueRow(rid).scheduled_delete_at,null);await sleep(20);const nextDue=(await remove()).scheduledDeletionAt;assert.ok(nextDue>firstDue);
  // Board update only now that the supporting core is committed; no new ranking PID.
  const samples3=await boardUpdate(5,'1.4.7',scheduled);assert.equal(c.child.pid,samePid);assert.equal((await call('health')).scheduledThreadDeletion,true);assert.equal(dueRow(rid).scheduled_delete_at,nextDue);assert.deepEqual((await shared()).data,retainedBan);assert.ok([401,429].includes((await raw(replay)).status));
  // Signed old-module compatibility (new sequence, never sequence downgrade): old
  // restore and plain re-hide must cancel the stored deadline across re-upgrade.
  await boardUpdate(6,'1.4.7',grouped);assert.equal(c.child.pid,samePid);assert.equal((await call('health')).scheduledThreadDeletion,undefined);await call('admin',{...admin,action:'restore-thread',id:rid});await call('admin',{...admin,action:'remove-thread',id:rid});assert.equal(dueRow(rid).scheduled_delete_at,null);
  await boardUpdate(7,'1.4.7',scheduled);assert.equal(c.child.pid,samePid);assert.equal((await call('health')).scheduledThreadDeletion,true);assert.equal(dueRow(rid).scheduled_delete_at,null);assert.ok(duePosts(rid)>0);assert.deepEqual((await shared()).data,retainedBan);
  console.log('Scheduled module: old core and >60s rejected healthy trial retain due row; committed real minute timer without board access deletes exact target/trip; rollback, cancellation, reschedule, BAN observations and same PID samples',beforeSchedule,samples3,checks);
  await c.close();c=null;const bd=new DatabaseSync(boardDb,{readOnly:true});try{assert.deepEqual({...bd.prepare('SELECT trip_token,name,body,poster_id,author_role FROM board_posts WHERE id=?').get(tripId)},{trip_token:null,name:'',body:'',poster_id:null,author_role:null});assert.equal(bd.prepare('SELECT count(*) AS n FROM board_posts WHERE thread_id=2').get().n,1000)}finally{bd.close()}const db=new DatabaseSync(path.join(data,'ranking-public-archive-v1.sqlite'),{readOnly:true});try{assert.equal(db.prepare("SELECT count(*) AS n FROM archive_records WHERE k='kickbans-shared-observations-697'").get().n,1);assert.ok(db.prepare("SELECT count(*) AS n FROM archive_records WHERE k LIKE 'creator-record-292:kick:%'").get().n>=2)}finally{db.close()}
  console.log('Rejected signed-core trial rolls back actual committed core; board post/nonce and shared BAN SQLite retention preserved, legacy active 1.4.2 unchanged');
 }finally{stopProbe=true;await probe?.catch(()=>{});try{await c?.close()}catch{}await sleep(900);fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:250})}
})().catch(e=>{console.error(e);process.exitCode=1});
