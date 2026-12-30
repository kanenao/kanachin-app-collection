'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{fork,spawnSync}=require('node:child_process'),net=require('node:net'),{DatabaseSync}=require('node:sqlite');
const v=require('./verify-scope.cjs'),maintenance=require('./maintenance.cjs');
process.env.RANKING_PROTECTED_MIGRATION_FIXTURE='1';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'protected-maintenance-proof-')),win=process.platform==='win32';
const key=()=>crypto.generateKeyPairSync('ed25519'),pub=k=>k.publicKey.export({format:'pem',type:'spki'}),sign=(bytes,k)=>crypto.sign(null,bytes,k.privateKey).toString('base64');
const bootstrap=key(),reviewer=key(),core=key(),board=key(),keys={bootstrap:pub(bootstrap),reviewer:pub(reviewer),core:pub(core),board:pub(board)};
const candidateSupervisor=Buffer.from('inert candidate companion'),coreBytes=Buffer.from('inert signed core fixture'),boardBytes=Buffer.from('inert signed board fixture');
const protectScript=path.join(__dirname,'protect-test-folder.ps1'),readScript=path.join(__dirname,'protected-readonly.ps1');
function ps(script,args=[]){const env={...process.env};if(win){env.PSModulePath=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','Modules')}return spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,...args],{encoding:'utf8',env,windowsHide:true,timeout:120000})}
if(win){const r=ps(protectScript,[temp]);assert.equal(r.status,0,r.stderr)}
function write(f,b){fs.writeFileSync(f,b)}
function bytes(root,n){return fs.readFileSync(path.join(root,n))}
function snapshot(root,folder,token){
 if(win){const r=ps(readScript,['-Root',root,'-ReviewFolder',folder,'-FixtureToken',token,'-Snapshot']);assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout.trim())}
 const o={rootIdentity:'linux-fixture-only',ownerSid:'linux-fixture-only',activeVersion:JSON.parse(bytes(root,'.updates/active.json')).version,activeSha256:v.digest(bytes(root,'.updates/active.json'))};for(const n of ['supervisor.cjs','updater.cjs','start.cmd','autostart-fixture.json'])o[n]=v.digest(bytes(root,n));return o;
}
function preflight(f){
 if(!win)return Promise.resolve(!!v.verify({...f.record,observed:snapshot(f.root,f.folder,f.token)}));
 const r=ps(readScript,['-Root',f.root,'-ReviewFolder',f.folder,'-FixtureToken',f.token,'-NodePath',process.execPath,'-ReviewFingerprint',v.fp(keys.reviewer),'-BootstrapFingerprint',v.fp(keys.bootstrap)]);
 return Promise.resolve(r.status===0&&r.stdout.trim()==='PROTECTED_DRY_RUN_PASS');
}
function fixture(stopMode='fixture-owned-ipc'){
 const t=fs.mkdtempSync(path.join(temp,'case-')),root=path.join(t,'install'),folder=path.join(t,'review');fs.mkdirSync(root);fs.mkdirSync(folder);fs.mkdirSync(path.join(root,'.updates'));
 const token=crypto.randomBytes(16).toString('hex'),taskId='fixture-'+crypto.randomBytes(8).toString('hex');
 write(path.join(root,'offline-protected-fixture.json'),JSON.stringify({token}));
 write(path.join(root,'supervisor.cjs'),'inert original supervisor');write(path.join(root,'updater.cjs'),'inert original updater');write(path.join(root,'start.cmd'),'inert original launcher');
 write(path.join(root,'autostart-fixture.json'),JSON.stringify({schema:1,fixtureOnly:true,id:taskId,target:'start.cmd',enabled:true}));write(path.join(root,'.updates','active.json'),JSON.stringify({version:'1.4.2'}));
 write(path.join(root,'board.sqlite'),'fixture preserved board bytes');write(path.join(root,'ban.sqlite'),'fixture preserved BAN bytes');
 const observed=snapshot(root,folder,token);
 const review={schema:1,purpose:'synthetic-async5-input-only',sequence:1,engineVersion:'1.1.0',updaterAbi:'async5-synthetic',expectedActive:'1.4.2',targetVersion:'1.4.3',supervisorSha256:observed['supervisor.cjs'],updaterSha256:observed['updater.cjs'],launcherSha256:observed['start.cmd']};review.signature=sign(v.reviewCanonical(review),reviewer);
 const release={schema:1,purpose:'windows-protected-fixture-only',coreVersion:'1.4.3',boardSequence:2,coreSha256:v.digest(coreBytes),boardSha256:v.digest(boardBytes),corePublicKey:keys.core,boardPublicKey:keys.board};release.coreSignature=sign(v.releaseCanonical(release,'core'),core);release.boardSignature=sign(v.releaseCanonical(release,'board'),board);
 const inputText=JSON.stringify(review),releaseText=JSON.stringify(release),scope={schema:1,purpose:'windows-protected-fixture-only',sequence:1,reviewDigest:v.digest(Buffer.from(inputText)),reviewFingerprint:v.fp(keys.reviewer),bootstrapFingerprint:v.fp(keys.bootstrap),rootIdentity:observed.rootIdentity,ownerSid:observed.ownerSid,autostartSha256:observed['autostart-fixture.json'],activeSha256:observed.activeSha256,candidateSupervisorSha256:v.digest(candidateSupervisor),stopMode,expectedActive:'1.4.2',targetVersion:'1.4.3',releaseDigest:v.digest(Buffer.from(releaseText)),coreFingerprint:v.fp(keys.core),boardFingerprint:v.fp(keys.board)};scope.signature=sign(v.scopeCanonical(scope),bootstrap);
 const record={observed,package:{coreSha256:v.digest(coreBytes),boardSha256:v.digest(boardBytes),candidateSupervisorSha256:v.digest(candidateSupervisor)},reviewFingerprint:scope.reviewFingerprint,bootstrapFingerprint:scope.bootstrapFingerprint,'input-review.json':inputText,'bootstrap-scope.json':JSON.stringify(scope),'review-public.pem':keys.reviewer,'bootstrap-public.pem':keys.bootstrap,'release-manifest.json':releaseText};
 for(const [n,b] of Object.entries(record))if(n.endsWith('.json')||n.endsWith('.pem'))write(path.join(folder,n),b);
 write(path.join(folder,'core-bundle.fixture'),coreBytes);write(path.join(folder,'board-module.fixture'),boardBytes);write(path.join(folder,'candidate-supervisor.fixture'),candidateSupervisor);
 return {root,folder,token,taskId,record,scopeDigest:v.digest(v.scopeCanonical(scope)),before:original(root)};
}
const originals=['supervisor.cjs','updater.cjs','start.cmd','autostart-fixture.json','.updates/active.json','board.sqlite','ban.sqlite'];
function original(root){return Object.fromEntries(originals.map(n=>[n,v.digest(bytes(root,n))]))}
const children=new Set();
function start(f,version){return new Promise((resolve,reject)=>{
 const startedAt=Date.now(),token=crypto.randomBytes(16).toString('hex'),child=fork(path.join(__dirname,'fixture-writer.cjs'),[path.join(f.root,'writer-lock.sqlite'),f.taskId,version,token],{env:{...process.env,RANKING_PROTECTED_MIGRATION_FIXTURE:'1'},stdio:['ignore','ignore','ignore','ipc']});
 children.add(child);child.once('exit',()=>children.delete(child));const timer=setTimeout(()=>{reject(Error('child start timeout'));child.disconnect()},10000);
 const done=()=>{clearTimeout(timer);child.off('exit',bad)};const bad=()=>{done();reject(Error('child rejected writer lease'))};child.once('exit',bad);
 child.once('message',m=>{done();if(m.kind!=='ready'||m.pid!==child.pid||m.token!==token||m.taskId!==f.taskId||m.version!==version){child.disconnect();reject(Error('bad child identity'))}else resolve({child,token,port:m.port,taskId:m.taskId,version,pid:m.pid,startedAt,root:f.root})});
})}
async function health(p,scope){if(!p||p.child.exitCode!==null||p.child.pid!==p.pid)return false;if(win){const r=ps(path.join(__dirname,'verify-fixture-process.ps1'),['-FixturePid',String(p.pid),'-ParentPid',String(process.pid),'-Exe',process.execPath,'-Writer',path.join(__dirname,'fixture-writer.cjs'),'-Database',path.join(p.root,'writer-lock.sqlite'),'-TaskId',scope.taskId,'-Version',scope.version,'-Token',p.token,'-StartedAfterMs',String(p.startedAt)]);if(r.status!==0||r.stdout.trim()!=='FIXTURE_PROCESS_IDENTITY_PASS')return false}try{const r=await fetch('http://127.0.0.1:'+p.port+'/health',{signal:AbortSignal.timeout(2000)}),m=await r.json();return r.ok&&m.pid===p.pid&&m.token===p.token&&m.taskId===scope.taskId&&m.version===scope.version}catch{return false}}
async function stop(p){if(!p||!p.child.connected)return false;return new Promise(resolve=>{const timer=setTimeout(()=>resolve(false),5000);p.child.once('exit',code=>{clearTimeout(timer);resolve(code===0)});p.child.send({kind:'shutdown',token:p.token})})}
async function controller(f,{badTrial=false}={}){
 let old=await start(f,'1.4.2'),trial=null,manualObserved=null;
 const free=async port=>{const server=net.createServer();try{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve)});return true}catch{return false}finally{if(server.listening)await new Promise(r=>server.close(r))}};
 const writerFree=()=>{let db;try{db=new DatabaseSync(path.join(f.root,'writer-lock.sqlite'));db.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');return true}catch{return false}finally{try{db?.close()}catch{}}};
 return {blockOldPort:async()=>{const server=net.createServer();await new Promise((r,j)=>{server.once('error',j);server.listen(old.port,'127.0.0.1',r)});return ()=>new Promise(r=>server.close(r))},manualStop:async scope=>{if(!await health(old,scope))return false;manualObserved={pid:old.pid,token:old.token,port:old.port,taskId:old.taskId,version:old.version};return stop(old)},verifyManuallyStopped:async scope=>!!manualObserved&&old.pid===manualObserved.pid&&old.token===manualObserved.token&&old.child.exitCode===0&&manualObserved.taskId===scope.taskId&&manualObserved.version===scope.version&&trial===null&&await free(manualObserved.port)&&writerFree(),verifyOld:scope=>health(old,scope),healthOld:scope=>health(old,scope),stopOld:async scope=>await health(old,scope)&&await stop(old),startTrial:async scope=>(trial=await start(f,scope.version)),health:(p,scope)=>badTrial&&p===trial?false:health(p,scope),stopTrial:p=>stop(p),startOld:async scope=>(old=await start(f,scope.version)),noTrial:async()=>trial===null,cleanup:async()=>{if(trial?.child.connected)await stop(trial);if(old?.child.connected)await stop(old)}}
}
function args(f,c){return {root:f.root,token:f.token,record:f.record,approval:'APPLY OFFLINE '+f.scopeDigest+' '+f.token,preflight:()=>preflight(f),controller:c,candidateSupervisor,coreBytes,boardBytes}}
(async()=>{
 const first=fixture(),oldSnapshot=original(first.root);assert(await preflight(first));assert.deepEqual(original(first.root),oldSnapshot);assert(!fs.existsSync(path.join(first.root,'.maintenance-fixture')));
 const one=await controller(first);try{
  await assert.rejects(start(first,'1.4.3'),/writer lease/);
  await assert.rejects(maintenance.apply({...args(first,one),approval:'wrong'}),/approval/);
  assert.deepEqual(original(first.root),first.before);
  const result=await maintenance.apply(args(first,one));assert.equal(result.state,'committed');assert.equal(v.digest(bytes(first.root,'supervisor.cjs')),v.digest(candidateSupervisor));
  for(const n of originals.filter(x=>x!=='supervisor.cjs'))assert.equal(original(first.root)[n],first.before[n]);
 }finally{await one.cleanup()}
 const fail=fixture(),c=await controller(fail,{badTrial:true});try{assert.equal((await maintenance.apply(args(fail,c))).state,'rolled-back');assert.deepEqual(original(fail.root),fail.before);assert(await c.healthOld({taskId:fail.taskId,version:'1.4.2'}))}finally{await c.cleanup()}
 const interrupted=fixture(),ic=await controller(interrupted);try{
  const out=await maintenance.apply({...args(interrupted,ic),interruptAfterPause:true});assert.equal(out.state,'recovery-required');
  assert(await ic.healthOld({taskId:interrupted.taskId,version:'1.4.2'}));assert.equal(JSON.parse(bytes(interrupted.root,'autostart-fixture.json')).enabled,false);
  await assert.rejects(maintenance.recoverPaused({...args(interrupted,ic),approval:'wrong'}),/approval/);
  assert.equal((await maintenance.recoverPaused({...args(interrupted,ic),approval:'RECOVER OFFLINE '+interrupted.scopeDigest+' '+interrupted.token})).state,'recovered-paused');
  assert.deepEqual(original(interrupted.root),interrupted.before);
 }finally{await ic.cleanup()}
 const manual=fixture('fixture-manual-stop'),mc=await controller(manual);try{await assert.rejects(maintenance.apply(args(manual,mc)),/stopped-state mismatch/);assert.deepEqual(original(manual.root),manual.before);assert(await mc.manualStop({taskId:manual.taskId,version:'1.4.2'}));const unblock=await mc.blockOldPort();try{await assert.rejects(maintenance.apply(args(manual,mc)),/stopped-state mismatch/)}finally{await unblock()}const writer=new DatabaseSync(path.join(manual.root,'writer-lock.sqlite'));try{writer.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');await assert.rejects(maintenance.apply(args(manual,mc)),/stopped-state mismatch/)}finally{writer.close()}assert.deepEqual(original(manual.root),manual.before);assert.equal((await maintenance.apply(args(manual,mc))).state,'committed');for(const n of originals.filter(x=>x!=='supervisor.cjs'))assert.equal(original(manual.root)[n],manual.before[n])}finally{await mc.cleanup()}
 const changed=fixture();write(path.join(changed.root,'updater.cjs'),'changed inert bytes');
 if(win)assert.equal(await preflight(changed),false);else await assert.rejects(async()=>preflight(changed));
 const wrongKey=fixture();wrongKey.record.bootstrapFingerprint='0'.repeat(64);assert.throws(()=>v.verify(wrongKey.record));
 if(win){
  const reparse=fixture();const rootAlias=path.join(temp,'junction');fs.symlinkSync(reparse.root,rootAlias,'junction');
  const r=ps(readScript,['-Root',rootAlias,'-ReviewFolder',reparse.folder,'-FixtureToken',reparse.token,'-Snapshot']);assert.notEqual(r.status,0);fs.unlinkSync(rootAlias);
  const locked=fixture(),handle=fs.openSync(path.join(locked.root,'updater.cjs'),'r+');try{assert.equal(await preflight(locked),false)}finally{fs.closeSync(handle)}
  const changedPackage=fixture();write(path.join(changedPackage.folder,'board-module.fixture'),'changed package');assert.equal(await preflight(changedPackage),false);
  const copied=fixture(),copyRoot=path.join(temp,'copy-root');fs.cpSync(copied.root,copyRoot,{recursive:true,force:false,errorOnExist:true});assert.equal(await preflight({...copied,root:copyRoot}),false);
  const badAcl=fixture();const acl=ps(path.join(__dirname,'widen-test-acl.ps1'),[path.join(badAcl.root,'updater.cjs')]);assert.equal(acl.status,0);assert.equal(await preflight(badAcl),false);
  const badAncestor=fixture();const anc=ps(path.join(__dirname,'widen-test-acl.ps1'),[path.dirname(badAncestor.root),'-Ancestor']);assert.equal(anc.status,0,anc.stderr);const rejected=ps(readScript,['-Root',badAncestor.root,'-ReviewFolder',badAncestor.folder,'-FixtureToken',badAncestor.token,'-Snapshot']);assert.notEqual(rejected.status,0);assert.match(rejected.stderr,/untrusted ancestor ACL/);console.log('PASS synthetic parent delete-child ACL rejected without changing protected verifier gate');
 }
 console.log('PASS protected fixture readonly scope, actual single writer, exact approval, commit/rollback/recovery, unchanged board/BAN and active, input rejection'+(win?', Windows handle/ACL/reparse':' (Linux transaction only)'));
})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{for(const c of children)if(c.connected)c.disconnect();fs.rmSync(temp,{recursive:true,force:true,maxRetries:10,retryDelay:100})});
