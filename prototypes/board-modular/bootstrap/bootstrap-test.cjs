'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict'),http=require('node:http'),{spawn}=require('node:child_process'),{DatabaseSync}=require('node:sqlite'),b=require('./bootstrap.cjs');
process.env.RANKING_OFFLINE_TEST='1';
const base=path.resolve(process.argv[2]),old=fs.readFileSync(process.argv[3]),derived=fs.readFileSync(process.argv[4]),guard=fs.readFileSync(process.argv[5]);
const pubPair=crypto.generateKeyPairSync('ed25519'),pub=pubPair.publicKey.export({type:'spki',format:'pem'}),boardKey=crypto.generateKeyPairSync('ed25519').publicKey.export({type:'spki',format:'pem'});
const items={oldBundle:old,newBundle:derived,supervisor:fs.readFileSync(path.join(__dirname,'supervisor.cjs')),helper:fs.readFileSync(path.join(__dirname,'bootstrap.cjs')),guard};
const manifest={schema:1,version:'1.4.3-offline-bootstrap',sequence:1,oldSupervisor:b.sha(fs.readFileSync(path.join(base,'supervisor.cjs'))),...Object.fromEntries(Object.entries(items).map(([k,v])=>[k,b.sha(v)]))};
manifest.signature=crypto.sign(null,b.fingerprint(manifest),pubPair.privateKey).toString('base64');
const original=manifest.oldSupervisor,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'board-bootstrap-fixture-'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),fixtures=[];
const coreManifest={service:'core',sequence:1,from:'1.4.2',to:'1.4.3',sha256:b.sha(derived)};coreManifest.signature=crypto.sign(null,b.coreSigning(coreManifest),pubPair.privateKey).toString('base64');
async function port(){const s=http.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const x=s.address().port;await new Promise(r=>s.close(r));return x}
async function fixture(name){
 const root=path.join(tmp,name);fs.cpSync(base,root,{recursive:true,force:false,errorOnExist:true});const token=crypto.randomBytes(16).toString('hex'),confirm='INSTALL OFFLINE '+token;
 fs.writeFileSync(path.join(root,'offline-bootstrap-fixture.json'),JSON.stringify({schema:1,token}));
 const incoming=path.join(root,'incoming');fs.mkdirSync(incoming);
 const env={PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'',TEMP:process.env.TEMP||os.tmpdir(),TMP:process.env.TMP||os.tmpdir(),RANKING_PORT:String(await port()),RANKING_OFFLINE_TEST:'1',RANKING_AUTO_UPDATE:'0',RANKING_BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:crypto.randomBytes(32).toString('hex'),BOARD_TEST_MODULE_PUBLIC_KEY:boardKey,BOARD_TEST_MODULE_PACKAGE_DIR:incoming,BOOTSTRAP_TEST_PUBLIC_KEY:pub};
 if(process.platform==='win32')for(const key of ['ComSpec','WINDIR','USERPROFILE','LOCALAPPDATA','APPDATA','HOMEDRIVE','HOMEPATH','PATHEXT','ProgramFiles','ProgramFiles(x86)'])if(process.env[key])env[key]=process.env[key];
 const fixture={root,confirm,env,manifest,items,key:pub};fixtures.push(fixture);return fixture;
}
function state(root){const d=b.db(root);try{return b.read(d)}finally{d.close()}}
function launch(f){return spawn(process.execPath,[path.join(f.root,'supervisor.cjs'),f.root,f.confirm,'installed'],{cwd:f.root,env:f.env,stdio:['ignore','ignore','ignore','ipc']})}
function ready(p){return new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('ready timeout')),15000);p.on('message',m=>{if(m?.kind==='ready'){clearTimeout(t);resolve(m)}});p.once('exit',()=>{clearTimeout(t);reject(Error('exited before health'))})})}
async function command(label,exe,args,{cwd,env,timeout=90000}){
 const child=spawn(exe,args,{cwd,env,windowsHide:true,stdio:['pipe','pipe','pipe']});let stdout='',stderr='',timedOut=false;
 child.stdout.on('data',s=>{stdout=(stdout+s.toString()).slice(-12000)});child.stderr.on('data',s=>{stderr=(stderr+s.toString()).slice(-12000)});child.stdin.end();
 const timer=setTimeout(()=>{timedOut=true;if(child.exitCode===null&&child.signalCode===null){
  if(process.platform==='win32'&&Number.isInteger(child.pid)){const k=spawn('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});k.on('error',()=>child.kill())}
  else child.kill('SIGKILL');
 }},timeout);
 try{
  const result=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',(status,signal)=>resolve({status,signal,stdout,stderr,timedOut}))});
  console.log(label,'exit',result.status,'timeout',result.timedOut,'health marker',/BOOTSTRAP_FIXTURE_HEALTH/.test(result.stdout),'board config marker',/Configuration loaded/.test(result.stdout));
  if(timedOut)throw Error(label+' timed out; fixture process tree termination requested');
  return result;
 }finally{clearTimeout(timer)}
}
async function windowsLauncherSmoke(f,env){
 const plain=await command('Windows stock launcher','cmd.exe',['/d','/s','/c','call start.cmd <nul'],{cwd:f.root,env});
 assert.match(plain.stdout||'',/BOOTSTRAP_FIXTURE_HEALTH 1\.4\.3 BOARD DISABLED CORE_AUTO_UPDATE DISABLED/);assert.equal(state(f.root).run,'idle');
 // Recreate the delivered wrapper from the stock CMD and its exact no-argument
 // PowerShell launch semantics, using only ephemeral runner-local fixture values.
 const start=fs.readFileSync(path.join(f.root,'start.cmd'),'utf8');
 const board=start.replace('setlocal\r\n','setlocal DisableDelayedExpansion\r\n').replace('node supervisor.cjs',"powershell.exe -NoProfile -Command \"$env:BOARD_HOME_LINK_SECRET=[Environment]::GetEnvironmentVariable('BOARD_HOME_LINK_SECRET','User'); $env:RANKING_BOARD_ENABLED=[Environment]::GetEnvironmentVariable('RANKING_BOARD_ENABLED','User'); if($env:RANKING_BOARD_ENABLED -eq '1' -and $env:BOARD_HOME_LINK_SECRET -and $env:BOARD_HOME_LINK_SECRET.Length -ge 32){Write-Host '[BOARD] Configuration loaded.' -ForegroundColor Green}else{Write-Host '[BOARD] Configuration missing. Ranking will start normally.' -ForegroundColor Yellow}; & node.exe supervisor.cjs; exit $LASTEXITCODE\"");
 fs.writeFileSync(path.join(f.root,'start-board.cmd'),board);
 const ps="$oldS=[Environment]::GetEnvironmentVariable('BOARD_HOME_LINK_SECRET','User'); $oldE=[Environment]::GetEnvironmentVariable('RANKING_BOARD_ENABLED','User'); try { [Environment]::SetEnvironmentVariable('BOARD_HOME_LINK_SECRET',$env:BOOTSTRAP_FIXTURE_BOARD_SECRET,'User'); [Environment]::SetEnvironmentVariable('RANKING_BOARD_ENABLED','1','User'); & cmd.exe /d /s /c 'call start-board.cmd <nul'; $rc=$LASTEXITCODE } finally { [Environment]::SetEnvironmentVariable('BOARD_HOME_LINK_SECRET',$oldS,'User'); [Environment]::SetEnvironmentVariable('RANKING_BOARD_ENABLED',$oldE,'User') }; exit $rc";
 const actual=await command('Windows board launcher','powershell.exe',['-NoProfile','-NonInteractive','-Command',ps],{cwd:f.root,env:{...env,BOOTSTRAP_FIXTURE_BOARD_SECRET:f.env.BOARD_HOME_LINK_SECRET}});
 assert.match(actual.stdout||'',/\[BOARD\] Configuration loaded\./);assert.match(actual.stdout||'',/BOOTSTRAP_FIXTURE_HEALTH 1\.4\.3 BOARD READY CORE_AUTO_UPDATE DISABLED/);assert.equal(state(f.root).run,'idle');
 console.log('Windows original start.cmd and exact-semantic start-board.cmd fixture passed.');
}
function exit(p){return new Promise(r=>{if(p.exitCode!==null||p.signalCode!==null)return r(p.exitCode);p.once('exit',r)})}
async function stop(p){const done=exit(p);p.send('stop',()=>{});await done;}
(async()=>{
 let primary;
 try{
  const bad=await fixture('failed');
  await assert.rejects(b.installFixture({...bad,confirm:'WRONG'}));assert.equal(b.sha(fs.readFileSync(path.join(bad.root,'supervisor.cjs'))),original);
  const forged={...manifest,signature:'A'.repeat(86)+'=='};await assert.rejects(b.installFixture({...bad,manifest:forged}));assert.equal(b.sha(fs.readFileSync(path.join(bad.root,'supervisor.cjs'))),original);
  const changed={...items,supervisor:Buffer.concat([items.supervisor,Buffer.from('// tamper')])};await assert.rejects(b.installFixture({...bad,items:changed}));
  b.stageBundle(bad.root,'1.4.2',old);const updater=require(path.join(bad.root,'updater.cjs'));updater.activate(bad.root,'1.4.2');
  const staged=await b.prepareFixtureCore({root:bad.root,confirm:bad.confirm,key:pub,port:Number(bad.env.RANKING_PORT),manifest:coreManifest,raw:derived});assert.deepEqual(staged,{prepared:'1.4.3',active:'1.4.2',calls:2});
  const fallback=await b.installFixture({...bad,failTrial:true});assert.equal(fallback.updated,false);assert.equal(fallback.version,'1.4.2');assert.equal(fallback.boardEnabled,true);assert.equal(state(bad.root).install,'rollback');assert.equal(state(bad.root).run,'idle');assert.equal(b.sha(fs.readFileSync(path.join(bad.root,'supervisor.cjs'))),original);
  console.log('Actual candidate board health failure -> guarded exact old 1.4.2 startup, no replacement.');
  const crashed=await fixture('interrupted');
  await assert.rejects(b.installFixture({...crashed,interruptBeforeReplace:true}));assert.equal(state(crashed.root).install,'ready-to-replace');assert.equal(state(crashed.root).run,'idle');assert.equal(b.sha(fs.readFileSync(path.join(crashed.root,'supervisor.cjs'))),original);
  b.atomic(path.join(crashed.root,'supervisor.cjs'),items.supervisor); // emulate interruption after rename, before journal commit
  const interruptedStart=launch(crashed);assert.notEqual(await exit(interruptedStart),0);
  await b.recoverFixture({root:crashed.root,confirm:crashed.confirm,key:pub,port:Number(crashed.env.RANKING_PORT)});assert.equal(state(crashed.root).install,'recovered');assert.equal(b.sha(fs.readFileSync(path.join(crashed.root,'supervisor.cjs'))),original);
  console.log('Interrupted replacement journal + exact old backup recovered.');
  const good=await fixture('success'),result=await b.installFixture(good);assert.equal(result.updated,true);assert.equal(result.version,'1.4.3');assert.equal(state(good.root).install,'installed');assert.equal(state(good.root).run,'idle');
  assert.equal(b.sha(fs.readFileSync(path.join(good.root,'supervisor.cjs'))),manifest.supervisor);assert.equal(b.sha(fs.readFileSync(path.join(good.root,'.bootstrap-test','legacy-supervisor.cjs.bak'))),original);
  let supervisor=launch(good),r=await ready(supervisor);assert.equal(r.version,'1.4.3');assert.equal(state(good.root).run,'running');
  const health=await fetch('http://127.0.0.1:'+good.env.RANKING_PORT+'/health?summary=1').then(x=>x.json());assert.equal(health.mode,'hybrid-v1.4.3');assert.equal(r.automaticCoreUpdate,false);
  await assert.rejects(b.prepareFixtureCore({root:good.root,confirm:good.confirm,key:pub,port:Number(good.env.RANKING_PORT),manifest:coreManifest,raw:derived}));
  await stop(supervisor);assert.equal(state(good.root).run,'idle');
  console.log('Signed atomic fixture replacement + actual installed companion startup/stop successful.');
  const noArgEnv={...good.env,BOOTSTRAP_FIXTURE_ONESHOT:'1',BOOTSTRAP_TEST_PUBLIC_KEY:'',RANKING_BOARD_ENABLED:'0',BOARD_HOME_LINK_SECRET:''};
  const direct=await command('No-argument companion',process.execPath,[path.join(good.root,'supervisor.cjs')],{cwd:good.root,env:noArgEnv,timeout:30000});assert.equal(direct.status,0,direct.stderr);assert.match(direct.stdout,/BOOTSTRAP_FIXTURE_HEALTH 1\.4\.3 BOARD DISABLED CORE_AUTO_UPDATE DISABLED/);
  assert.equal(state(good.root).run,'idle');
  if(process.platform==='win32'&&process.env.GITHUB_ACTIONS==='true'&&process.env.RUNNER_ENVIRONMENT==='github-hosted')await windowsLauncherSmoke(good,noArgEnv);
  console.log('No-argument launcher, board disabled fallback, original updater prepare-only and running-core maintenance rejection passed.');
  supervisor=launch(good);await ready(supervisor);const dirty=state(good.root);assert.equal(dirty.run,'running');assert.ok(Number.isInteger(dirty.pid));
  const oldExit=exit(supervisor);supervisor.kill('SIGKILL');await oldExit;
  const another=launch(good);assert.notEqual(await exit(another),0);assert.equal(state(good.root).run,'running');
  // Cleanup ONLY the exact child PID recorded by this disposable fixture run.
  try{process.kill(dirty.pid,'SIGKILL')}catch(e){if(e.code!=='ESRCH')throw e}
  for(let i=0;i<50&&!(await b.free(Number(good.env.RANKING_PORT)));i++)await sleep(100);
  assert.equal(await b.free(Number(good.env.RANKING_PORT)),true);
  // Dirty journal remains blocked even if TCP port is free; no guessed recovery.
  const blocked=launch(good);assert.notEqual(await exit(blocked),0);assert.equal(state(good.root).run,'running');
  await sleep(600);
  console.log('Companion crash/orphan journal refuses all automatic re-launch, even after fixture port is free.');
 }catch(e){primary=e;console.error('PRIMARY FIXTURE FAILURE',e);throw e}finally{
  // Clean only active core PIDs recorded by our own disposable fixture journals.
  if(primary)for(const f of fixtures){try{const x=state(f.root);if(x.run!=='idle'&&Number.isInteger(x.pid)&&!(await b.free(Number(f.env.RANKING_PORT)))){try{process.kill(x.pid,'SIGKILL')}catch(e){if(e.code!=='ESRCH')throw e}}}catch{}}
  await sleep(1000);try{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:12,retryDelay:300})}catch(e){console.error('FIXTURE CLEANUP FAILURE',e.code);if(!primary)throw e}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
