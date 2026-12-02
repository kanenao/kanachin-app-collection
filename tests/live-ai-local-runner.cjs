'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {readLocalSnapshot,createLocalRunner,savePrivateView}=require('../tools/live-ai-local-runner.cjs');
(async()=>{
 let url,opts;
 assert.deepEqual(await readLocalSnapshot(8080,async(u,o)=>{url=u;opts=o;return new Response('{"ok":true}',{headers:{'content-type':'application/json'}});}),{ok:true});
 assert.equal(url,'http://127.0.0.1:8080/api/rankings');assert.equal(opts.redirect,'error');
 await assert.rejects(()=>readLocalSnapshot(0));await assert.rejects(()=>readLocalSnapshot(8080,async()=>new Response('not json',{headers:{'content-type':'text/html'}})));
 await assert.rejects(()=>readLocalSnapshot(8080,async()=>new Response('x'.repeat(4*1024*1024+1),{headers:{'content-type':'application/json'}})));
 let now=1000000,calls=0,accepted=0,ticks=0,down=false,release;
 const q={replace(inputs,at){accepted++;return inputs.length===1&&at===now;},async tick(){ticks++;return {status:'draft'};},view(){return {publication:'review-required',drafts:[]};}};
 const a={convert(s,t){return s.valid?{inputs:[{}],observedAt:t}:null;}};
 const read=async()=>{calls++;if(down)throw Error('offline');return {valid:true};};
 const disabled=createLocalRunner({enabled:false,queue:q,adapter:a,read,clock:()=>now});
 assert.equal((await disabled.cycle()).status,'disabled');assert.equal(calls,0);
 const runner=createLocalRunner({enabled:true,port:8080,queue:q,adapter:a,read,clock:()=>now});
 assert.equal((await runner.cycle()).status,'draft');assert.equal(runner.view().sourceStatus,'ok');assert.equal(ticks,1);
 down=true;now+=15000;assert.equal((await runner.cycle()).status,'unavailable');assert.equal(runner.view().sourceStatus,'unavailable');assert.equal(ticks,1);
 const slow=createLocalRunner({enabled:true,queue:q,adapter:a,read:()=>new Promise(r=>{release=r;}),clock:()=>now});const p=slow.cycle();assert.equal((await slow.cycle()).status,'busy');release({valid:true});assert.equal((await p).status,'draft');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ai-draft-'));
 try{savePrivateView(dir,runner.view());const file=path.join(dir,'live-ai-drafts.json');assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).publication,'review-required');savePrivateView(dir,{publication:'review-required',drafts:[],checkedAt:now});assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).checkedAt,now);assert.deepEqual(fs.readdirSync(dir),['live-ai-drafts.json']);}finally{fs.rmSync(dir,{recursive:true,force:true});}
 console.log('AI local runner: opt-in, local-only fetch, response limits, failure, serialization and atomic private output passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
