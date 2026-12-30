'use strict';
// Inert fixed-feed review plan. Never reads secrets, writes files, calls GitHub,
// signs a real release, or publishes. Inputs and keys are synthetic fixture only.
const assert=require('node:assert/strict'),{verifyBatch,BASE}=require('../release-readiness/verify-feed-batch.cjs'),{sha,fingerprint}=require('../release-readiness/verify-readiness.cjs');
const {REPO,REPO_ID}=require('./read-only-github.cjs');
const PREFIX='live-ranking-updates/signed-services-v1/';
const HEX=/^[a-f0-9]{64}$/,SHA=/^[a-f0-9]{40}$/;
function buildPlan({scope,repo,repoId,reviewedCommit,observedCommit,reviewedMain,observedMain,tests,pins,keys,core,board,states,approvedDigests,expectedFiles,observedFiles}){
 assert(process.env.RANKING_OFFLINE_TEST==='1'&&scope==='OFFLINE FIXTURE ONLY','fixture guard');
 assert.equal(repo,REPO);assert.equal(repoId,REPO_ID);assert(SHA.test(reviewedCommit)&&observedCommit===reviewedCommit);assert(SHA.test(reviewedMain)&&observedMain===reviewedMain);
 assert(Array.isArray(tests)&&tests.length===2&&new Set(tests.map(t=>t.os)).size===2&&tests.every(t=>['windows-2022','ubuntu-24.04'].includes(t.os)&&t.conclusion==='success'&&t.head===reviewedCommit&&Number.isSafeInteger(t.runId)&&t.runId>0),'exact independent tests required');
 assert(pins&&keys&&Object.keys(pins).length===4&&Object.keys(keys).length===4&&['review','bootstrap','core','board'].every(r=>HEX.test(pins[r])&&fingerprint(keys[r])===pins[r])&&new Set(Object.values(pins)).size===4,'four independent roles');
 assert(core||board,'no feed candidate');for(const r of ['core','board']){const x=r==='core'?core:board;if(x)assert.equal(fingerprint(x.publicKey),pins[r]);}
 assert(expectedFiles&&observedFiles&&Object.getPrototypeOf(expectedFiles)===Object.prototype&&Object.getPrototypeOf(observedFiles)===Object.prototype);
 const batch=verifyBatch({approvedPins:pins,core,board,states,approvedDigests}),entries=[];
 for(const x of batch){
  assert.equal(x.origin,BASE);const packagePath=PREFIX+x.packageName,manifestPath=PREFIX+x.manifestName;
  for(const name of [packagePath,manifestPath]){assert(Object.hasOwn(expectedFiles,name)&&Object.hasOwn(observedFiles,name),'explicit reviewed before state');assert(expectedFiles[name]===null||HEX.test(expectedFiles[name]));assert.equal(observedFiles[name],expectedFiles[name],'feed base changed');}
  const digest=sha(x.package);assert(expectedFiles[packagePath]===null||expectedFiles[packagePath]===digest,'immutable package conflict');
  if(expectedFiles[packagePath]===null)entries.push({path:packagePath,sha256:digest,kind:'immutable-package'});
  entries.push({path:manifestPath,sha256:sha(x.manifest),kind:'manifest'});
 }
 // Deliberately do not output package bytes or private review/bootstrap data.
 return Object.freeze({repo,baseCommit:reviewedMain,sourceCommit:reviewedCommit,paths:entries.map(Object.freeze),origin:BASE,publicationMethod:'single-reviewed-atomic-commit',permissionToPublish:false,permissionToGenerateKeys:false});
}
module.exports={buildPlan,PREFIX};
