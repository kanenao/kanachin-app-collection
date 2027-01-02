import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {patchHomeWrapper938,patchCompiledKick938} from './kick-timeout-patch-938.mjs';
const base=fs.readFileSync('live-ranking-updates/v1.4.11.json');
assert.equal(createHash('sha256').update(base).digest('hex'),'0c68fab479872d9efea0604bd47123faf0ecfeeb72d80e566ae253df14563377');
const raw=JSON.parse(base).files['server.cjs'],patched=patchHomeWrapper938(raw);
assert.notEqual(raw,patched);new Function('require','module','__dirname','__filename',patched);
assert.throws(()=>patchHomeWrapper938(raw.replace('module._compile(source0,__filename);','')),/anchor mismatch/);
assert.throws(()=>patchHomeWrapper938(raw.replace("Number(delay)<=120000?15000:delay;","Number(delay)<=120000?120000:delay;")),/unexpected base wrapper/);
const fixture=`
const publicRows={kick:{at:1,source:'Kick公式API'}},errors={};let behavior='success',requests=0,delayOverride=null;
const sleep=()=>Promise.resolve();
function timeout(){return new DOMException('The operation was aborted due to timeout','TimeoutError');}
async function updateDirectNico(){return 120000;}
async function reader(){
 requests++;
 if(behavior==='success')return JSON.stringify({data:[]});
 if(behavior==='other-then-timeout'&&requests%2===1)throw Object.assign(Error('HTTP 429'),{retryAfter:300});
 if(['timeout','other-then-timeout','fallback-timeout','long-timeout'].includes(behavior))throw timeout();
 if(behavior==='generic-timeout')throw Error('The operation was aborted due to timeout');
 if(behavior==='retry-after-timeout')throw Object.assign(timeout(),{retryAfter:300});
 throw Error(behavior);
}
async function readKickV2152(url,options,reader){const target={href:url};const payload=JSON.parse(await reader(target.href,options));if(!Array.isArray(payload.data))throw Error('shape');return payload;}
async function legacyKickUpdate152(kind){
 try{
  if(behavior==='token-timeout')throw timeout();
  if(behavior==='other-then-timeout')try{await readKickV2152('https://api.kick.com/public/v2/livestreams',{},reader);}catch{}
  await readKickV2152('https://api.kick.com/public/v2/livestreams',{},reader);
  publicRows.kick={at:publicRows.kick.at+1,source:'Kick公式API'};delete errors.kick;return delayOverride??120000;
 }catch(e){errors.kick=e.message;
  if(behavior==='fallback-timeout')publicRows.kick={at:publicRows.kick.at+1,source:'fallback'};
  return delayOverride??300000;
 }
}
async function directUpdate(kind){if(kind==='niconico')return updateDirectNico();const before=publicRows.kick?.at;const delay=await legacyKickUpdate152(kind);return publicRows.kick?.at&&publicRows.kick.at!==before&&publicRows.kick.source==='Kick公式API'&&Number(delay)<=120000?15000:delay;}
return {step:(b,d=null)=>{behavior=b;delayOverride=d;if(b==='other-then-timeout')requests=0;return directUpdate('kick');},nico:()=>directUpdate('niconico'),requests:()=>requests};
`;
assert.throws(()=>patchCompiledKick938(fixture.replace('const payload=JSON.parse(await reader(target.href,options));',' const payload=JSON.parse(\'{}\');')),/anchor mismatch/);
const run=new Function('require',patchCompiledKick938(fixture))(createRequire(import.meta.url));
assert.equal(await run.step('success'),15000);
assert.equal(await run.step('timeout'),30000);
assert.equal(await run.step('timeout'),60000);
assert.equal(await run.step('timeout'),120000);
assert.equal(await run.step('timeout'),300000);
assert.equal(await run.step('timeout'),300000);
assert.equal(await run.step('success'),15000);
for(const b of ['HTTP 401','HTTP 403','HTTP 429','HTTP 500','generic-timeout','retry-after-timeout','token-timeout','other-then-timeout','fallback-timeout'])assert.equal(await run.step(b),300000,b);
assert.equal(await run.step('long-timeout',420000),420000);
assert.equal(await run.step('success',420000),420000);
assert.equal(await run.step('timeout'),30000);
assert.equal(await run.nico(),120000);
console.log('Exact bundle anchor, typed official timeout only, 30/60/120/300s, unchanged HTTP/retry-after/fallback/Nico and reset PASS');
