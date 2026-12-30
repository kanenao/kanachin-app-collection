'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const SHA=/^[a-f0-9]{64}$/,VER=/^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const fp=k=>digest(crypto.createPublicKey(k).export({type:'spki',format:'der'}));
const reviewFields=['schema','purpose','sequence','engineVersion','updaterAbi','expectedActive','targetVersion','supervisorSha256','updaterSha256','launcherSha256','signature'];
const scopeFields=['schema','purpose','sequence','reviewDigest','reviewFingerprint','bootstrapFingerprint','rootIdentity','ownerSid','autostartSha256','activeSha256','candidateSupervisorSha256','stopMode','expectedActive','targetVersion','releaseDigest','coreFingerprint','boardFingerprint','signature'];
const releaseFields=['schema','purpose','coreVersion','boardSequence','coreSha256','boardSha256','corePublicKey','boardPublicKey','coreSignature','boardSignature'];
function exact(m,fields){assert(m&&Object.getPrototypeOf(m)===Object.prototype&&Object.keys(m).length===fields.length&&fields.every(k=>Object.hasOwn(m,k)),'unexpected signed fields')}
const reviewCanonical=m=>Buffer.from(JSON.stringify(['kanachin-offline-exact-input-review-v1',...reviewFields.slice(0,-1).map(k=>m[k])]));
const scopeCanonical=m=>Buffer.from(JSON.stringify(['kanachin-windows-protected-maintenance-fixture-v1',...scopeFields.slice(0,-1).map(k=>m[k])]));
const releaseCanonical=(m,service)=>Buffer.from(JSON.stringify(['kanachin-windows-release-fixture-v1',m.schema,m.purpose,service,m.coreVersion,m.boardSequence,m.coreSha256,m.boardSha256]));
function sig(s,bytes,key){assert(typeof s==='string'&&/^[A-Za-z0-9+/]{86}==$/.test(s)&&crypto.createPublicKey(key).asymmetricKeyType==='ed25519'&&crypto.verify(null,bytes,key,Buffer.from(s,'base64')),'signature rejected')}
function verify(record){
 assert(process.env.RANKING_PROTECTED_MIGRATION_FIXTURE==='1','offline fixture only');
 const o=record.observed,r=JSON.parse(record['input-review.json']),b=JSON.parse(record['bootstrap-scope.json']),rel=JSON.parse(record['release-manifest.json']),reviewKey=record['review-public.pem'],bootstrapKey=record['bootstrap-public.pem'];
 exact(r,reviewFields);exact(b,scopeFields);exact(rel,releaseFields);
 assert(SHA.test(record.reviewFingerprint)&&SHA.test(record.bootstrapFingerprint)&&record.reviewFingerprint!==record.bootstrapFingerprint);
 assert.equal(fp(reviewKey),record.reviewFingerprint);assert.equal(fp(bootstrapKey),record.bootstrapFingerprint);
 assert(r.schema===1&&r.purpose==='synthetic-async5-input-only'&&r.sequence===1&&r.engineVersion==='1.1.0'&&r.updaterAbi==='async5-synthetic'&&VER.test(r.expectedActive)&&VER.test(r.targetVersion));
 sig(r.signature,reviewCanonical(r),reviewKey);
 assert(b.schema===1&&b.purpose==='windows-protected-fixture-only'&&b.sequence===1);
 sig(b.signature,scopeCanonical(b),bootstrapKey);
 assert.equal(b.reviewDigest,digest(Buffer.from(record['input-review.json'])));assert.equal(b.reviewFingerprint,record.reviewFingerprint);assert.equal(b.bootstrapFingerprint,record.bootstrapFingerprint);
 assert.equal(b.releaseDigest,digest(Buffer.from(record['release-manifest.json'])));assert(SHA.test(b.candidateSupervisorSha256)&&['fixture-owned-ipc','fixture-manual-stop'].includes(b.stopMode));assert.equal(b.expectedActive,r.expectedActive);assert.equal(b.targetVersion,r.targetVersion);
 assert.equal(o['supervisor.cjs'],r.supervisorSha256);assert.equal(o['updater.cjs'],r.updaterSha256);assert.equal(o['start.cmd'],r.launcherSha256);
 assert.equal(o.activeVersion,b.expectedActive);assert.equal(o.activeSha256,b.activeSha256);assert.equal(o.rootIdentity,b.rootIdentity);assert.equal(o.ownerSid,b.ownerSid);assert.equal(o['autostart-fixture.json'],b.autostartSha256);
 assert(rel.schema===1&&rel.purpose==='windows-protected-fixture-only'&&VER.test(rel.coreVersion)&&Number.isSafeInteger(rel.boardSequence)&&rel.boardSequence>0&&SHA.test(rel.coreSha256)&&SHA.test(rel.boardSha256));
 assert.equal(rel.coreVersion,b.targetVersion);assert.equal(record.package?.coreSha256,rel.coreSha256);assert.equal(record.package?.boardSha256,rel.boardSha256);assert.equal(record.package?.candidateSupervisorSha256,b.candidateSupervisorSha256);
 assert.equal(fp(rel.corePublicKey),b.coreFingerprint);assert.equal(fp(rel.boardPublicKey),b.boardFingerprint);
 assert.equal(new Set([b.coreFingerprint,b.boardFingerprint,b.reviewFingerprint,b.bootstrapFingerprint]).size,4);
 sig(rel.coreSignature,releaseCanonical(rel,'core'),rel.corePublicKey);sig(rel.boardSignature,releaseCanonical(rel,'board'),rel.boardPublicKey);
 return {scopeDigest:digest(scopeCanonical(b)),expectedActive:b.expectedActive,targetVersion:b.targetVersion,candidateSupervisorSha256:b.candidateSupervisorSha256,stopMode:b.stopMode,release:rel};
}
if(require.main===module){let input='';process.stdin.setEncoding('utf8');process.stdin.on('data',s=>{input+=s;if(input.length>1024*1024){process.exitCode=1;process.stdin.destroy()}});process.stdin.on('end',()=>{try{verify(JSON.parse(input));console.log('SCOPE_OK')}catch{process.exitCode=1}})}
module.exports={digest,fp,reviewCanonical,scopeCanonical,releaseCanonical,verify};
