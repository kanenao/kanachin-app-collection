'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),net=require('node:net'),{spawn,execFileSync}=require('node:child_process');
const dir=path.resolve(process.argv[2]||'.'),orig=path.join(dir,'supervisor-original.cjs'),up=path.join(dir,'updater-original.cjs'),builder=path.join(dir,'build-supervisor-920.cjs'),gate=path.join(dir,'committed-gate-920.cjs'),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.equal(hash(orig),'132b1717144203d9aea8eaf26bfbe1aa4bb36244711c1828e9d1f26a999dafe0');
assert.equal(hash(up),'d83a4ac5a267258814cd6c2ad58174695a10672555b1821b57266845ae426393');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),root=fs.mkdtempSync(path.join(os.tmpdir(),'ranking-engine-recovery-fixture-')),state=path.join(root,'.updates','active.json'),engine=path.join(root,'supervisor.cjs'),events=path.join(root,'fixture-events.jsonl'),backup=path.join(root,'supervisor.backup.fixture'),candidate=path.join(root,'supervisor.candidate.fixture'),db=path.join(root,'data','sentinel.fixture');let manager=null,port=0,log='';
async function wait(fn,ms=18000){let e;const end=Date.now()+ms;while(Date.now()<end){try{if(await fn())return}catch(x){e=x;}await sleep(100);}throw Error('fixture timeout '+String(e?.message||'condition')+' '+log.slice(-600));}
function rows(){return fs.existsSync(events)?fs.readFileSync(events,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];}
function appendCount(v,k){return rows().filter(r=>r.version===v&&r.kind===k).length;}
function active(){return JSON.parse(fs.readFileSync(state,'utf8')).version;}
function request(p){return fetch('http://127.0.0.1:'+port+p,{signal:AbortSignal.timeout(600),redirect:'error'}).then(r=>r.json());}
async function health(v){return (await request('/health')).mode==='hybrid-v'+v;}
async function launch(v,writable){assert.equal(manager,null);const env={};for(const k of ['PATH','HOME','USERPROFILE','SystemRoot','SYSTEMROOT','COMSPEC','TEMP','TMP','TMPDIR','LANG'])if(process.env[k])env[k]=process.env[k];
 Object.assign(env,{RANKING_PORT:String(port),RANKING_DATA_DIR:path.join(root,'data'),RANKING_AUTO_UPDATE:'0',RANKING_OFFLINE_TEST:'0'});
 const prior=appendCount(v,'bound');log='';manager=spawn(process.execPath,[engine],{cwd:root,env,stdio:['ignore','pipe','pipe']});manager.stdout.on('data',x=>log+=x);manager.stderr.on('data',x=>log+=x);
 await wait(async()=>appendCount(v,'bound')===prior+1&&await health(v));if(writable)await wait(async()=>(await request('/probe')).writer===true);else{await sleep(800);assert.equal((await request('/probe')).writer,false);}assert.equal((await request('/probe')).version,v);
}
async function stop(){if(!manager)return;const p=manager;manager=null;const done=new Promise(r=>p.once('exit',r));p.kill('SIGTERM');await Promise.race([done,sleep(7000)]);assert.notEqual(p.exitCode===null&&p.signalCode===null,true,'manager still running; no replacement allowed');await wait(async()=>{try{await request('/health');return false}catch{return true;}});}
function replaceStopped(src,sha){assert.equal(manager,null);assert.equal(hash(src),sha);const staged=engine+'.review-tmp';fs.copyFileSync(src,staged,fs.constants.COPYFILE_EXCL);assert.equal(hash(staged),sha);fs.renameSync(staged,engine);assert.equal(hash(engine),sha);}
(async()=>{try{
 const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));port=s.address().port;await new Promise(r=>s.close(r));fs.mkdirSync(path.dirname(db),{recursive:true});fs.writeFileSync(db,'fictional durable data keeps exact bytes');const dataHash=hash(db);fs.copyFileSync(up,path.join(root,'updater.cjs'));fs.copyFileSync(orig,engine);fs.copyFileSync(orig,backup);fs.copyFileSync(gate,path.join(root,'committed-gate-920.cjs'));execFileSync(process.execPath,[builder,orig,candidate],{stdio:'inherit'});const candidateHash=hash(candidate),u=require(path.join(root,'updater.cjs'));
 for(const v of ['1.4.6','1.4.8']){const d=u.codeDir(root,v);fs.mkdirSync(d,{recursive:true});const body=`
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),version=${JSON.stringify(v)},events=path.join(root,'fixture-events.jsonl');
const record=(kind,writer)=>fs.appendFileSync(events,JSON.stringify({kind,version,writer,pid:process.pid})+'\\n');
const gate=require('../../committed-gate-920.cjs').makeLiveCapabilityGate920({version,codeDir:__dirname,onDrain:()=>record('drain',false)});
const server=http.createServer((req,res)=>res.end(JSON.stringify({server:'LIVE Ranking Server',mode:'hybrid-v'+version,version,writer:gate.committedWriter()})));
if (version==='1.4.6') { /* synthetic old backend doesn't announce capabilities */ }
server.listen(Number(process.env.RANKING_PORT),'127.0.0.1',()=>{record('bound',gate.committedWriter());if(version==='1.4.8')gate.announceBoundListener();});
let ending=false;function finish(){if(ending)return;ending=true;gate.revoke();server.close(()=>process.exit(0));}
process.on('message',m=>{if(m?.kind==='ranking-capability-commit-920')record('commit',gate.committedWriter());if(m==='ranking-shutdown')finish();});process.on('disconnect',finish);process.once('SIGTERM',finish);
`;fs.writeFileSync(path.join(d,'server.cjs'),body);}
 u.activate(root,'1.4.6');await launch('1.4.6',false);await stop();assert.equal(active(),'1.4.6');assert.equal(hash(db),dataHash);
 replaceStopped(candidate,candidateHash);await launch('1.4.6',false);await stop();assert.equal(active(),'1.4.6');assert.equal(hash(db),dataHash);
 // #919 independently verifies real trial-update/failed rollback prior to active pointer.
 // Here emulate the already approved/committed pointer using the original updater, no downloads.
 u.activate(root,'1.4.8');await launch('1.4.8',true);assert.ok(rows().some(x=>x.kind==='commit'&&x.version==='1.4.8'&&x.writer));await stop();assert.ok(rows().some(x=>x.kind==='drain'&&x.version==='1.4.8'));assert.equal(hash(db),dataHash);
 replaceStopped(backup,hash(orig));const before=appendCount('1.4.8','commit');await launch('1.4.8',false);assert.equal(appendCount('1.4.8','commit'),before);await stop();assert.equal(active(),'1.4.8');
 u.activate(root,'1.4.6');await launch('1.4.6',false);await stop();assert.equal(active(),'1.4.6');assert.equal(hash(engine),hash(orig));assert.equal(hash(path.join(root,'updater.cjs')),hash(up));assert.equal(hash(db),dataHash);
 console.log('Exact old engine rollback isolated fixture PASS: original/candidate/original; no writer with legacy engine or old core; shutdown and port release before every replacement; original pointer/updater and synthetic data unchanged');
 }finally{await stop();fs.rmSync(root,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});
