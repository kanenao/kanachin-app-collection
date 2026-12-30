'use strict';
// No-argument signed integrated companion for OFFLINE fixture only.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
if(process.env.RANKING_OFFLINE_TEST!=='1')throw Error('offline companion only');
const argument=process.argv[2],mode=argument?process.argv[3]:'installed',root=fs.realpathSync(argument||__dirname);
if(!['trial','installed'].includes(mode))throw Error('invalid fixture mode');
const dir=path.join(root,'.integrated-proof'),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
function read(p){if(!fs.lstatSync(p).isFile())throw Error('unsafe signed file');return fs.readFileSync(p)}
const names={oldBundle:'old.json',gatedBundle:'gated.json',launcher:'launcher.cjs',coordinator:'activation/core-activation.cjs',feeds:'feeds/signed-feeds.cjs',guard:'staged/supervisor-guard.cjs',coreKey:'core-public.pem',boardKey:'board-public.pem',runtimeConfig:'operational/runtime-config.cjs',runtimeController:'operational/runtime-controller.cjs',status:'operational/service-status.cjs',feedConfig:'operational/feed-config.json',compatibility:'compatibility/contract.cjs'};
const extraNames={inputReview:'compatibility/input-review.json',inputReviewKey:'compatibility/input-review-public.pem',publicAdapter:'compatibility/public-async-adapter.cjs',publicLegacy:'compatibility/public-legacy.cjs'};
const config=JSON.parse(read(path.join(dir,'config.json'))),marker=JSON.parse(read(path.join(root,'offline-bootstrap-fixture.json'))),pub=read(path.join(dir,'bootstrap-public.pem')),manifest=JSON.parse(read(path.join(dir,'release.json')));
if(config.schema!==1||marker.schema!==1||config.token!==marker.token||!/^[a-f0-9]{32}$/.test(marker.token)||hash(pub)!==config.bootstrapKeySha||manifest.schema!==1||manifest.sequence!==1||!['sync4','async5-synthetic'].includes(manifest.updaterAbi)||manifest.legacyActive!=='1.4.2'||manifest.firstDelayMs!==5000||manifest.checkMs!==60000||manifest.failedVersionCooldownMs!==3600000||manifest.boardCheckMs!==900000||manifest.oldBundle!=='c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b'||manifest.gatedBundle!=='75dfe6bc39011d97629548c7ab83d6b27741e16c9fc781deb385376bebbe5dae')throw Error('integrated config mismatch');
if(manifest.updaterAbi==='async5-synthetic')Object.assign(names,extraNames);
const canonical=Buffer.from(JSON.stringify(['kanachin-operational-integrated-offline-companion-v2',manifest.schema,manifest.sequence,manifest.oldSupervisor,manifest.oldUpdater,manifest.oldLauncher,manifest.updaterAbi,manifest.legacyActive,manifest.firstDelayMs,manifest.checkMs,manifest.failedVersionCooldownMs,manifest.boardCheckMs,...(manifest.updaterAbi==='async5-synthetic'?[manifest.reviewFingerprint]:[]),...Object.keys(names).map(k=>manifest[k])]));
if(!crypto.verify(null,canonical,crypto.createPublicKey(pub),Buffer.from(manifest.signature,'base64')))throw Error('integrated manifest signature rejected');
const items={};for(const [k,f] of Object.entries(names)){const bytes=read(path.join(dir,f));if(bytes.length>(k.endsWith('Bundle')?2097152:262144)||hash(bytes)!==manifest[k])throw Error('signed module bytes mismatch');items[k]=bytes}
if(hash(read(__filename))!==manifest.launcher||hash(read(path.join(root,'updater.cjs')))!==manifest.oldUpdater||hash(read(path.join(root,'start.cmd')))!==manifest.oldLauncher)throw Error('launcher/updater mismatch');
const compatibility=require(path.join(dir,names.compatibility)),profile=compatibility.verifiedIntegratedProfile({root,manifest,key:pub,reviewFingerprint:config.reviewFingerprint,installed:true});
const publicPath=path.join(dir,extraNames.publicLegacy),engine=profile.abi==='sync4'?require(path.join(root,'updater.cjs')):require(path.join(dir,extraNames.publicAdapter))(require(publicPath),publicPath,items.coreKey);
if(engine.readState(root)!==profile.legacyActive)throw Error('legacy active mismatch');
const installJournal=new DatabaseSync(path.join(root,'.bootstrap-test','journal.sqlite'),{readOnly:true});
try{const s=installJournal.prepare('SELECT install,run FROM state WHERE id=1').get();if(s?.run!=='idle'||s.install!==(mode==='trial'?'prepared':'installed'))throw Error('installation phase not launchable')}finally{installJournal.close()}
const {CoreActivationProof}=require(path.join(dir,names.coordinator)),{BASE,INTERVAL,SignedFeedsProof,stageVerifiedEnvelope}=require(path.join(dir,names.feeds)),{launchLegacyGuarded}=require(path.join(dir,names.guard));
const {realClockFeed,validate}=require(path.join(dir,names.runtimeConfig)),{OperationalRuntimeProof}=require(path.join(dir,names.runtimeController));const keys={core:items.coreKey,board:items.boardKey},feedConfig=JSON.parse(items.feedConfig);if(!validate(feedConfig,keys).compatPolicy)throw Error('missing signed independent cadence');
const data=path.join(root,'core-data-fixture'),incoming=path.join(root,'integrated-fixture-incoming'),feedDir=path.join(root,'integrated-fixture-feed'),port=Number(process.env.RANKING_PORT),url='http://127.0.0.1:'+port;
const boardEnabled=process.env.RANKING_BOARD_ENABLED==='1'&&typeof process.env.BOARD_HOME_LINK_SECRET==='string'&&process.env.BOARD_HOME_LINK_SECRET.length>=32;
const env={...process.env,RANKING_OFFLINE_TEST:'1',RANKING_BOARD_ENABLED:boardEnabled?'1':'0',BOARD_TEST_MODULE_PUBLIC_KEY:items.boardKey.toString('utf8'),BOARD_TEST_MODULE_PACKAGE_DIR:incoming,RANKING_CORE_BOOTSTRAP_TRIAL:mode==='trial'?'1':'0',RANKING_AUTO_UPDATE:mode==='trial'?'0':process.env.RANKING_AUTO_UPDATE||'1'};
if(mode==='trial'&&process.env.INTEGRATED_FIXTURE_FAIL_TRIAL==='1')delete env.BOARD_TEST_MODULE_PUBLIC_KEY;
let c,runtime,stopping=false;
function send(m){if(process.connected)process.send(m)}
function signedHealth(){const body=JSON.stringify({action:'health',payload:{}}),time=String(Date.now()),nonce=crypto.randomUUID(),signature=crypto.createHmac('sha256','kanachin:board-relay:v1:'+process.env.BOARD_HOME_LINK_SECRET).update(time+'\n'+nonce+'\n'+body).digest('hex');return {method:'POST',headers:{connection:'close','content-type':'application/json','x-board-time':time,'x-board-nonce':nonce,'x-board-signature':signature},body,signal:AbortSignal.timeout(2000)}}
async function boardHealth(){const r=await fetch(url+'/api/internal/board-v1',signedHealth());if(!r.ok)throw Error('board health failed');return r.json()}
async function legacyRollback(){
 const j=new DatabaseSync(path.join(root,'.core-activation-proof','journal.sqlite'),{readOnly:true});try{if(j.prepare('SELECT run FROM state WHERE id=1').get()?.run!=='idle')throw Error('core ownership uncertain')}finally{j.close()}
 const u=engine,files=u.unpack(items.oldBundle,{schema:1,channel:'stable',version:'1.4.2',bundle:'v1.4.2.json',sha256:manifest.oldBundle}),base=path.join(root,'.updates','v1.4.2');
 for(const [f,s] of Object.entries(files))if(!read(path.join(base,f)).equals(Buffer.from(s)))throw Error('legacy bytes changed');
 const legacyJournal=new DatabaseSync(path.join(root,'.bootstrap-test','journal.sqlite'));legacyJournal.exec('PRAGMA busy_timeout=1200');
 legacyJournal.prepare("UPDATE state SET run='starting',version='1.4.2',pid=NULL WHERE id=1").run();
 const guarded=launchLegacyGuarded({data,env:{...env,RANKING_DATA_DIR:data,RANKING_BOARD_MODULAR_STAGE_TEST:'0',RANKING_AUTO_UPDATE:'0'},spawn:e=>spawn(process.execPath,[path.join(base,'server.cjs')],{cwd:root,env:e,stdio:['ignore','ignore','ignore','ipc']})});
 const p=guarded.child;legacyJournal.prepare("UPDATE state SET run='running',pid=? WHERE id=1").run(p.pid||null);let ok=false,exited=false;p.once('exit',()=>{exited=true});const end=Date.now()+7000;
 try{while(Date.now()<end&&!exited){try{const r=await fetch(url+'/health?summary=1',{headers:{connection:'close'},signal:AbortSignal.timeout(1500)}),v=await r.json();if(r.ok&&v.mode==='hybrid-v1.4.2'){if(guarded.boardEnabled){const b=await boardHealth();if(b.state!=='ready')throw Error('legacy board unavailable')}ok=true;break}}catch{}await sleep(100)}}finally{
  if(!exited){const done=new Promise(r=>p.once('exit',()=>{exited=true;r()}));if(p.connected)p.send('ranking-shutdown',()=>{});else p.kill();const t=setTimeout(()=>p.kill(),3000),deadline=setTimeout(()=>{},6000);await Promise.race([done,sleep(6000)]);clearTimeout(t);clearTimeout(deadline)}
 }
 if(exited)legacyJournal.prepare("UPDATE state SET run='idle',version=NULL,pid=NULL WHERE id=1").run();legacyJournal.close();
 if(!ok||!exited)throw Error('legacy rollback not proven');return {updated:false,version:'1.4.2',boardEnabled:guarded.boardEnabled};
}
function boardState(){
 if(!boardEnabled)return {floor:1};const f=path.join(data,'board-modular','control.sqlite'),d=new DatabaseSync(f,{readOnly:true});try{d.exec('PRAGMA busy_timeout=1200');const r=d.prepare('SELECT floor,seen,pending,pending_sha,rejected,active FROM release WHERE id=1').get();return {floor:r.floor,seen:r.seen,pending:r.pending,pendingSha:r.pending_sha,rejected:r.rejected,activeSequence:JSON.parse(r.active).manifest.sequence}}finally{d.close()}
}
function makeFeeds(){
 return realClockFeed({config:feedConfig,keys,readBoardState:boardState,readCoreState:()=>c.feedState(),
  fetcher:async(target,opts)=>{
   if(!target.startsWith(BASE)||opts.redirect!=='error')throw Error('fixture feed origin');
   const name=target.slice(BASE.length);if(!/^(?:board-manifest\.json|core-manifest\.json|board-v[1-9][0-9]{0,15}\.cjs|core-v\d{1,4}\.\d{1,4}\.\d{1,4}\.json)$/.test(name))throw Error('fixture feed path');
   const file=path.join(feedDir,name);if(!fs.existsSync(file))return new Response('',{status:404});const st=fs.lstatSync(file);if(!st.isFile()||st.size>2097152)throw Error('fixture feed unsafe');return new Response(read(file));
  },
  stageBoard:(manifest,bytes)=>{if(!boardEnabled)throw Error('board disabled');stageVerifiedEnvelope({dir:incoming,service:'board',manifest,bytes,key:items.boardKey.toString('utf8'),state:boardState()})},
  stageCore:(manifest,bytes)=>c.stage(manifest,bytes)
 });
}
async function stop(){if(stopping)return;stopping=true;if(runtime)await runtime.stop();if(c){c.stopAuto();const until=Date.now()+20000;while((c.busy||c.cycleBusy)&&Date.now()<until)await sleep(100);await c.close()}}
async function main(){
 c=new CoreActivationProof({root,confirm:'CORE OFFLINE '+marker.token,baseline:items.gatedBundle,key:items.coreKey.toString('utf8'),env,baselineKind:'operational',compatibility:{manifest,key:pub,adapter:compatibility,engine,reviewFingerprint:config.reviewFingerprint}});
 let info;
 try{info=await c.start();if(boardEnabled&&(!info.boardEnabled||(await boardHealth()).boardModule?.externalBoardOpen!==(mode==='installed')))throw Error('board gate health mismatch')}
 catch(e){if(mode!=='trial')throw e;await c.close();c=null;send({kind:'trial-result',...await legacyRollback()});return}
 if(mode==='trial'){await c.close();c=null;send({kind:'trial-result',updated:true,version:info.version,boardEnabled:info.boardEnabled});return}
 const feeds=makeFeeds();runtime=new OperationalRuntimeProof({coordinator:c,feeds,readBoardStatus:async()=>boardEnabled?(await boardHealth()).boardModule:{state:'disabled',externalBoardOpen:false},data});await runtime.publish();send({kind:'ready',version:info.version,corePid:info.pid,boardEnabled:info.boardEnabled});
 if(!process.connected)console.log('INTEGRATED_FIXTURE_HEALTH '+info.version+' BOARD '+(info.boardEnabled?'READY':'DISABLED'));
 if(process.env.INTEGRATED_FIXTURE_ONESHOT==='1'){await stop();return}
 runtime.start();
 await new Promise(resolve=>{
  const end=()=>resolve();process.once('disconnect',end);process.once('SIGINT',end);process.once('SIGTERM',end);
  process.on('message',async m=>{if(m==='stop')return end();if(m?.kind==='fixture-cycle-now'&&process.env.RANKING_OFFLINE_TEST==='1'){
   try{
    const until=Date.now()+30000;while(runtime.busy&&Date.now()<until)await sleep(50);
    const result=await runtime.tick();send({kind:'fixture-cycle',result,corePid:c.child?.pid||null,active:c.active().version,next:{...feeds.next}})
   }catch{send({kind:'fixture-cycle',error:'fixture update unavailable'})}
  }});
 });await stop();
}
main().then(()=>{if(process.connected)process.disconnect()}).catch(async()=>{try{await stop()}catch{}if(process.connected)process.disconnect();process.exitCode=1});
