'use strict';
// Offline companion supervisor. No production launch, network update, or PC install.
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
let rootArg=process.argv[2],confirm=process.argv[3],kind=process.argv[4],trustedKey=process.env.BOOTSTRAP_TEST_PUBLIC_KEY;
if(process.env.RANKING_OFFLINE_TEST!=='1')throw Error('offline fixture only');
if(process.argv.length===2){
 rootArg=__dirname;kind='installed';
 const dir=path.join(rootArg,'.bootstrap-test'),cfgFile=path.join(dir,'launch.json'),keyFile=path.join(dir,'trusted-public.pem');
 if(!fs.lstatSync(dir).isDirectory()||!fs.lstatSync(cfgFile).isFile()||!fs.lstatSync(keyFile).isFile())throw Error('invalid fixture configuration');
 const cfg=JSON.parse(fs.readFileSync(cfgFile,'utf8')),keyBytes=fs.readFileSync(keyFile);
 if(cfg.schema!==1||crypto.createHash('sha256').update(keyBytes).digest('hex')!==cfg.keySha256)throw Error('fixture key mismatch');
 confirm='INSTALL OFFLINE '+cfg.token;trustedKey=keyBytes.toString('utf8');
}
if(!rootArg||!['trial','installed'].includes(kind))throw Error('offline fixture only');
const root=fs.realpathSync(rootArg),b=require(path.join(root,'.bootstrap-test','bootstrap.cjs'));
b.fixture(root,confirm);
const p=b.loadPackage(root,trustedKey);
if(b.sha(fs.readFileSync(__filename))!==p.manifest.supervisor)throw Error('companion mismatch');
const {launchLegacyGuarded}=require(path.join(p.dir,'guard.cjs'));
const data=path.join(root,'data-fixture'),port=Number(process.env.RANKING_PORT),url='http://127.0.0.1:'+port;
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('fixture config');
const requestedBoard=process.env.RANKING_BOARD_ENABLED==='1'&&typeof process.env.BOARD_HOME_LINK_SECRET==='string'&&process.env.BOARD_HOME_LINK_SECRET.length>=32;
if(!requestedBoard){process.env.RANKING_BOARD_ENABLED='0';delete process.env.BOARD_HOME_LINK_SECRET;}
const lease=b.lock(root,'supervisor-lock.sqlite'),d=b.db(root);
let child=null,stopping=false,done=false,unexpected=false;
function send(m){if(process.connected)process.send(m)}
function envelope(){
 const body=JSON.stringify({action:'health',payload:{}}),time=String(Date.now()),nonce=crypto.randomUUID(),sig=crypto.createHmac('sha256','kanachin:board-relay:v1:'+process.env.BOARD_HOME_LINK_SECRET).update(time+'\n'+nonce+'\n'+body).digest('hex');
 return {method:'POST',headers:{'content-type':'application/json','x-board-time':time,'x-board-nonce':nonce,'x-board-signature':sig},body,signal:AbortSignal.timeout(1500)};
}
function verifyCore(version,bytes){
 const u=require(path.join(root,'updater.cjs')),files=u.unpack(bytes,{schema:1,channel:'stable',version,bundle:'v'+version+'.json',sha256:b.sha(bytes)}),dir=path.join(root,'.updates','v'+version);
 for(const [f,s] of Object.entries(files)){const file=path.join(dir,f);if(!fs.lstatSync(file).isFile()||!fs.readFileSync(file).equals(Buffer.from(s)))throw Error('core mismatch')}
 return path.join(dir,'server.cjs');
}
async function start(version,modular){
 if(child||stopping||b.read(d).run!=='idle'||!(await b.free(port)))throw Error('core ownership uncertain');
 const file=verifyCore(version,modular?p.items.newBundle:p.items.oldBundle);
 b.transition(d,'run','starting',version);
 const env={...process.env,RANKING_DATA_DIR:data,RANKING_PORT:String(port),RANKING_OFFLINE_TEST:'1',RANKING_AUTO_UPDATE:'0',RANKING_BOARD_MODULAR_STAGE_TEST:modular?'1':'0'};
 // Test-injected candidate board capability failure while ordinary core starts.
 if(modular&&kind==='trial'&&process.env.BOOTSTRAP_TRIAL_FAILURE==='1')delete env.BOARD_TEST_MODULE_PUBLIC_KEY;
 const spawnCore=e=>spawn(process.execPath,[file],{cwd:root,env:e,stdio:['ignore','ignore','ignore','ipc']});
 const guarded=modular?{child:spawnCore(env),boardEnabled:env.RANKING_BOARD_ENABLED==='1'}:launchLegacyGuarded({data,env,spawn:spawnCore});
 const c=guarded.child;child=c;let ready=false,exited=false,spawnError=false;
 c.once('error',()=>{spawnError=true});
 c.once('exit',()=>{exited=true;if(ready&&!stopping&&child===c){unexpected=true;b.transition(d,'run','quarantined',version,c.pid||null)}});
 const until=Date.now()+7000;let count=0;
 while(!stopping&&!exited&&!spawnError&&Date.now()<until){
  try{
   const r=await fetch(url+'/health?summary=1',{signal:AbortSignal.timeout(1500)}),j=await r.json();
   let ok=r.ok&&j.mode==='hybrid-v'+version;
   if(ok&&guarded.boardEnabled){const br=await fetch(url+'/api/internal/board-v1',envelope()),bj=await br.json();ok=br.ok&&(modular?bj.hardThreadDeletion===true&&bj.boardModule?.state==='ready':bj.state==='ready')}
   if(ok){if(++count>=3){ready=true;b.transition(d,'run','running',version,c.pid);return {version,boardEnabled:guarded.boardEnabled}}}else count=0;
  }catch{count=0}
  await b.sleep(100);
 }
 return null;
}
async function stopCore(){
 const c=child;if(!c)return;
 // Never start a replacement unless exit was confirmed. A late orphan is handled
 // with the full-lifetime legacy board lease, or legacy board disabled.
 let exited=c.exitCode!==null||c.signalCode!==null;
 if(!exited){
  const end=new Promise(r=>c.once('exit',()=>{exited=true;r()}));
  if(c.connected)try{c.send('ranking-shutdown',()=>{})}catch{}else c.kill();
  const timer=setTimeout(()=>{try{c.kill()}catch{}},3000);
  await Promise.race([end,b.sleep(5000)]);clearTimeout(timer);
 }
 if(!exited){b.transition(d,'run','quarantined');throw Error('core exit uncertain')}
 child=null;b.transition(d,'run','idle');
}
async function shutdown(){if(done)return;done=true;stopping=true;try{await stopCore()}finally{d.close();lease.close()}}
async function main(){
 const state=b.read(d);
 if(state.run!=='idle'||(kind==='trial'?state.install!=='prepared':state.install!=='installed'))throw Error('journal not launchable; manual inspection required');
 if(kind==='installed'&&b.sha(fs.readFileSync(path.join(root,'supervisor.cjs')))!==p.manifest.supervisor)throw Error('active supervisor mismatch');
 let updated=true,info=await start('1.4.3',true);
 if(!info){await stopCore();updated=false;info=await start('1.4.2',false);if(!info){await stopCore();throw Error('rollback failed')}}
 if(kind==='trial'){await stopCore();send({kind:'trial-result',updated,version:info.version,boardEnabled:info.boardEnabled});return;}
 send({kind:'ready',updated,version:info.version,boardEnabled:info.boardEnabled,automaticCoreUpdate:false});
 if(!process.connected)console.log('BOOTSTRAP_FIXTURE_HEALTH '+info.version+' BOARD '+(info.boardEnabled?'READY':'DISABLED')+' CORE_AUTO_UPDATE DISABLED');
 if(process.env.BOOTSTRAP_FIXTURE_ONESHOT==='1'){await shutdown();return;}
 await new Promise((resolve)=>{const poll=setInterval(()=>{if(unexpected){clearInterval(poll);resolve()}},250);
  const stop=()=>{clearInterval(poll);resolve()};process.on('message',m=>{if(m==='stop')stop()});process.once('disconnect',stop);process.once('SIGINT',stop);process.once('SIGTERM',stop);
 });
 if(unexpected){d.close();lease.close();done=true;return;}
 await shutdown();
}
main().then(async()=>{if(!done)await shutdown();if(process.connected)process.disconnect()}).catch(async()=>{try{if(child)await stopCore()}catch{}try{d.close();lease.close()}catch{}if(process.connected)process.disconnect();process.exitCode=1});
