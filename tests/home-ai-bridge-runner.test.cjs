'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createBridgeRunner,writeAtomic,readJson}=require('../ranking-research/home-ai-bridge-runner.cjs');
(async()=>{
 let now=1800000000000,release,hold=false,saved,failed=false;
 const row={id:'lv123',userId:'123',providerKind:'user',startedAt:now-600000,comments:1,commentsAt:now};
 const snapshot={status:'ok',niconicoStale:false,niconicoFetchedAt:now,niconico:[row]};
 let policy={schema:1,generatedAt:now,permissions:[{platform:'niconico',channelId:'123',editorialAllowed:true}],clips:[]};
 const runner=createBridgeRunner({clock:()=>now,loadSnapshot:async()=>{if(failed)throw Error('unavailable');if(hold)await new Promise(r=>{release=r;});return snapshot;},loadPolicy:async()=>policy,write:async x=>{saved=x;}});
 assert.equal((await runner.tick()).observations,1);assert.equal(saved.observations[0].editorialAllowed,true);assert.equal(saved.validUntil,now+60000);
 hold=true;const p=runner.tick();assert.equal((await runner.tick()).status,'busy');release();await p;hold=false;
 policy=null;assert.equal((await runner.tick()).observations,0);
 failed=true;assert.equal((await runner.tick()).observations,0);
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ai-bridge-'));try{
 const file=path.join(dir,'input.json');await writeAtomic(file,saved);assert.deepEqual(await readJson(file),saved);
 await writeAtomic(file,{schema:1,generatedAt:now,observations:[],clips:[]});assert.equal((await readJson(file)).schema,1);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
 console.log('Bridge runner: serialization, fail closed, atomic file output PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});
