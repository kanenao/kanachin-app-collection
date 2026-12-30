'use strict';
// Separate trusted input-review envelope. Synthetic fixtures only, never an installer.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),abi=require('./contract.cjs');
const DIGEST=/^[a-f0-9]{64}$/,VERSION=/^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
const ROLE='kanachin-offline-exact-input-review-v1',BOOT='kanachin-offline-reviewed-bootstrap-v1';
const inputFields=['schema','purpose','sequence','engineVersion','updaterAbi','expectedActive','targetVersion','supervisorSha256','updaterSha256','launcherSha256','signature'];
const bootFields=['schema','purpose','sequence','reviewDigest','reviewKeyFingerprint','bootstrapKeyFingerprint','stageScopeDigest','engineVersion','updaterAbi','expectedActive','targetVersion','signature'];
function fields(m,keys){if(!m||Object.getPrototypeOf(m)!==Object.prototype||Object.keys(m).length!==keys.length||keys.some(k=>!Object.hasOwn(m,k)))throw Error('unexpected signed fields')}
function fingerprint(key){return abi.sha(crypto.createPublicKey(key).export({type:'spki',format:'der'}))}
function inputCanonical(m){return Buffer.from(JSON.stringify([ROLE,...inputFields.slice(0,-1).map(k=>m[k])]))}
function bootCanonical(m){return Buffer.from(JSON.stringify([BOOT,...bootFields.slice(0,-1).map(k=>m[k])]))}
function sig(m,canon,key){if(typeof m.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(m.signature)||!crypto.verify(null,canon(m),crypto.createPublicKey(key),Buffer.from(m.signature,'base64')))throw Error('signature rejected')}
function signedDigest(m,canon){return abi.sha(Buffer.concat([canon(m),Buffer.from(m.signature,'base64')]))}
function readFixed(root,name){const f=path.join(root,name),st=fs.lstatSync(f);if(!st.isFile()||st.size<1||st.size>262144)throw Error('unsafe fixed input');return fs.readFileSync(f)}
function verifyReviewedFixture({root,token,review,bootstrap,scope,reviewKey,bootstrapKey,trustedReviewFingerprint,trustedBootstrapFingerprint}){
 if(process.env.RANKING_OFFLINE_TEST!=='1'||typeof token!=='string'||!/^[a-f0-9]{32}$/.test(token))throw Error('offline fixture only');
 root=fs.realpathSync(root);if(JSON.parse(readFixed(root,'offline-abi-fixture.json')).token!==token)throw Error('fixture token mismatch');
 fields(review,inputFields);fields(bootstrap,bootFields);
 fields(scope,['schema','sequence','updaterSha256','abi','from','release','firstDelayMs','checkMs','failedVersionCooldownMs','boardCheckMs','signature']);fields(scope.release,['schema','channel','version','bundle','sha256']);
 if(!DIGEST.test(trustedReviewFingerprint||'')||!DIGEST.test(trustedBootstrapFingerprint||'')||trustedReviewFingerprint===trustedBootstrapFingerprint||fingerprint(reviewKey)!==trustedReviewFingerprint||fingerprint(bootstrapKey)!==trustedBootstrapFingerprint)throw Error('independent trusted roles required');
 if(review.schema!==1||review.purpose!=='synthetic-async5-input-only'||review.sequence!==1||review.engineVersion!=='1.1.0'||review.updaterAbi!=='async5-synthetic'||!VERSION.test(review.expectedActive||'')||!VERSION.test(review.targetVersion||'')||!['supervisorSha256','updaterSha256','launcherSha256'].every(k=>DIGEST.test(review[k]||'')))throw Error('unsupported reviewed input scope');
 sig(review,inputCanonical,reviewKey);
 if(bootstrap.schema!==1||bootstrap.purpose!=='synthetic-async5-bootstrap-only'||bootstrap.sequence!==1||bootstrap.reviewDigest!==signedDigest(review,inputCanonical)||bootstrap.reviewKeyFingerprint!==trustedReviewFingerprint||bootstrap.bootstrapKeyFingerprint!==trustedBootstrapFingerprint||bootstrap.stageScopeDigest!==signedDigest(scope,abi.canonical))throw Error('bootstrap binding mismatch');
 for(const k of ['engineVersion','updaterAbi','expectedActive','targetVersion'])if(bootstrap[k]!==review[k])throw Error('bootstrap input profile mismatch');
 sig(bootstrap,bootCanonical,bootstrapKey);
 sig(scope,abi.canonical,bootstrapKey);
 if(scope.updaterSha256!==review.updaterSha256||scope.abi!==review.updaterAbi||scope.from!==review.expectedActive||scope.release?.version!==review.targetVersion)throw Error('stage scope mismatch');
 // Complete fixed pair + launcher is required before the harness can use
 // its inert synthetic ABI object. This never requires these files as code.
 const supervisor=readFixed(root,'supervisor.cjs'),updater=readFixed(root,'updater.cjs'),launcher=readFixed(root,'start.cmd');
 if(abi.sha(supervisor)!==review.supervisorSha256||abi.sha(updater)!==review.updaterSha256||abi.sha(launcher)!==review.launcherSha256)throw Error('exact input bytes mismatch');
 return {root,updater};
}
async function stageReviewedFixture(args){
 const verified=verifyReviewedFixture(args);
 if(args.engine.readState(verified.root)!==args.review.expectedActive)throw Error('actual active differs from reviewed scope');
 return abi.stage({root:verified.root,token:args.token,engine:args.engine,engineBytes:verified.updater,scope:args.scope,raw:args.raw,key:args.bootstrapKey,trustedSyntheticDigest:args.review.updaterSha256,validateAsync:args.validateAsync});
}
module.exports={fingerprint,inputCanonical,bootCanonical,signedDigest,verifyReviewedFixture,stageReviewedFixture};
