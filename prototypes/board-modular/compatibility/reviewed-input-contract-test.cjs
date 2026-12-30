'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const abi=require('./contract.cjs'),r=require('./reviewed-input-contract.cjs');
process.env.RANKING_OFFLINE_TEST='1';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'offline-reviewed-input-'));
const token=crypto.randomBytes(16).toString('hex'),boot=crypto.generateKeyPairSync('ed25519'),reviewer=crypto.generateKeyPairSync('ed25519'),unknown=crypto.generateKeyPairSync('ed25519');
const pub=k=>k.publicKey.export({type:'spki',format:'pem'}),sign=(m,canon,k)=>({...m,signature:crypto.sign(null,canon(m),k.privateKey).toString('base64')});
const bootKey=pub(boot),reviewKey=pub(reviewer),bootsig=r.fingerprint(bootKey),reviewsig=r.fingerprint(reviewKey);
const files={'supervisor.cjs':Buffer.from('synthetic supervisor identity; never evaluated'),'updater.cjs':Buffer.from('synthetic async5 identity; independent test double, not code'),'start.cmd':Buffer.from('synthetic launcher identity; never executed')};
function fixture(){
 const root=fs.mkdtempSync(path.join(dir,'case-'));fs.writeFileSync(path.join(root,'offline-abi-fixture.json'),JSON.stringify({token}));
 for(const [n,v] of Object.entries(files))fs.writeFileSync(path.join(root,n),v);
 fs.mkdirSync(path.join(root,'.updates'));fs.writeFileSync(path.join(root,'.updates','active.json'),JSON.stringify({version:'1.4.2'}));return root;
}
const hash=abi.sha,active=root=>JSON.parse(fs.readFileSync(path.join(root,'.updates','active.json'),'utf8')).version;
const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false};
let validationCount=0,stagingCount=0;
const engine={BASE:'https://offline-fixture.invalid/',readState:active,newer,manifest:m=>m,async prepare(root,from,fetcher,validate,release){assert.equal(arguments.length,5);assert.equal(active(root),from);const response=await fetcher(engine.BASE+release.bundle);const bytes=Buffer.from(await response.arrayBuffer());assert.equal(hash(bytes),release.sha256);const tmp=fs.mkdtempSync(path.join(root,'.updates','synthetic-'));try{fs.writeFileSync(path.join(tmp,'candidate.json'),bytes);await validate(tmp);fs.renameSync(tmp,path.join(root,'.updates','v'+release.version));stagingCount++;return release.version}finally{fs.rmSync(tmp,{recursive:true,force:true})}}};
function packageScope(){
 const raw=Buffer.from(JSON.stringify({schema:1,version:'1.4.3',inert:'fixture'}));
 const scope=sign({schema:1,sequence:1,updaterSha256:hash(files['updater.cjs']),abi:'async5-synthetic',from:'1.4.2',release:{schema:1,channel:'stable',version:'1.4.3',bundle:'v1.4.3.json',sha256:hash(raw)},...abi.POLICY},abi.canonical,boot);
 const review=sign({schema:1,purpose:'synthetic-async5-input-only',sequence:1,engineVersion:'1.1.0',updaterAbi:'async5-synthetic',expectedActive:'1.4.2',targetVersion:'1.4.3',supervisorSha256:hash(files['supervisor.cjs']),updaterSha256:hash(files['updater.cjs']),launcherSha256:hash(files['start.cmd'])},r.inputCanonical,reviewer);
 const bootstrap=bind(review,scope);
 return {scope,raw,review,bootstrap};
}
function bind(review,scope,extra={}){return sign({schema:1,purpose:'synthetic-async5-bootstrap-only',sequence:1,reviewDigest:r.signedDigest(review,r.inputCanonical),reviewKeyFingerprint:reviewsig,bootstrapKeyFingerprint:bootsig,stageScopeDigest:r.signedDigest(scope,abi.canonical),engineVersion:review.engineVersion,updaterAbi:review.updaterAbi,expectedActive:review.expectedActive,targetVersion:review.targetVersion,...extra},r.bootCanonical,boot)}
const args=(root,pkg=packageScope())=>({root,token,...pkg,reviewKey,bootstrapKey:bootKey,trustedReviewFingerprint:reviewsig,trustedBootstrapFingerprint:bootsig,engine,validateAsync:async d=>{await new Promise(r=>setTimeout(r,10));assert(fs.existsSync(path.join(d,'candidate.json')));validationCount++}});
(async()=>{
 const good=fixture(),before=fs.readFileSync(path.join(good,'.updates','active.json'));assert.deepEqual(await r.stageReviewedFixture(args(good)),{prepared:'1.4.3',active:'1.4.2',fetches:1,abi:'async5-synthetic'});assert.equal(stagingCount,1);assert.equal(validationCount,1);assert(fs.existsSync(path.join(good,'.updates','v1.4.3','candidate.json')));assert.deepEqual(fs.readFileSync(path.join(good,'.updates','active.json')),before);
 const bad=fixture(),pkg=packageScope();
 const denied=async(over,pattern)=>assert.rejects(r.stageReviewedFixture({...args(bad,pkg),...over}),pattern);
 await denied({reviewKey:pub(unknown)},/trusted roles/);
 await denied({reviewKey:bootKey,trustedReviewFingerprint:bootsig},/trusted roles/);
 const untrusted=sign({...pkg.review},r.inputCanonical,unknown);await denied({review:untrusted,bootstrap:bind(untrusted,pkg.scope)},/signature rejected/);
 const wrongPurpose=sign({...pkg.review,purpose:'production'},r.inputCanonical,reviewer);await denied({review:wrongPurpose,bootstrap:bind(wrongPurpose,pkg.scope)},/unsupported/);
 const wrongABI=sign({...pkg.review,updaterAbi:'sync4'},r.inputCanonical,reviewer);await denied({review:wrongABI,bootstrap:bind(wrongABI,pkg.scope)},/unsupported/);
 const changedVersion=sign({...pkg.review,engineVersion:'1.2.0'},r.inputCanonical,reviewer);await denied({review:changedVersion},/unsupported/);
 const wrongPointerScope=sign({...pkg.review,expectedActive:'1.4.1'},r.inputCanonical,reviewer);await denied({review:wrongPointerScope,bootstrap:bind(wrongPointerScope,pkg.scope)},/stage scope mismatch/);
 const unknownBytes=sign({...pkg.review,updaterSha256:'0'.repeat(64)},r.inputCanonical,reviewer);await denied({review:unknownBytes,bootstrap:bind(unknownBytes,pkg.scope)},/stage scope mismatch/);
 const other=fixture();fs.writeFileSync(path.join(other,'supervisor.cjs'),'wrong input');await assert.rejects(r.stageReviewedFixture(args(other,pkg)),/exact input bytes mismatch/);
 const other2=fixture();fs.writeFileSync(path.join(other2,'updater.cjs'),'wrong input');await assert.rejects(r.stageReviewedFixture(args(other2,pkg)),/exact input bytes mismatch/);
 const other3=fixture();fs.writeFileSync(path.join(other3,'start.cmd'),'wrong input');await assert.rejects(r.stageReviewedFixture(args(other3,pkg)),/exact input bytes mismatch/);
 const other4=fixture();fs.writeFileSync(path.join(other4,'.updates','active.json'),JSON.stringify({version:'1.4.1'}));await assert.rejects(r.stageReviewedFixture(args(other4,pkg)),/actual active differs/);
 if(process.platform!=='win32'){const unsafe=fixture();fs.unlinkSync(path.join(unsafe,'updater.cjs'));fs.symlinkSync(path.join(good,'updater.cjs'),path.join(unsafe,'updater.cjs'));await assert.rejects(r.stageReviewedFixture(args(unsafe,pkg)),/unsafe fixed input/)}
 await denied({bootstrap:{...pkg.bootstrap,extra:true}},/unexpected signed fields/);
 await denied({scope:{...pkg.scope,extra:true}},/unexpected signed fields/);
 assert.equal(stagingCount,1);assert.equal(validationCount,1);
 console.log('PASS independent input-review and bootstrap trust, exact fixed three-file binding, signed explicit ABI/version/active, async staging with active preserved, unknown/changed inputs rejected');
})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:10,retryDelay:100}));
