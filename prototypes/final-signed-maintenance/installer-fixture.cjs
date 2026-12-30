'use strict';
// Fixture-only outer transaction. Never a production installer entrypoint.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const readiness=require('../release-readiness/verify-readiness.cjs'),legacyScope=require('../protected-windows-migration/verify-scope.cjs');
const fixed=['supervisor.cjs','updater.cjs','start.cmd','.updates/active.json','autostart-fixture.json'],sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const canonical=m=>Buffer.from(JSON.stringify(['kanachin-final-offline-maintenance-v1',m.schema,m.purpose,m.token,m.rootIdentity,m.ownerSid,m.reviewDigest,m.legacyScopeDigest,m.packageDigest,m.coreDigest,m.boardDigest,m.autostartDigest,m.child]));
function plain(p){if(!fs.lstatSync(p).isFile())throw Error('unsafe fixture file');return p}
function snapshot(root){return Object.fromEntries(fixed.map(n=>[n,fs.readFileSync(plain(path.join(root,n)))]))}
function same(a,b){return fixed.every(k=>a[k].equals(b[k]))}
function atomic(p,bytes){const tmp=p+'.fixture-'+crypto.randomBytes(12).toString('hex');let fd;try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);fd=null;fs.renameSync(tmp,p);if(process.platform!=='win32'){const d=fs.openSync(path.dirname(p),'r');try{fs.fsyncSync(d)}finally{fs.closeSync(d)}}}finally{if(fd!=null)fs.closeSync(fd);try{fs.unlinkSync(tmp)}catch{}}}
function verify({root,token,record,legacyRecord,scope,bootstrapKey,packageBytes,coreBytes,boardBytes,candidateSupervisor,owner}){
 assert.equal(process.env.RANKING_OFFLINE_TEST,'1');assert.equal(process.env.RANKING_PROTECTED_MIGRATION_FIXTURE,'1');assert(/^[a-f0-9]{32}$/.test(token));assert.equal(fs.realpathSync(root),root);assert.equal(JSON.parse(fs.readFileSync(plain(path.join(root,'offline-protected-fixture.json')))).token,token);
 const r=readiness.verify(record),l=legacyScope.verify(legacyRecord),b=JSON.parse(record.documents.bootstrap),rel=JSON.parse(record.documents.release);
 assert.equal(r.permissionToInstall,false);assert.equal(r.permissionToStop,false);assert.equal(r.active,l.expectedActive);assert.equal(r.target,l.targetVersion);assert.equal(r.active,'1.4.2');
 assert.equal(readiness.fingerprint(bootstrapKey),record.pins.bootstrap);assert.equal(record.pins.bootstrap,legacyRecord.bootstrapFingerprint);assert.equal(record.pins.review,legacyRecord.reviewFingerprint);assert.equal(record.pins.core,readiness.fingerprint(l.release.corePublicKey));assert.equal(record.pins.board,readiness.fingerprint(l.release.boardPublicKey));
 const fields=['schema','purpose','token','rootIdentity','ownerSid','reviewDigest','legacyScopeDigest','packageDigest','coreDigest','boardDigest','autostartDigest','child','signature'];assert.deepEqual(Object.keys(scope).sort(),fields.sort());
 assert.equal(scope.schema,1);assert.equal(scope.purpose,'offline-final-manual-stop-only');assert.equal(scope.token,token);assert.equal(scope.rootIdentity,b.rootIdentity);assert.equal(scope.ownerSid,b.ownerSid);assert.equal(scope.rootIdentity,legacyRecord.observed.rootIdentity);assert.equal(scope.ownerSid,legacyRecord.observed.ownerSid);assert.equal(scope.reviewDigest,sha(Buffer.from(record.documents.bootstrap)));assert.equal(scope.legacyScopeDigest,l.scopeDigest);assert.equal(scope.packageDigest,b.packageDigest);assert.equal(scope.packageDigest,sha(packageBytes));assert.equal(scope.coreDigest,rel.coreDigest);assert.equal(scope.coreDigest,sha(coreBytes));assert.equal(scope.coreDigest,l.release.coreSha256);assert.equal(scope.boardDigest,rel.boardDigest);assert.equal(scope.boardDigest,sha(boardBytes));assert.equal(scope.boardDigest,l.release.boardSha256);assert.equal(sha(candidateSupervisor),l.candidateSupervisorSha256);assert.equal(l.stopMode,'fixture-manual-stop');assert.deepEqual(scope.child,owner);assert(/^[A-Za-z0-9+/]{86}==$/.test(scope.signature)&&crypto.verify(null,canonical(scope),crypto.createPublicKey(bootstrapKey),Buffer.from(scope.signature,'base64')));
 const old=snapshot(root);for(const [n,k] of [['supervisor.cjs','supervisor'],['updater.cjs','updater'],['start.cmd','launcher'],['.updates/active.json','activeDigest']])assert.equal(sha(old[n]),record.observed[k]);
 assert.equal(sha(old['autostart-fixture.json']),scope.autostartDigest);assert.equal(scope.autostartDigest,legacyRecord.observed['autostart-fixture.json']);const task=JSON.parse(old['autostart-fixture.json']);assert.equal(task.enabled,true);assert.equal(task.fixtureOnly,true);assert.equal(task.target,'start.cmd');assert.equal(task.id,scope.child.taskId);
 return {digest:sha(canonical(scope)),old,task};
}
async function prepare(args){
 const v=verify(args),{root,token,controller,lease,scope,candidateSupervisor}=args;
 if(await controller.verifyLive(scope.child)!==true)throw Error('old owner not proven');
 if(await lease.ready(v.digest)!==true)throw Error('protected fixture lease unavailable');
 const dir=path.join(root,'.final-install-fixture'),journal=path.join(dir,'journal.json');
 let approved=false,used=false,closed=false;
 return {digest:v.digest,approve(s){if(used||s!=='APPLY FINAL OFFLINE '+v.digest+' '+token)throw Error('exact maintenance approval required');approved=true;},
  async apply(){
   if(!approved||used)throw Error('one-time approval required');used=true;
   if(await controller.verifyStopped(scope.child)!==true)throw Error('manual exit, port or writer ownership uncertain');
   verify(args);if(!same(v.old,snapshot(root)))throw Error('fixed inputs changed');
   // Unique protected root lease held by the Windows helper. Create only our
   // own new journal, never adopt an existing transaction or follow a link.
   fs.mkdirSync(dir,{mode:0o700});const lock=fs.openSync(path.join(dir,'owner.lock'),'wx',0o600);
   const backup=Object.fromEntries(fixed.map((n,i)=>{atomic(path.join(dir,'original-'+i),v.old[n]);return [n,sha(v.old[n])]}));
   const paused=Buffer.from(JSON.stringify({...v.task,enabled:false}));
   let entry={schema:1,token,scopeDigest:v.digest,phase:'prepared',backup,pausedSha:sha(paused),candidateSupervisorSha:sha(candidateSupervisor)};
   const set=phase=>{entry.phase=phase;atomic(journal,Buffer.from(JSON.stringify(entry)))};
   set('prepared');let current=null;
   try{
    if(await lease.release(v.digest)!==true||!same(v.old,snapshot(root))||await controller.verifyStopped(scope.child)!==true)throw Error('protected preconditions changed');
    atomic(plain(path.join(root,'autostart-fixture.json')),paused);set('trial');
    current=await controller.installTrial(v.digest);
    if(!current||await controller.trialHealthy(current)!==true)throw Error('trial health rejected');
    const live=snapshot(root);for(const n of fixed)assert.equal(sha(live[n]),n==='supervisor.cjs'?entry.candidateSupervisorSha:n==='autostart-fixture.json'?entry.pausedSha:backup[n]);
    // Restore the original startup record while the outer gate is still closed.
    atomic(plain(path.join(root,'autostart-fixture.json')),v.old['autostart-fixture.json']);
    set('committed'); // actual child/core callback can only pass after this atomic journal
    if(await controller.committedHealthy(current)!==true){set('quarantined');throw Error('post-commit health unconfirmed')}
    return {state:'committed',version:'1.4.3'};
   }catch(e){
    if(entry.phase==='committed'||entry.phase==='quarantined'){set('quarantined');throw e}
    if(entry.phase==='prepared'){set('rejected-before-pause');throw e}
    if(current&&await controller.stopTrial(current)!==true){set('quarantined');throw Error('trial exit unconfirmed')}
    if(await controller.noTrial()!==true){set('quarantined');throw Error('trial ownership uncertain')}
    const now=snapshot(root);for(const [i,n] of fixed.entries()){const original=fs.readFileSync(plain(path.join(dir,'original-'+i)));assert.equal(sha(original),backup[n]);const allowed=[backup[n],...(n==='supervisor.cjs'?[entry.candidateSupervisorSha]:n==='autostart-fixture.json'?[entry.pausedSha]:[])];assert(allowed.includes(sha(now[n])),'unknown fixed file; manual review required')}
    for(const [i,n] of fixed.entries())atomic(plain(path.join(root,n)),fs.readFileSync(plain(path.join(dir,'original-'+i))));
    assert(same(v.old,snapshot(root)));set('rolling-back');
    if(await controller.restoreOld()!==true){set('quarantined');throw Error('actual old core health uncertain')}
    set('rolled-back');return {state:'rolled-back',version:'1.4.2'};
   }finally{fs.closeSync(lock);if(['committed','rolled-back','rejected-before-pause'].includes(entry.phase))fs.unlinkSync(path.join(dir,'owner.lock'))}
  }, async close(){if(!closed){closed=true;await lease.close(v.digest)}}};
}
module.exports={canonical,prepare};
