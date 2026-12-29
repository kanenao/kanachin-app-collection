'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict'),http=require('node:http'),{spawn}=require('node:child_process'),{DatabaseSync}=require('node:sqlite'),b=require('./bootstrap.cjs');
process.env.RANKING_OFFLINE_TEST='1';
const base=path.resolve(process.argv[2]),old=fs.readFileSync(process.argv[3]),derived=fs.readFileSync(process.argv[4]),guard=fs.readFileSync(process.argv[5]);
const pubPair=crypto.generateKeyPairSync('ed25519'),pub=pubPair.publicKey.export({type:'spki',format:'pem'}),boardKey=crypto.generateKeyPairSync('ed25519').publicKey.export({type:'spki',format:'pem'});
const items={oldBundle:old,newBundle:derived,supervisor:fs.readFileSync(path.join(__dirname,'supervisor.cjs')),helper:fs.readFileSync(path.join(__dirname,'bootstrap.cjs')),guard};
const manifest={schema:1,version:'1.4.3-offline-bootstrap',sequence:1,oldSupervisor:b.sha(fs.readFileSync(path.join(base,'supervisor.cjs'))),...Object.fromEntries(Object.entries(items).map(([k,v])=>[k,b.sha(v)]))};
manifest.signature=crypto.sign(null,b.fingerprint(manifest),pubPair.privateKey).toString('base64');
const original=manifest.oldSupervisor,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'board-bootstrap-fixture-'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function port(){const s=http.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const x=s.address().port;await new Promise(r=>s.close(r));return x}
async function fixture(name){
 const root=path.join(tmp,name);fs.cpSync(base,root,{recursive:true,force:false,errorOnExist:true});const token=crypto.randomBytes(16).toString('hex'),confirm='INSTALL OFFLINE '+token;
 fs.writeFileSync(path.join(root,'offline-bootstrap-fixture.json'),JSON.stringify({schema:1,token}));
 const incoming=path.join(root,'incoming');fs.mkdirSync(incoming);
 const env={PATH:process.env.PATH||'',SystemRoot:process.env.SystemRoot||'',TEMP:process.env.TEMP||os.tmpdir(),TMP:process.env.TMP||os.tmpdir(),RANKING_PORT:String(await port()),RANKING_OFFLINE_TEST:'1',RANKING_AUTO_UPDATE:'0',RANKING_BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:crypto.randomBytes(32).toString('hex'),BOARD_TEST_MODULE_PUBLIC_KEY:boardKey,BOARD_TEST_MODULE_PACKAGE_DIR:incoming,BOOTSTRAP_TEST_PUBLIC_KEY:pub};
 return {root,confirm,env,manifest,items,key:pub};
}
function state(root){const d=b.db(root);try{return b.read(d)}finally{d.close()}}
function launch(f){return spawn(process.execPath,[path.join(f.root,'supervisor.cjs'),f.root,f.confirm,'installed'],{cwd:f.root,env:f.env,stdio:['ignore','ignore','ignore','ipc']})}
function ready(p){return new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('ready timeout')),15000);p.on('message',m=>{if(m?.kind==='ready'){clearTimeout(t);resolve(m)}});p.once('exit',()=>{clearTimeout(t);reject(Error('exited before health'))})})}
function exit(p){return new Promise(r=>{if(p.exitCode!==null||p.signalCode!==null)return r(p.exitCode);p.once('exit',r)})}
async function stop(p){const done=exit(p);p.send('stop',()=>{});await done;}
(async()=>{
 try{
  const bad=await fixture('failed');
  await assert.rejects(b.installFixture({...bad,confirm:'WRONG'}));assert.equal(b.sha(fs.readFileSync(path.join(bad.root,'supervisor.cjs'))),original);
  const forged={...manifest,signature:'A'.repeat(86)+'=='};await assert.rejects(b.installFixture({...bad,manifest:forged}));assert.equal(b.sha(fs.readFileSync(path.join(bad.root,'supervisor.cjs'))),original);
  const changed={...items,supervisor:Buffer.concat([items.supervisor,Buffer.from('// tamper')])};await assert.rejects(b.installFixture({...bad,items:changed}));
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
  const health=await fetch('http://127.0.0.1:'+good.env.RANKING_PORT+'/health?summary=1').then(x=>x.json());assert.equal(health.mode,'hybrid-v1.4.3');
  await stop(supervisor);assert.equal(state(good.root).run,'idle');
  console.log('Signed atomic fixture replacement + actual installed companion startup/stop successful.');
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
 }finally{await sleep(500);fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
})().catch(e=>{console.error(e);process.exitCode=1});
