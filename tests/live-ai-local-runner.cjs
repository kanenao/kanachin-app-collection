'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {readLocalSnapshot,readCommentSummaries,createLocalRunner,savePrivateView,readPrivateMedia,attachJournalism}=require('../tools/live-ai-local-runner.cjs');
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
 const fallback=createLocalRunner({enabled:true,queue:q,adapter:a,read:async()=>({valid:true}),readComments:async()=>{throw Error('missing');},clock:()=>now});
 assert.equal((await fallback.cycle()).status,'draft');assert.equal(fallback.view().commentSourceStatus,'unavailable');assert.equal(fallback.view().sourceStatus,'ok');
 const mediaRunner=createLocalRunner({enabled:true,queue:q,adapter:{convert:()=>({inputs:[{platform:'kick',id:'alpha',startedAt:now-60000}],observedAt:now})},read:async()=>({}),journalismEnabled:true,readMedia:()=>[{key:'kick|alpha|'+(now-60000),optIn:true,mediaEvidence:{comments:{sessionKey:'kick|alpha|'+(now-60000)}}}],clock:()=>now});
 await mediaRunner.cycle();

 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ai-draft-'));
 try{const commentFile=path.join(dir,'live-ai-comment-summaries.json');await assert.rejects(()=>readCommentSummaries(dir));fs.writeFileSync(commentFile,JSON.stringify({schema:1,rows:[]}));assert.deepEqual(await readCommentSummaries(dir),{schema:1,rows:[]});fs.writeFileSync(commentFile,'x'.repeat(512*1024+1));await assert.rejects(()=>readCommentSummaries(dir));fs.unlinkSync(commentFile);const mediaFile=path.join(dir,'live-ai-media-evidence.json');fs.writeFileSync(mediaFile,JSON.stringify({schema:1,rows:[{key:'k',optIn:true}]}));assert.equal(readPrivateMedia(dir).length,1);fs.unlinkSync(mediaFile);assert.equal(attachJournalism([{platform:'kick',id:'alpha',startedAt:now-60000}],[{key:'kick|alpha|'+(now-60000),optIn:true,mediaEvidence:{comments:{}}}],now)[0].mediaOptIn,true);savePrivateView(dir,runner.view());const file=path.join(dir,'live-ai-drafts.json');assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).publication,'review-required');savePrivateView(dir,{publication:'review-required',drafts:[],checkedAt:now});assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).checkedAt,now);assert.deepEqual(fs.readdirSync(dir),['live-ai-drafts.json']);}finally{fs.rmSync(dir,{recursive:true,force:true});}
 console.log('AI local runner: opt-in, local-only fetch, response limits, failure, serialization and atomic private output passed');
})().catch(e=>{console.error(e);process.exitCode=1;});


const {buildPreview}=require('../tools/live-ai-preview.cjs');
const {reviewCandidates}=require('../tools/live-ai-approved-export.cjs');
const {rankDrafts}=require('../tools/live-ai-analysis.cjs');
const {evidence,validateDraft}=require('../tools/live-ai-analysis.cjs');
{
 const now=1800000000000;
 const mk=(id,points,withViewers=false)=>validateDraft({summary:'<script>alert(1)</script>'.replace(/[<>]/g,''),reason:'コメントの観測',scores:{content:null,comments:points,interaction:null,viewers:withViewers?10:null,change:null,support:null},references:['title','commentDelta',...(withViewers?['realViewers','powerViewers','viewerDelta']:[])]},evidence({platform:'kick',id,title:'番組 '+id,observedAt:now,startedAt:now-1000,stale:false,metrics:{commentDelta:10,...(withViewers?{viewers:100,realViewers:80,powerViewers:70,viewerDelta:10}:{})}},now),'test',now);
 const x=mk('first',18),y=mk('second',12),z=mk('other',20,true);
 const data={schema:1,publication:'review-required',sourceStatus:'ok',checkedAt:now,lastGood:now,model:'test',drafts:[y,z,x]};
 assert.ok(x&&y&&z);assert.equal(reviewCandidates(data,now).length,3);assert.ok(reviewCandidates(data,now).every(d=>d.kind==='ai-draft'&&d.publication==='review-required'));assert.deepEqual(rankDrafts(reviewCandidates(data,now),{platform:'kick',model:'test',coverage:['comments'],now}).map(d=>d.id),['first','second']);
 const h=buildPreview(data,now);
 assert.ok(h.includes('番組 first')&&h.includes('番組 second'));
 assert.ok(h.includes('比較可能 2件'));assert.ok(h.includes('比較可能 1件'));assert.ok(h.includes('18<small>/20'));
 assert.ok(h.includes('未承認'));assert.ok(!buildPreview({...data,sourceStatus:'unavailable'},now).includes('番組 first'));
 assert.ok(!buildPreview(data,now+90001).includes('番組 first'));
 const invalidPreview=buildPreview({...data,drafts:[{...x,id:'javascript:alert(1)'}]},now);assert.ok(!/href=[\"']javascript:/i.test(invalidPreview));assert.ok(!/href=[\"']https:\/\/kick\\.com\/javascript:/i.test(invalidPreview));
 const unsafeTitlePreview=buildPreview({...data,drafts:[{...x,title:'<img src=x onerror=alert(1)>'}]},now);assert.ok(!/<img[^>]*onerror=/i.test(unsafeTitlePreview));
 console.log('AI preview: comparable groups, score display, stale/invalid rejection, escaping passed');
}
