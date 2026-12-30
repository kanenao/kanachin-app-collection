'use strict';
// Transaction proof only. No Windows service/Task Scheduler mutation or real install.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{digest,verify}=require('./verify-scope.cjs');
const fixed=['supervisor.cjs','updater.cjs','start.cmd','autostart-fixture.json','.updates/active.json'];
function safe(root,rel){const p=path.join(root,rel);if(!fixed.includes(rel))throw Error('unapproved path');if(!fs.lstatSync(p).isFile())throw Error('unsafe fixed file');return p}
function atomic(p,b){const tmp=p+'.fixture-'+crypto.randomBytes(8).toString('hex');let fd;try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,b);fs.fsyncSync(fd);fs.closeSync(fd);fd=null;fs.renameSync(tmp,p)}finally{if(fd!==null&&fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(tmp)}catch{}}}
function fixture(root,token){
 if(process.env.RANKING_PROTECTED_MIGRATION_FIXTURE!=='1'||typeof token!=='string'||!/^[a-f0-9]{32}$/.test(token))throw Error('offline protected fixture only');
 root=fs.realpathSync(root);if(JSON.parse(fs.readFileSync(path.join(root,'offline-protected-fixture.json'),'utf8')).token!==token)throw Error('fixture marker mismatch');
 return root;
}
function location(root){return path.join(root,'.maintenance-fixture')}
function readSnapshot(root){return Object.fromEntries(fixed.map(n=>[n,fs.readFileSync(safe(root,n))]))}
function equalSnapshot(a,b){return fixed.every(n=>a[n].equals(b[n]))}
function observed(root,record){const snap=readSnapshot(root),o={...record.observed};for(const n of fixed.slice(0,4))o[n]=digest(snap[n]);o.activeSha256=digest(snap['.updates/active.json']);o.activeVersion=JSON.parse(snap['.updates/active.json']).version;return {...record,observed:o}}
function journal(dir,entry){atomic(path.join(dir,'journal.json'),Buffer.from(JSON.stringify(entry)))}
function restore(root,dir,entry){
 if(!entry.backup||Object.keys(entry.backup).length!==fixed.length)throw Error('incomplete backup journal');
 for(const [i,n] of fixed.entries()){
  const b=fs.readFileSync(path.join(dir,'original-'+i));if(digest(b)!==entry.backup[n])throw Error('backup digest mismatch');
 }
 const current=readSnapshot(root);for(const n of fixed){const allowed=[entry.backup[n],...(n==='supervisor.cjs'?[entry.candidateSupervisorSha]:n==='autostart-fixture.json'?[entry.pausedSha]:[])];if(!allowed.includes(digest(current[n])))throw Error('unknown current bytes; manual recovery required')}
 for(const [i,n] of fixed.entries())atomic(safe(root,n),fs.readFileSync(path.join(dir,'original-'+i)));
 const actual=readSnapshot(root);if(!fixed.every(n=>digest(actual[n])===entry.backup[n]))throw Error('original restore verification failed')
}
async function apply({root,token,record,approval,preflight,controller,candidateSupervisor,coreBytes,boardBytes,interruptAfterPause=false}){
 root=fixture(root,token);
 const scope=verify(observed(root,record));if(approval!=='APPLY OFFLINE '+scope.scopeDigest+' '+token)throw Error('exact fixture approval required');
 if(!Buffer.isBuffer(candidateSupervisor)||digest(candidateSupervisor)!==scope.candidateSupervisorSha256||digest(coreBytes)!==scope.release.coreSha256||digest(boardBytes)!==scope.release.boardSha256)throw Error('candidate signed bytes mismatch');
 if(typeof preflight!=='function'||await preflight()!==true)throw Error('protected read-only check failed');
 const d=location(root);fs.mkdirSync(d,{recursive:true,mode:0o700});if(!fs.lstatSync(d).isDirectory())throw Error('unsafe journal folder');
 let lock;try{lock=fs.openSync(path.join(d,'maintenance.lock'),'wx',0o600)}catch{throw Error('another maintenance owner or uncertain recovery')}
 let entry,oldStopped=false,newChild=null;
 try{
  if(fs.existsSync(path.join(d,'journal.json')))throw Error('approval already used or unresolved journal');
  const liveRecord=observed(root,record);verify(liveRecord);
  const snap=readSnapshot(root);const task=JSON.parse(snap['autostart-fixture.json']);
  if(task.schema!==1||task.fixtureOnly!==true||task.enabled!==true||task.target!=='start.cmd'||typeof task.id!=='string'||!/^fixture-[a-f0-9]{16}$/.test(task.id))throw Error('unrecognized startup identity');
  const identity={taskId:task.id,version:scope.expectedActive};
  const manual=scope.stopMode==='fixture-manual-stop';
  const checkOwner=()=>manual?controller.verifyManuallyStopped(identity):controller.verifyOld(identity);
  if(await checkOwner()!==true)throw Error('actual fixture child identity or stopped-state mismatch');
  if(manual)oldStopped=true;
  for(const [i,n] of fixed.entries())atomic(path.join(d,'original-'+i),snap[n]);
  const backup=Object.fromEntries(fixed.map(n=>[n,digest(snap[n])]));
  const pausedBytes=Buffer.from(JSON.stringify({...task,enabled:false}));entry={schema:1,scopeDigest:scope.scopeDigest,phase:'prepared',stopMode:scope.stopMode,backup,candidateSupervisorSha:scope.candidateSupervisorSha256,pausedSha:digest(pausedBytes),taskId:task.id,oldVersion:scope.expectedActive,targetVersion:scope.targetVersion};
  journal(d,entry);
  // Re-check exact protected bytes and owned child before any mutation.
  if(await preflight()!==true||!equalSnapshot(snap,readSnapshot(root))||await checkOwner()!==true)throw Error('maintenance preconditions changed');
  atomic(safe(root,'autostart-fixture.json'),pausedBytes);entry.phase='paused';journal(d,entry);
  if(interruptAfterPause){entry.phase=manual?'uncertain-manual-paused':'uncertain-paused';journal(d,entry);return {state:'recovery-required'}}
  if(!manual&&await controller.stopOld(identity)!==true)throw Error('old child exit unconfirmed');if(manual&&await controller.verifyManuallyStopped(identity)!==true){entry.phase='uncertain-manual-paused';journal(d,entry);throw Error('manual exit evidence changed')}oldStopped=true;entry.phase='old-exited';journal(d,entry);
  atomic(safe(root,'supervisor.cjs'),candidateSupervisor);entry.phase='trial';journal(d,entry);
  newChild=await controller.startTrial({taskId:task.id,version:scope.targetVersion});
  if(await controller.health(newChild,{taskId:task.id,version:scope.targetVersion})!==true)throw Error('trial health failed');
  if(digest(fs.readFileSync(safe(root,'.updates/active.json')))!==backup['.updates/active.json'])throw Error('legacy active pointer changed');
  atomic(safe(root,'autostart-fixture.json'),snap['autostart-fixture.json']);entry.phase='committed';journal(d,entry);
  return {state:'committed',version:scope.targetVersion};
 }catch(e){
  if(!entry)throw e;
  // No original restart on an uncertain stop or unknown child. Explicit review.
  if(entry.phase==='prepared'){entry.phase='rejected-before-pause';journal(d,entry);throw e}
  if(entry.phase==='uncertain-manual-paused')throw Error('manual exit uncertainty; review required');
  if(entry.phase==='paused'&&!oldStopped){entry.phase='uncertain-paused';journal(d,entry);throw Error('old exit uncertainty; manual recovery required')}
  if(entry.phase==='trial'&&!newChild){entry.phase='uncertain-trial';journal(d,entry);throw Error('trial ownership uncertainty; manual recovery required')}
  if(newChild&&await controller.stopTrial(newChild)!==true){entry.phase='uncertain-trial';journal(d,entry);throw Error('trial exit uncertainty; manual recovery required')}
  if(oldStopped){
   restore(root,d,entry);const old=await controller.startOld({taskId:entry.taskId,version:entry.oldVersion});
   if(await controller.health(old,{taskId:entry.taskId,version:entry.oldVersion})!==true){entry.phase='uncertain-rollback';journal(d,entry);throw Error('old rollback health uncertain')}
   entry.phase='rolled-back';journal(d,entry);return {state:'rolled-back',version:entry.oldVersion}
  }
  throw e;
 }finally{if(lock!==undefined)fs.closeSync(lock);if(entry&&['committed','rolled-back','rejected-before-pause'].includes(entry.phase))fs.unlinkSync(path.join(d,'maintenance.lock'));else if(!entry&&!fs.existsSync(path.join(d,'journal.json')))fs.unlinkSync(path.join(d,'maintenance.lock'))}
}
async function recoverPaused({root,token,record,approval,controller}){
 root=fixture(root,token);const scope=verify(record),d=location(root);
 if(approval!=='RECOVER OFFLINE '+scope.scopeDigest+' '+token)throw Error('exact fixture recovery approval required');
 const entry=JSON.parse(fs.readFileSync(path.join(d,'journal.json'),'utf8'));
 if(!['uncertain-paused','uncertain-manual-paused'].includes(entry.phase)||entry.scopeDigest!==scope.scopeDigest||!fs.existsSync(path.join(d,'maintenance.lock')))throw Error('not eligible for paused recovery');
 // Recovery is only for the verified original child still alive, never guesses a PID.
 const identity={taskId:entry.taskId,version:entry.oldVersion},manual=entry.phase==='uncertain-manual-paused';
 if((manual?await controller.verifyManuallyStopped(identity):await controller.verifyOld(identity))!==true||await controller.noTrial()!==true)throw Error('ownership uncertain; do not restore or restart');
 restore(root,d,entry);
 if(manual){const old=await controller.startOld(identity);if(await controller.health(old,identity)!==true)throw Error('recovered manually stopped old health failed')}else if(await controller.healthOld(identity)!==true)throw Error('recovered old health failed');
 entry.phase='recovered-paused';journal(d,entry);fs.unlinkSync(path.join(d,'maintenance.lock'));return {state:'recovered-paused'}
}
module.exports={apply,recoverPaused};
