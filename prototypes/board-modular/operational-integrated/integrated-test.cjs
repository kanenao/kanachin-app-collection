'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict'),http=require('node:http'),{spawn}=require('node:child_process');
const b=require('../bootstrap/bootstrap.cjs'),{canonical,install,recover,names}=require('./installer.cjs'),{canonical:feedCanonical,INTERVAL,BASE}=require('../feeds/signed-feeds.cjs');
const {POLICY}=require('../compatibility/contract.cjs');
process.env.RANKING_OFFLINE_TEST='1';
const base=path.resolve(process.argv[2]),gated=fs.readFileSync(process.argv[3]),old=fs.readFileSync(process.argv[4]),source=fs.readFileSync(process.argv[5]);
const pair=crypto.generateKeyPairSync('ed25519'),corePair=crypto.generateKeyPairSync('ed25519'),boardPair=crypto.generateKeyPairSync('ed25519'),key=pair.publicKey.export({type:'spki',format:'pem'});
const items={oldBundle:old,gatedBundle:gated,launcher:fs.readFileSync(path.join(__dirname,'launcher.cjs')),coordinator:fs.readFileSync(path.join(__dirname,'../activation/core-activation.cjs')),feeds:fs.readFileSync(path.join(__dirname,'../feeds/signed-feeds.cjs')),guard:fs.readFileSync(path.join(__dirname,'../staged/supervisor-guard.cjs')),coreKey:Buffer.from(corePair.publicKey.export({type:'spki',format:'pem'})),boardKey:Buffer.from(boardPair.publicKey.export({type:'spki',format:'pem'}))};
for(const [k,f] of Object.entries({runtimeConfig:'runtime-config.cjs',runtimeController:'runtime-controller.cjs',status:'service-status.cjs'}))items[k]=fs.readFileSync(path.join(__dirname,'../operational',f));
items.compatibility=fs.readFileSync(path.join(__dirname,'../compatibility/contract.cjs'));
items.feedConfig=Buffer.from(JSON.stringify({schema:1,origin:BASE,intervalMs:INTERVAL,coreCheckMs:POLICY.checkMs,coreFirstDelayMs:POLICY.firstDelayMs,coreCooldownMs:POLICY.failedVersionCooldownMs,boardKeySha:b.sha(items.boardKey),coreKeySha:b.sha(items.coreKey)}));
const manifest={schema:1,sequence:1,updaterAbi:'sync4',legacyActive:'1.4.2',...POLICY,oldSupervisor:b.sha(fs.readFileSync(path.join(base,'supervisor.cjs'))),oldUpdater:b.sha(fs.readFileSync(path.join(base,'updater.cjs'))),oldLauncher:b.sha(fs.readFileSync(path.join(base,'start.cmd'))),...Object.fromEntries(Object.entries(items).map(([k,v])=>[k,b.sha(v)]))};manifest.signature=crypto.sign(null,canonical(manifest),pair.privateKey).toString('base64');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'integrated-companion-proof-')),sleep=ms=>new Promise(r=>setTimeout(r,ms));let child;
async function port(){const s=http.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p}
async function fixture(name){
 const root=path.join(tmp,name);fs.cpSync(base,root,{recursive:true,force:false,errorOnExist:true});const token=crypto.randomBytes(16).toString('hex'),confirm='INSTALL INTEGRATED OFFLINE '+token;fs.writeFileSync(path.join(root,'offline-bootstrap-fixture.json'),JSON.stringify({schema:1,token}));
 // Fixture explicitly models an already-selected exact legacy installation.
 const u=require(path.join(root,'updater.cjs')),files=u.unpack(old,{schema:1,channel:'stable',version:'1.4.2',bundle:'v1.4.2.json',sha256:manifest.oldBundle});
 const legacy=u.codeDir(root,'1.4.2');fs.mkdirSync(legacy,{recursive:true});for(const [n,v] of Object.entries(files))fs.writeFileSync(path.join(legacy,n),v);u.activate(root,'1.4.2');
 const env={PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'',TEMP:process.env.TEMP||os.tmpdir(),TMP:process.env.TMP||os.tmpdir(),RANKING_PORT:String(await port()),RANKING_OFFLINE_TEST:'1',RANKING_AUTO_UPDATE:'1',RANKING_BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:crypto.randomBytes(32).toString('hex')};
 if(process.platform==='win32')for(const k of ['ComSpec','WINDIR','USERPROFILE','LOCALAPPDATA','APPDATA','HOMEDRIVE','HOMEPATH','PATHEXT','ProgramFiles','ProgramFiles(x86)'])if(process.env[k])env[k]=process.env[k];
 return {root,confirm,env,manifest,items,key};
}
async function command(label,exe,args,{cwd,env,timeout=90000}){
 const p=spawn(exe,args,{cwd,env,windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',timedOut=false;
 p.stdout.on('data',s=>{out=(out+s.toString()).slice(-10000)});p.stderr.resume();p.stdin.end();
 const timer=setTimeout(()=>{timedOut=true;if(p.exitCode===null&&p.signalCode===null&&Number.isInteger(p.pid)){const k=spawn('taskkill.exe',['/PID',String(p.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});k.on('error',()=>p.kill())}},timeout);
 try{const status=await new Promise((r,j)=>{p.once('error',j);p.once('close',r)});console.log(label,'exit',status,'timeout',timedOut,'health marker',/INTEGRATED_FIXTURE_HEALTH/.test(out));assert.equal(timedOut,false);return out}finally{clearTimeout(timer)}
}
async function windowsSmoke(f){
 const env={...f.env,RANKING_AUTO_UPDATE:'0',RANKING_BOARD_ENABLED:'0',BOARD_HOME_LINK_SECRET:'',INTEGRATED_FIXTURE_ONESHOT:'1'};
 const stock=await command('Integrated Windows stock CMD','cmd.exe',['/d','/s','/c','call start.cmd <nul'],{cwd:f.root,env});assert.match(stock,/INTEGRATED_FIXTURE_HEALTH 1\.4\.4 BOARD DISABLED/);
 const start=fs.readFileSync(path.join(f.root,'start.cmd'),'utf8'),wrapper=start.replace('setlocal\r\n','setlocal DisableDelayedExpansion\r\n').replace('node supervisor.cjs',"powershell.exe -NoProfile -Command \"$env:BOARD_HOME_LINK_SECRET=[Environment]::GetEnvironmentVariable('BOARD_HOME_LINK_SECRET','User'); $env:RANKING_BOARD_ENABLED=[Environment]::GetEnvironmentVariable('RANKING_BOARD_ENABLED','User'); if($env:RANKING_BOARD_ENABLED -eq '1' -and $env:BOARD_HOME_LINK_SECRET -and $env:BOARD_HOME_LINK_SECRET.Length -ge 32){Write-Host '[BOARD] Configuration loaded.' -ForegroundColor Green}else{Write-Host '[BOARD] Configuration missing. Ranking will start normally.' -ForegroundColor Yellow}; & node.exe supervisor.cjs; exit $LASTEXITCODE\"");
 fs.writeFileSync(path.join(f.root,'start-board.cmd'),wrapper);
 const ps="$oldS=[Environment]::GetEnvironmentVariable('BOARD_HOME_LINK_SECRET','User'); $oldE=[Environment]::GetEnvironmentVariable('RANKING_BOARD_ENABLED','User'); try { [Environment]::SetEnvironmentVariable('BOARD_HOME_LINK_SECRET',$env:INTEGRATED_FIXTURE_SECRET,'User'); [Environment]::SetEnvironmentVariable('RANKING_BOARD_ENABLED','1','User'); & cmd.exe /d /s /c 'call start-board.cmd <nul'; $rc=$LASTEXITCODE } finally { [Environment]::SetEnvironmentVariable('BOARD_HOME_LINK_SECRET',$oldS,'User'); [Environment]::SetEnvironmentVariable('RANKING_BOARD_ENABLED',$oldE,'User') }; exit $rc";
 const board=await command('Integrated Windows board CMD','powershell.exe',['-NoProfile','-NonInteractive','-Command',ps],{cwd:f.root,env:{...env,INTEGRATED_FIXTURE_SECRET:f.env.BOARD_HOME_LINK_SECRET}});assert.match(board,/\[BOARD\] Configuration loaded\./);assert.match(board,/INTEGRATED_FIXTURE_HEALTH 1\.4\.4 BOARD READY/);
 console.log('Integrated original start.cmd and exact-semantic start-board.cmd hosted fixture passed');
}
function launch(f,env=f.env){return spawn(process.execPath,[path.join(f.root,'supervisor.cjs')],{cwd:f.root,env,stdio:['ignore','ignore','ignore','ipc']})}
function exit(p){return new Promise(r=>{if(p.exitCode!==null||p.signalCode!==null)return r(p.exitCode);p.once('exit',r)})}
function msg(p,kind,timeout=30000){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{cleanup();reject(Error(kind+' timeout'))},timeout);function cleanup(){clearTimeout(timer);p.off('message',on);p.off('exit',onExit)}function on(m){if(m?.kind===kind){cleanup();resolve(m)}}function onExit(){cleanup();reject(Error('companion exited before '+kind))}p.on('message',on);p.once('exit',onExit)})}
async function stop(p){if(!p)return;const done=exit(p);if(p.connected)p.send('stop',()=>{});await done}
function boardPackage(){const v=JSON.parse(source).files['live-stats.cjs'],a="const moduleBoard600=(()=>{const module={exports:{}};",i=v.indexOf(a),z=v.indexOf('\nreturn module.exports})();',i);assert.ok(i>=0&&z>i);const bytes=Buffer.from(v.slice(i+a.length,z)+'\n// integrated fixture revision two\n'),m={service:'board',abi:1,sequence:2,sha256:b.sha(bytes)};m.signature=crypto.sign(null,feedCanonical(m),boardPair.privateKey).toString('base64');return {manifest:m,bytes}}
function corePackage(){const j=JSON.parse(gated);j.version='1.4.4';for(const [k,v] of Object.entries(j.files))j.files[k]=v.replaceAll('1.4.3','1.4.4');const bytes=Buffer.from(JSON.stringify(j)+'\n'),m={service:'core',abi:1,sequence:2,from:'1.4.3',to:'1.4.4',sha256:b.sha(bytes)};m.signature=crypto.sign(null,feedCanonical(m),corePair.privateKey).toString('base64');return {manifest:m,bytes}}
function publish(f,service,pkg){const dir=path.join(f.root,'integrated-fixture-feed');b.atomic(path.join(dir,service==='board'?'board-v2.cjs':'core-v1.4.4.json'),pkg.bytes);b.atomic(path.join(dir,service+'-manifest.json'),Buffer.from(JSON.stringify(pkg.manifest)))}
function envelope(f,action,payload={}){const body=JSON.stringify({action,payload}),time=String(Date.now()),nonce=crypto.randomUUID();return {method:'POST',headers:{connection:'close','content-type':'application/json','x-board-time':time,'x-board-nonce':nonce,'x-board-signature':crypto.createHmac('sha256','kanachin:board-relay:v1:'+f.env.BOARD_HOME_LINK_SECRET).update(time+'\n'+nonce+'\n'+body).digest('hex')},body,signal:AbortSignal.timeout(8000)}}
async function call(f,a,p){const r=await fetch('http://127.0.0.1:'+f.env.RANKING_PORT+'/api/internal/board-v1',envelope(f,a,p));assert.equal(r.status,200);return r.json()}
async function expectSequence(f,n){const end=Date.now()+12000;while(Date.now()<end){try{const h=await call(f,'health');if(h.boardModule?.sequence===n&&h.boardModule.externalBoardOpen)return h.boardModule.testChildPid}catch{}await sleep(100)}throw Error('sequence timeout')}
async function health(f,version){const r=await fetch('http://127.0.0.1:'+f.env.RANKING_PORT+'/health?summary=1',{headers:{connection:'close'},signal:AbortSignal.timeout(10000)});assert.equal(r.status,200);assert.equal((await r.json()).mode,'hybrid-v'+version)}
(async()=>{
 try{
  const wrong=await fixture('wrong-active'),wu=require(path.join(wrong.root,'updater.cjs'));wu.activate(wrong.root,wu.BASE_VERSION);const wrongPointer=fs.readFileSync(path.join(wrong.root,'.updates','active.json'));await assert.rejects(install(wrong),/legacy active does not match/);assert.deepEqual(fs.readFileSync(path.join(wrong.root,'.updates','active.json')),wrongPointer);assert.equal(wu.readState(wrong.root),wu.BASE_VERSION);assert.equal(b.sha(fs.readFileSync(path.join(wrong.root,'supervisor.cjs'))),manifest.oldSupervisor);
  const bad=await fixture('failed');await assert.rejects(install({...bad,manifest:{...manifest,signature:'A'.repeat(86)+'=='}}));assert.equal(b.sha(fs.readFileSync(path.join(bad.root,'supervisor.cjs'))),manifest.oldSupervisor);
  const rollback=await install({...bad,failTrial:true});assert.equal(rollback.updated,false);assert.equal(rollback.version,'1.4.2');assert.equal(rollback.boardEnabled,true);assert.equal(b.sha(fs.readFileSync(path.join(bad.root,'supervisor.cjs'))),manifest.oldSupervisor);
  console.log('Integrated initial trial fault -> actual guarded legacy 1.4.2, original launcher not replaced');
  const interrupted=await fixture('interrupted');await assert.rejects(install({...interrupted,interruptAfterReplace:true}));assert.equal(b.sha(fs.readFileSync(path.join(interrupted.root,'supervisor.cjs'))),manifest.launcher);
  child=launch(interrupted);assert.notEqual(await exit(child),0);child=null;
  await recover({root:interrupted.root,confirm:interrupted.confirm,key,port:Number(interrupted.env.RANKING_PORT)});assert.equal(b.sha(fs.readFileSync(path.join(interrupted.root,'supervisor.cjs'))),manifest.oldSupervisor);
  console.log('Integrated interrupted atomic replacement refuses startup and restores exact old supervisor with idle journals');
  const good=await fixture('installed');const installed=await install(good);assert.equal(installed.updated,true);assert.equal(installed.version,'1.4.3');assert.equal(b.sha(fs.readFileSync(path.join(good.root,'supervisor.cjs'))),manifest.launcher);assert.equal(b.sha(fs.readFileSync(path.join(good.root,'start.cmd'))),manifest.oldLauncher);
  publish(good,'board',boardPackage());child=launch(good);const ready=await msg(child,'ready');assert.equal(ready.version,'1.4.3');assert.ok(ready.boardEnabled);await expectSequence(good,2);await health(good,'1.4.3');
  const actor='a'.repeat(64),bucket='b'.repeat(64);await call(good,'new',{actor,bucket,category:'talk',title:'Integrated fixture',body:'Preserved'});const queue=await call(good,'admin',{admin:true,action:'queue'}),post=queue.pending.find(x=>x.body==='Preserved');await call(good,'admin',{admin:true,action:'approve',id:post.id});
  // Prove real-clock interval without advancing a clock or changing the feed policy.
  const before=Date.now(),probe=msg(child,'fixture-cycle');child.send({kind:'fixture-cycle-now'});const checked=await probe;assert.equal(checked.corePid,ready.corePid);assert.ok(checked.next.board>=before+INTERVAL-60000);assert.ok(checked.next.core>=before&&checked.next.core<=before+POLICY.checkMs);
  const status=()=>fetch('http://127.0.0.1:'+good.env.RANKING_PORT+'/api/update-service-status').then(r=>r.json());
  assert.equal((await status()).core.activeVersion,'1.4.3');
  // New fixture process opens a fresh real-time feed cycle: no fake clock or production network.
  await stop(child);child=null;const activePointer=fs.readFileSync(path.join(good.root,'.updates','active.json'));publish(good,'core',corePackage());child=launch(good);const coreReady=await msg(child,'ready');assert.equal(coreReady.version,'1.4.3');
  const end=Date.now()+90000;let last;while(Date.now()<end){try{last=await status();if(last.core.activeVersion==='1.4.4'&&last.core.state==='running')break}catch{}await sleep(100)}
  assert.equal(last?.core?.activeVersion,'1.4.4');assert.equal(last.core.state,'running');await health(good,'1.4.4');await expectSequence(good,2);
  const cyclePromise=msg(child,'fixture-cycle',30000);child.send({kind:'fixture-cycle-now'});const cycle=await cyclePromise;assert.notEqual(cycle.corePid,coreReady.corePid);assert.equal(cycle.active,'1.4.4');assert.equal(last.board.activeSequence,2);assert.equal(last.board.externalOpen,true);
  assert.equal((await call(good,'thread',{id:post.thread_id,actor,bucket})).posts[0].body,'Preserved');assert.equal(require(path.join(good.root,'updater.cjs')).readState(good.root),'1.4.2');assert.deepEqual(fs.readFileSync(path.join(good.root,'.updates','active.json')),activePointer);
  console.log('Signed no-argument integrated companion: board-only update then core-only feed activation, post and legacy pointer preserved');
  await stop(child);child=launch(good,{...good.env,RANKING_AUTO_UPDATE:'0'});const again=await msg(child,'ready');assert.equal(again.version,'1.4.4');await health(good,'1.4.4');await expectSequence(good,2);
  const disabled=msg(child,'fixture-cycle');child.send({kind:'fixture-cycle-now'});assert.equal((await disabled).result.state,'disabled');await stop(child);child=null;
  const module=path.join(good.root,'.integrated-proof',names.coordinator),original=fs.readFileSync(module);fs.appendFileSync(module,'\n// tamper');child=launch(good);assert.notEqual(await exit(child),0);child=null;b.atomic(module,original);
  child=launch(good,{...good.env,RANKING_AUTO_UPDATE:'0',RANKING_BOARD_ENABLED:'0',BOARD_HOME_LINK_SECRET:''});const rankOnly=await msg(child,'ready');assert.equal(rankOnly.boardEnabled,false);await health(good,'1.4.4');await stop(child);child=null;
  console.log('Durable accepted core startup, auto-update OFF, tampered signed module refusal, missing board configuration rank-only passed');
  if(process.platform==='win32'&&process.env.GITHUB_ACTIONS==='true'&&process.env.RUNNER_ENVIRONMENT==='github-hosted')await windowsSmoke(good);
 }finally{try{await stop(child)}finally{await sleep(1000);fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:250})}}
})().catch(e=>{console.error(e);process.exitCode=1});
