'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),v=require('./verify-readiness.cjs');
const legacy=fs.readFileSync(process.argv[2]);
const adapter=fs.readFileSync(path.join(__dirname,'../board-modular/compatibility/public-async-adapter.cjs'));
const kp=Object.fromEntries(['review','bootstrap','core','board'].map(k=>[k,crypto.generateKeyPairSync('ed25519')]));
const keys=Object.fromEntries(Object.entries(kp).map(([k,p])=>[k,p.publicKey.export({type:'spki',format:'pem'})]));
const pins=Object.fromEntries(Object.entries(keys).map(([k,p])=>[k,v.fingerprint(p)]));
const sign=(m,k)=>crypto.sign(null,v.canonical(k,m),kp[k].privateKey).toString('base64');
const bytes={supervisor:Buffer.from('inert original supervisor'),updater:Buffer.from('inert original updater'),launcher:Buffer.from('inert launcher'),active:Buffer.from('{"version":"1.4.2"}'),package:Buffer.from('inert installer package'),core:Buffer.from('inert signed core'),board:Buffer.from('inert board'),adapter,legacy};
const hash=n=>v.sha(bytes[n]);
function make(o){
 const review={schema:1,purpose:'local-exact-input-review',sequence:1,engine:'1.1.0',abi:'async5-reviewed-public-adapter',active:'1.4.2',target:'1.4.3',supervisor:hash('supervisor'),updater:hash('updater'),launcher:hash('launcher')};review.signature=sign(review,'review');
 const release={schema:1,purpose:'independent-core-board-release',sequence:1,version:'1.4.3',coreDigest:hash('core'),boardSequence:2,boardDigest:hash('board'),adapterDigest:hash('adapter'),legacyDigest:hash('legacy')};release.coreSignature=sign(release,'core');release.boardSignature=sign(release,'board');
 const documents={review:JSON.stringify(review),release:JSON.stringify(release)};
 const bootstrap={schema:1,purpose:'windows-readonly-preparation',sequence:1,reviewDigest:v.sha(Buffer.from(documents.review)),releaseDigest:v.sha(Buffer.from(documents.release)),reviewKey:pins.review,bootstrapKey:pins.bootstrap,coreKey:pins.core,boardKey:pins.board,rootIdentity:o.rootIdentity,ownerSid:o.ownerSid,activeDigest:hash('active'),nodeDigest:o.nodeDigest,verifierDigest:o.verifierDigest,packageDigest:hash('package'),stopMode:'manual-stop-review-required'};bootstrap.signature=sign(bootstrap,'bootstrap');documents.bootstrap=JSON.stringify(bootstrap);
 return {observed:o,keys,pins,documents,packageHashes:{packageDigest:hash('package'),coreDigest:hash('core'),boardDigest:hash('board'),adapterDigest:hash('adapter'),legacyDigest:hash('legacy')}};
}
const observed={rootIdentity:'fixture',ownerSid:'fixture',active:'1.4.2',activeDigest:hash('active'),supervisor:hash('supervisor'),updater:hash('updater'),launcher:hash('launcher'),nodeDigest:hash('core'),verifierDigest:hash('board')};
const record=make(observed);assert.deepEqual(v.verify(record),{state:'readonly-verified',permissionToStop:false,permissionToInstall:false,active:'1.4.2',target:'1.4.3'});
for(const [object,key,value] of [['observed','supervisor',hash('board')],['observed','active','1.4.1'],['observed','rootIdentity','changed'],['observed','ownerSid','other'],['observed','nodeDigest',hash('board')],['packageHashes','packageDigest',hash('core')],['packageHashes','boardDigest',hash('core')],['pins','review',pins.bootstrap],['keys','core',keys.board],['documents','review','{}']]){
 const bad=structuredClone(record);bad[object][key]=value;assert.throws(()=>v.verify(bad));
}
// Exercise the real CLI transport, not just the imported verifier. A synthetic
// Unicode signed record verifies byte-preserving UTF-8 on both runner OSes.
const fixtureWire=Buffer.from(JSON.stringify(make({...observed,rootIdentity:'fixture-Japanese-検証'})),'utf8');
const cli=input=>spawnSync(process.execPath,[path.join(__dirname,'verify-readiness.cjs')],{input,encoding:'utf8',timeout:10000});
const wireOK=cli(fixtureWire);assert.equal(wireOK.status,0);assert.equal(wireOK.stdout.trim(),'READONLY_SCOPE_VERIFIED_NO_STOP_NO_INSTALL');assert.equal(wireOK.stderr,'');
for(const [raw,code] of [[Buffer.concat([Buffer.from([0xef,0xbb,0xbf]),fixtureWire]),32],[Buffer.from(fixtureWire.toString('utf8'),'utf16le'),33],[Buffer.concat([fixtureWire,fixtureWire]),35],[fixtureWire.subarray(0,fixtureWire.length-1),35],[Buffer.concat([fixtureWire,Buffer.from([0xff])]),33],[Buffer.concat([fixtureWire,Buffer.from([0])]),34],[Buffer.alloc(1048577,0x20),19],[Buffer.from(''),31]]){
 const result=cli(raw);assert.equal(result.status,code);assert.equal(result.stdout,'');assert.equal(result.stderr,'');
}
const extra=cli(Buffer.from(JSON.stringify({...record,unexpected:true})));assert.notEqual(extra.status,0);assert.equal(extra.stdout,'');assert.equal(extra.stderr,'');
console.log('PASS strict one-document UTF-8 CLI transport, BOM/UTF16/extra/truncated/invalid/oversize refusal, fixed marker only');
const feed=require('./verify-feed-batch.cjs');
const feedPair=(service,bytes)=>{const manifest={service,abi:1,sequence:3,...(service==='core'?{from:'1.4.2',to:'1.4.3'}:{}),sha256:v.sha(bytes)};manifest.signature=crypto.sign(null,feed.canonical(manifest),kp[service].privateKey).toString('base64');return {manifest,bytes,publicKey:keys[service]}};
const batch={approvedPins:{core:pins.core,board:pins.board},approvedDigests:{core:hash('core'),board:hash('board')},core:feedPair('core',bytes.core),board:feedPair('board',bytes.board),states:{core:{floor:1,seen:2,version:'1.4.2'},board:{floor:1,seen:2}}};
assert.deepEqual(feed.verifyBatch(batch).map(x=>[x.manifestName,x.packageName]),[['core-manifest.json','core-v1.4.3.json'],['board-manifest.json','board-v3.cjs']]);assert.throws(()=>feed.verifyBatch({...batch,states:{...batch.states,board:{floor:1,seen:3}}}));assert.throws(()=>feed.verifyBatch({...batch,approvedDigests:{...batch.approvedDigests,core:hash('board')}}));
if(process.platform==='win32'){
 assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
 const temp=fs.mkdtempSync(path.join(process.env.ProgramFiles,'protected-maintenance-proof-'));
 const root=path.join(temp,'install'),folder=path.join(temp,'review'),tool=path.join(temp,'tool');
 const ps=(script,args=[])=>spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,...args],{encoding:'utf8',timeout:120000,env:{...process.env,RANKING_PROTECTED_MIGRATION_FIXTURE:'1',TEMP:process.env.ProgramFiles,TMP:process.env.ProgramFiles,PSModulePath:path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','Modules')}});
 try{
  const orig=path.join(__dirname,'../protected-windows-migration'),token=crypto.randomBytes(16).toString('hex');
  const protectedAcl=ps(path.join(orig,'protect-test-folder.ps1'),[temp]);assert.equal(protectedAcl.status,0,protectedAcl.stderr);
  fs.mkdirSync(path.join(root,'.updates'),{recursive:true});fs.mkdirSync(folder);fs.mkdirSync(tool);
  const write=(d,n,b)=>fs.writeFileSync(path.join(d,n),b);
  write(root,'supervisor.cjs',bytes.supervisor);write(root,'updater.cjs',bytes.updater);write(root,'start.cmd',bytes.launcher);write(root,'.updates/active.json',bytes.active);write(root,'offline-protected-fixture.json',JSON.stringify({token}));write(root,'autostart-fixture.json','inert startup');write(root,'board.sqlite','preserve');write(root,'ban.sqlite','preserve');
  for(const f of ['ReadOnly-Check.ps1','verify-readiness.cjs'])fs.copyFileSync(path.join(__dirname,f),path.join(tool,f));
  const node=path.join(tool,'node.exe');fs.copyFileSync(process.execPath,node);
  const pin=v.sha(fs.readFileSync(node)),verifier=v.sha(fs.readFileSync(path.join(tool,'verify-readiness.cjs')));
  const snap=ps(path.join(orig,'protected-readonly.ps1'),['-Root',root,'-ReviewFolder',folder,'-FixtureToken',token,'-Snapshot']);assert.equal(snap.status,0,snap.stderr);
  const info=JSON.parse(snap.stdout.trim()),signed=make({...observed,rootIdentity:info.rootIdentity,ownerSid:info.ownerSid,nodeDigest:pin,verifierDigest:verifier});
  for(const [name,key] of Object.entries(keys))write(folder,name+'-public.pem',key);
  for(const [name,doc] of Object.entries(signed.documents))write(folder,name+'.json',doc);
  for(const [name,k] of Object.entries({'installer-package.bin':'package','core-bundle.json':'core','board-module.cjs':'board','public-async-adapter.cjs':'adapter','public-legacy.cjs':'legacy'}))write(folder,name,bytes[k]);
  const args=['-Root',root,'-ReviewFolder',folder,'-NodePath',node,'-NodeSha256',pin,'-VerifierSha256',verifier,'-ReviewFingerprint',pins.review,'-BootstrapFingerprint',pins.bootstrap,'-CoreFingerprint',pins.core,'-BoardFingerprint',pins.board];
  const check=()=>ps(path.join(tool,'ReadOnly-Check.ps1'),args);
  const snapshot=()=>Object.fromEntries(['supervisor.cjs','updater.cjs','start.cmd','.updates/active.json','board.sqlite','ban.sqlite'].map(n=>[n,v.sha(fs.readFileSync(path.join(root,n)))]));
  const before=snapshot(),ok=check();assert.equal(ok.status,0,ok.stderr);assert.equal(ok.stdout.trim(),'READONLY_SCOPE_VERIFIED_NO_STOP_NO_INSTALL');assert.deepEqual(snapshot(),before);
  write(folder,'board-module.cjs','changed');assert.notEqual(check().status,0);assert.deepEqual(snapshot(),before);write(folder,'board-module.cjs',bytes.board);
  write(root,'updater.cjs','changed');const changed=snapshot();assert.notEqual(check().status,0);assert.deepEqual(snapshot(),changed);
 }finally{fs.rmSync(temp,{recursive:true,force:true,maxRetries:3})}
}
console.log('PASS exact independent review/bootstrap/core/board preparation, tamper rejection, no permission or mutation');
