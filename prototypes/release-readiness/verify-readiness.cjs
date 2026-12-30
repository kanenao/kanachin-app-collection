'use strict';
// Preparation-only cryptographic gate. Never starts, changes or installs anything.
const crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const HEX=/^[a-f0-9]{64}$/, VER=/^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
const fields={
 review:['schema','purpose','sequence','engine','abi','active','target','supervisor','updater','launcher','signature'],
 bootstrap:['schema','purpose','sequence','reviewDigest','reviewKey','bootstrapKey','coreKey','boardKey','rootIdentity','ownerSid','activeDigest','releaseDigest','nodeDigest','verifierDigest','packageDigest','stopMode','signature'],
 release:['schema','purpose','sequence','version','coreDigest','boardSequence','boardDigest','adapterDigest','legacyDigest','coreSignature','boardSignature']
};
function exact(o,f){assert(o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===f.length&&f.every(k=>Object.hasOwn(o,k)),'exact record required')}
function fingerprint(pem){const k=crypto.createPublicKey(pem);assert.equal(k.asymmetricKeyType,'ed25519');return sha(k.export({type:'spki',format:'der'}))}
const canonical=(role,m)=>Buffer.from(JSON.stringify(['kanachin-release-readiness-v1',role,...fields[role==='core'||role==='board'?'release':role].filter(k=>!k.toLowerCase().endsWith('signature')).map(k=>m[k])]));
function signature(m,role,key){const s=m[role==='core'||role==='board'?role+'Signature':'signature'];assert(typeof s==='string'&&/^[A-Za-z0-9+/]{86}==$/.test(s)&&crypto.verify(null,canonical(role,m),crypto.createPublicKey(key),Buffer.from(s,'base64')),'signature rejected')}
let verificationStage=10;
function verify(input){
 verificationStage=10;
 exact(input,['observed','pins','keys','documents','packageHashes']);
 const {observed:o,pins,keys,documents:d,packageHashes:p}=input;
 exact(o,['rootIdentity','ownerSid','supervisor','updater','launcher','active','activeDigest','nodeDigest','verifierDigest']);exact(d,['review','bootstrap','release']);exact(p,['packageDigest','coreDigest','boardDigest','adapterDigest','legacyDigest']);
 verificationStage=20;exact(pins,['review','bootstrap','core','board']);verificationStage=21;exact(keys,['review','bootstrap','core','board']);verificationStage=22;
 assert(Object.values(pins).every(x=>HEX.test(x))&&new Set(Object.values(pins)).size===4,'independent externally approved pins required');
 for(const [i,x] of Object.keys(pins).entries()){verificationStage=23+i;assert.equal(fingerprint(keys[x]),pins[x]);}
 verificationStage=11;
 const r=JSON.parse(d.review),b=JSON.parse(d.bootstrap),rel=JSON.parse(d.release);exact(r,fields.review);exact(b,fields.bootstrap);exact(rel,fields.release);
 assert(r.schema===1&&r.purpose==='local-exact-input-review'&&r.sequence===1&&r.engine==='1.1.0'&&r.abi==='async5-reviewed-public-adapter'&&VER.test(r.active)&&VER.test(r.target)&&r.active!==r.target);
 assert(b.schema===1&&b.purpose==='windows-readonly-preparation'&&b.sequence===1&&b.stopMode==='manual-stop-review-required');
 assert(rel.schema===1&&rel.purpose==='independent-core-board-release'&&Number.isSafeInteger(rel.sequence)&&rel.sequence>0&&Number.isSafeInteger(rel.boardSequence)&&rel.boardSequence>0);
 verificationStage=12;
 for(const [m,role,key] of [[r,'review',keys.review],[b,'bootstrap',keys.bootstrap],[rel,'core',keys.core],[rel,'board',keys.board]])signature(m,role,key);
 verificationStage=13;
 assert.equal(b.reviewDigest,sha(Buffer.from(d.review)));assert.equal(b.releaseDigest,sha(Buffer.from(d.release)));
 for(const x of Object.keys(pins))assert.equal(b[x+'Key'],pins[x]);
 verificationStage=14;
 for(const x of ['supervisor','updater','launcher']){assert(HEX.test(r[x]));assert.equal(r[x],o[x])}
 assert.equal(r.active,o.active);assert.equal(r.target,rel.version);
 verificationStage=15;
 for(const x of ['rootIdentity','ownerSid']){assert(typeof b[x]==='string'&&b[x].length<=128&&b[x].length>0);assert.equal(b[x],o[x])}
 verificationStage=16;
 for(const x of ['activeDigest','nodeDigest','verifierDigest']){assert(HEX.test(b[x]));assert.equal(b[x],o[x])}
 verificationStage=17;
 assert(HEX.test(b.packageDigest));assert.equal(b.packageDigest,p.packageDigest);
 for(const x of ['coreDigest','boardDigest','adapterDigest','legacyDigest']){assert(HEX.test(rel[x]));assert.equal(rel[x],p[x])}
 // The async adapter must be based on the exact independent public legacy source.
 assert.equal(rel.legacyDigest,'a6f363e13f1e0c760b8efe3729158fa95c5ce593bde10ecdd92a4140e2b97290');
 return Object.freeze({state:'readonly-verified',permissionToStop:false,permissionToInstall:false,active:r.active,target:r.target});
}
// The pipe is one bounded UTF-8 JSON document. Don't accept BOMs, lossy
// replacement, UTF-16, concatenated documents or partial/oversized input.
function decodeRecord(raw){
 verificationStage=31;assert(Buffer.isBuffer(raw)&&raw.length>=1&&raw.length<=1048576,'invalid transport');
 verificationStage=32;assert(!(raw[0]===0xef&&raw[1]===0xbb&&raw[2]===0xbf),'unexpected BOM');
 verificationStage=33;const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);
 verificationStage=34;assert(!text.includes('\u0000'),'invalid transport');
 verificationStage=35;return JSON.parse(text);
}
if(require.main===module){
 let length=0,failed=false;const parts=[];
 function reject(){failed=true;process.exitCode=19;process.stdin.destroy()}
 process.stdin.on('data',chunk=>{if(failed)return;length+=chunk.length;if(length>1048576)return reject();parts.push(chunk)});
 process.stdin.on('error',reject);
 process.stdin.on('end',()=>{if(failed)return;try{verificationStage=19;verify(decodeRecord(Buffer.concat(parts,length)));console.log('READONLY_SCOPE_VERIFIED_NO_STOP_NO_INSTALL')}catch{process.exitCode=verificationStage}});
}
module.exports={sha,fingerprint,canonical,verify,decodeRecord};
