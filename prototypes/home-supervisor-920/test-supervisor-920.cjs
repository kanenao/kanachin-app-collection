'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(fn,ms=35000){const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await sleep(100)}throw Error('fixture timeout')}
async function port(){const server=net.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const p=server.address().port;await new Promise(r=>server.close(r));return p;}
async function run(fail){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ranking-lease-fixture-')),events=path.join(root,'events.jsonl'),p=await port();
 fs.copyFileSync(path.resolve('supervisor-candidate.cjs'),path.join(root,'supervisor.cjs'));fs.copyFileSync(path.resolve('updater-original.cjs'),path.join(root,'updater-real.cjs'));fs.copyFileSync(path.resolve('committed-gate-920.cjs'),path.join(root,'committed-gate-920.cjs'));
 fs.writeFileSync(path.join(root,'updater.cjs'),"const u=require('./updater-real.cjs');module.exports={...u,latest:async()=>({version:'1.4.8'}),prepare:async()=> '1.4.8'};\n");
 const state=path.join(root,'.updates','active.json');fs.mkdirSync(path.dirname(state),{recursive:true});fs.writeFileSync(state,JSON.stringify({version:'1.4.6'}));
 for(const v of ['1.4.6','1.4.8']){
  const d=path.join(root,'.updates','v'+v);fs.mkdirSync(d,{recursive:true});const body=`
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const version=${JSON.stringify(v)},root=path.resolve(__dirname,'../..'),active=path.join(root,'.updates','active.json'),log=path.join(root,'events.jsonl');
const state=()=>JSON.parse(fs.readFileSync(active,'utf8')).version;
function record(kind,grant){fs.appendFileSync(log,JSON.stringify({kind,version,active:state(),grant,pid:process.pid})+'\\n')}
const gate=require('../../committed-gate-920.cjs').makeLiveCapabilityGate920({version,codeDir:__dirname,onDrain:()=>record('drain',false)});
const server=http.createServer((req,res)=>res.end(JSON.stringify({server:'LIVE Ranking Server',mode:${JSON.stringify(fail&&v==='1.4.8'?'hybrid-invalid':'hybrid-v'+v)}})));
server.listen(Number(process.env.RANKING_PORT),'127.0.0.1',()=>{record('pre-ready',gate.committedWriter());gate.announceBoundListener();});
process.on('message',m=>{if(m?.kind==='ranking-capability-commit-920')record('grant',gate.committedWriter());if(m==='ranking-shutdown'){gate.revoke();server.close(()=>process.exit(0));}});
process.once('SIGTERM',()=>{gate.revoke();server.close(()=>process.exit(0));});
`;fs.writeFileSync(path.join(d,'server.cjs'),body);
 }
 const child=spawn(process.execPath,[path.join(root,'supervisor.cjs')],{cwd:root,env:{...process.env,RANKING_PORT:String(p),RANKING_DATA_DIR:path.join(root,'data'),RANKING_AUTO_UPDATE:'1',RANKING_OFFLINE_TEST:'0'},stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',c=>log+=c);child.stderr.on('data',c=>log+=c);
 const rows=()=>fs.existsSync(events)?fs.readFileSync(events,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
 try{
  await wait(()=>rows().some(r=>r.version==='1.4.6'&&r.kind==='grant'&&r.grant));await wait(()=>rows().some(r=>r.version==='1.4.8'&&r.kind==='pre-ready'));assert.ok(rows().filter(r=>r.kind==='pre-ready').every(r=>r.grant===false));
  if(fail){await wait(()=>log.includes('rolling back')&&rows().filter(r=>r.version==='1.4.6'&&r.kind==='grant'&&r.grant).length>=2,35000);assert.equal(JSON.parse(fs.readFileSync(state)).version,'1.4.6');assert.equal(rows().filter(r=>r.version==='1.4.8'&&r.kind==='grant').length,0);}
  else{await wait(()=>rows().some(r=>r.version==='1.4.8'&&r.kind==='grant'&&r.grant));assert.equal(JSON.parse(fs.readFileSync(state)).version,'1.4.8');assert.ok(rows().filter(r=>r.kind==='grant').every(r=>r.active===r.version&&r.grant));}
  assert.ok(rows().some(r=>r.version==='1.4.6'&&r.kind==='drain'));console.log('Exact engine lease fixture PASS',fail?'failed trial rolled back with no grant':'healthy committed trial granted after active state');
 }finally{child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(6000)]);if(child.exitCode===null)child.kill();fs.rmSync(root,{recursive:true,force:true});}
}
(async()=>{await run(false);await run(true)})().catch(e=>{console.error(e);process.exitCode=1});
