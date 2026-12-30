'use strict';
// Signed integrated companion OFFLINE fixture only, not user installer.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
const b=require('../bootstrap/bootstrap.cjs'),{POLICY,integratedCanonical,verifiedIntegratedProfile,profileNames}=require('../compatibility/contract.cjs');
const OLD_SUP='cb3d5710ebe0a52c977b236c3ce455c7e2057805fc17227c6fe990002db3b1eb',OLD_UP='a6f363e13f1e0c760b8efe3729158fa95c5ce593bde10ecdd92a4140e2b97290',OLD_CMD='d5126f9571da3049de599df91e06003f86bd79eef28d1ae534b043bc6f0da14e',OLD_BUNDLE='c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b',GATED='75dfe6bc39011d97629548c7ab83d6b27741e16c9fc781deb385376bebbe5dae';
const names={oldBundle:'old.json',gatedBundle:'gated.json',launcher:'launcher.cjs',coordinator:'activation/core-activation.cjs',feeds:'feeds/signed-feeds.cjs',guard:'staged/supervisor-guard.cjs',coreKey:'core-public.pem',boardKey:'board-public.pem',runtimeConfig:'operational/runtime-config.cjs',runtimeController:'operational/runtime-controller.cjs',status:'operational/service-status.cjs',feedConfig:'operational/feed-config.json',compatibility:'compatibility/contract.cjs'};
const extraNames={inputReview:'compatibility/input-review.json',inputReviewKey:'compatibility/input-review-public.pem',publicAdapter:'compatibility/public-async-adapter.cjs',publicLegacy:'compatibility/public-legacy.cjs'};
const selected=m=>Object.fromEntries(profileNames(m).map(k=>[k,names[k]||extraNames[k]]));
const canonical=integratedCanonical;
function verify(m,items,key){
 if(m?.schema!==1||m.sequence!==1||!['sync4','async5-synthetic'].includes(m.updaterAbi)||m.legacyActive!=='1.4.2'||Object.keys(POLICY).some(k=>m[k]!==POLICY[k])||m.oldBundle!==OLD_BUNDLE||m.gatedBundle!==GATED||typeof m.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(m.signature))throw Error('invalid integrated manifest');
 for(const k of Object.keys(selected(m))){if(!Buffer.isBuffer(items[k])||items[k].length>(k.endsWith('Bundle')?2097152:262144)||b.sha(items[k])!==m[k])throw Error('signed bytes mismatch '+k)}
 if(!crypto.verify(null,canonical(m),crypto.createPublicKey(key),Buffer.from(m.signature,'base64')))throw Error('integrated signature rejected'); const cfg=require('../operational/runtime-config.cjs').validate(JSON.parse(items.feedConfig),{core:items.coreKey,board:items.boardKey});if(!cfg.compatPolicy)throw Error('missing signed independent cadence');
}
function fixture(root,confirm){
 if(process.env.RANKING_OFFLINE_TEST!=='1')throw Error('offline fixture only');
 root=fs.realpathSync(root);const marker=JSON.parse(fs.readFileSync(path.join(root,'offline-bootstrap-fixture.json'),'utf8'));
 if(marker.schema!==1||!/^[a-f0-9]{32}$/.test(marker.token)||confirm!=='INSTALL INTEGRATED OFFLINE '+marker.token)throw Error('explicit integrated fixture confirmation required');
 return {root,token:marker.token};
}
function ensure(p){fs.mkdirSync(p,{recursive:true,mode:0o700});if(!fs.lstatSync(p).isDirectory())throw Error('unsafe fixture path');return p}
function runTrial(root,env,failTrial){
 const p=spawn(process.execPath,[path.join(root,'.integrated-proof','launcher.cjs'),root,'trial'],{cwd:root,env:{...env,RANKING_OFFLINE_TEST:'1',INTEGRATED_FIXTURE_FAIL_TRIAL:failTrial?'1':'0'},stdio:['ignore','ignore','ignore','ipc']});let result;
 const done=new Promise((resolve,reject)=>{p.on('message',m=>{if(m?.kind==='trial-result')result=m});p.once('error',reject);p.once('exit',code=>code===0&&result?resolve(result):reject(Error('trial unconfirmed')))});
 const timer=setTimeout(()=>{if(p.connected)p.send('stop',()=>{})},45000);
 return done.finally(()=>clearTimeout(timer));
}
async function install({root,confirm,manifest,items,key,env,failTrial=false,interruptAfterReplace=false,reviewFingerprint=null}){
 const fx=fixture(root,confirm);root=fx.root;verify(manifest,items,key);
 const lock=b.lock(root,'integrated-installer-lock.sqlite'),journal=b.db(root),dir=ensure(path.join(root,'.integrated-proof')),original=path.join(root,'supervisor.cjs');
 try{
  if(b.read(journal).install!=='empty'||b.read(journal).run!=='idle'||!(await b.free(Number(env.RANKING_PORT))))throw Error('original state/ownership uncertain');
  // Existing exact legacy pointer must already identify the approved rollback.
  const profile=verifiedIntegratedProfile({root,manifest,key,reviewFingerprint,items});
  for(const [k,f] of Object.entries(selected(manifest))){const dest=path.join(dir,f);ensure(path.dirname(dest));b.atomic(dest,items[k])}
  const publicPath=path.join(dir,extraNames.publicLegacy),u=profile.abi==='sync4'?require(path.join(root,'updater.cjs')):require(path.join(dir,extraNames.publicAdapter))(require(publicPath),publicPath,items.coreKey);
  if(u.readState(root)!==profile.legacyActive)throw Error('legacy active does not match signed scope');
  b.stageBundle(root,'1.4.2',items.oldBundle,u);
  b.stageBundle(root,'1.4.3',items.gatedBundle,u);
  b.atomic(path.join(dir,'release.json'),Buffer.from(JSON.stringify(manifest)));b.atomic(path.join(dir,'bootstrap-public.pem'),Buffer.from(key));
  b.atomic(path.join(dir,'config.json'),Buffer.from(JSON.stringify({schema:1,token:fx.token,bootstrapKeySha:b.sha(Buffer.from(key)),reviewFingerprint})));
  b.atomic(path.join(dir,'legacy-supervisor.cjs.bak'),fs.readFileSync(original));
  b.atomic(path.join(root,'core-activation-fixture.json'),Buffer.from(JSON.stringify({schema:1,token:fx.token})));
  ensure(path.join(root,'integrated-fixture-feed'));ensure(path.join(root,'integrated-fixture-incoming'));
  b.transition(journal,'install','prepared');
  const result=await runTrial(root,env,failTrial);
  const coreJournal=new DatabaseSync(path.join(root,'.core-activation-proof','journal.sqlite'),{readOnly:true});
  try{if(coreJournal.prepare('SELECT run FROM state WHERE id=1').get()?.run!=='idle'||b.read(journal).run!=='idle')throw Error('core or legacy exit uncertain')}finally{coreJournal.close()}
  if(!result.updated){b.transition(journal,'install','rollback');return result}
  b.transition(journal,'install','ready-to-replace');b.atomic(original,items.launcher);if(interruptAfterReplace)throw Error('fixture interruption after replacement');b.transition(journal,'install','installed');return result;
 }finally{journal.close();lock.close()}
}
async function recover({root,confirm,key,port,reviewFingerprint=null}){
 const fx=fixture(root,confirm);root=fx.root;const lock=b.lock(root,'integrated-installer-lock.sqlite'),journal=b.db(root),dir=path.join(root,'.integrated-proof');
 try{
  const s=b.read(journal),m=JSON.parse(fs.readFileSync(path.join(dir,'release.json'),'utf8')),items={};
  for(const [k,f] of Object.entries(selected(m))){const p=path.join(dir,f);if(!fs.lstatSync(p).isFile())throw Error('unsafe signed recovery input');items[k]=fs.readFileSync(p)}
  verify(m,items,key);const profile=verifiedIntegratedProfile({root,manifest:m,key,reviewFingerprint,installed:true});const recoveryEngine=profile.abi==='sync4'?require(path.join(root,'updater.cjs')):require(path.join(dir,extraNames.publicLegacy));if(recoveryEngine.readState(root)!==profile.legacyActive)throw Error('legacy active mismatch in recovery');
  const d=new DatabaseSync(path.join(root,'.core-activation-proof','journal.sqlite'),{readOnly:true});
  try{if(d.prepare('SELECT run FROM state WHERE id=1').get()?.run!=='idle'||s.run!=='idle'||!['prepared','ready-to-replace','rollback'].includes(s.install)||!(await b.free(port)))throw Error('uncertain recovery state')}finally{d.close()}
  const original=path.join(root,'supervisor.cjs'),back=fs.readFileSync(path.join(dir,'legacy-supervisor.cjs.bak')),current=b.sha(fs.readFileSync(original));
  if(b.sha(back)!==m.oldSupervisor||![m.oldSupervisor,m.launcher].includes(current))throw Error('unverified recovery bytes');
  b.atomic(original,back);b.transition(journal,'install','recovered');
 }finally{journal.close();lock.close()}
}
module.exports={canonical,verify,install,recover,names};
