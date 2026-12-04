'use strict';
const assert=require('node:assert/strict');
const {createReviewQueue}=require('../ranking-research/live-review-queue.cjs');
let now=1800000000000;
function fixture(id,platform='kick'){
 const current={platform,channelId:id,streamId:'s-'+id,startedAt:now-600000,at:now};
 return {p:{current,editorialAllowed:true},clip:{platform,channelId:id,streamId:current.streamId,startedAt:current.startedAt,observedAt:now,captureStart:now-10000,captureEnd:now,transcriptAllowed:true,audioPath:id+'.wav'}};
}
const a=fixture('a'),b=fixture('b','niconico'),c=fixture('c');
const input={observations:[a.p,b.p,c.p],clips:[a.clip,b.clip,{...c.clip,transcriptAllowed:false}]};
const data={schema:1,durationMs:10000,segments:[{id:'s1',startMs:0,endMs:5000,text:'private transcript'}]};
(async()=>{
 let reads=0,release,pause=false;
 const q=createReviewQueue({clock:()=>now,transcribe:async()=>{reads++;if(pause)await new Promise(r=>{release=r;});return data;},analyze:async x=>({status:'review-required',publicationStatus:'review-required',platform:x.platform,channelId:x.channelId,streamId:x.streamId,startedAt:x.startedAt,observedAt:x.observedAt,generatedAt:now,summary:'ゲームの説明。',category:'ゲーム',evidence:[{id:'s1'}]})});
 q.sync(input);assert.equal(q.snapshot().monitor.eligible,2);
 assert.equal((await q.tick()).status,'review-required');assert.equal(q.snapshot().analyses.length,1);
 assert.equal((await q.tick()).status,'busy-or-paced');
 now+=30000;assert.equal((await q.tick()).status,'review-required');assert.equal(q.snapshot().analyses.length,2);assert.equal(reads,2);
 assert.ok(!JSON.stringify(q.snapshot()).includes('private transcript'));
 q.sync({...input,observations:[{...a.p,editorialAllowed:false},b.p,c.p]});assert.equal(q.snapshot().analyses.length,1);
 now+=30000;assert.equal((await q.tick()).status,'idle');
 const fresh=fixture('d');q.sync({observations:[fresh.p],clips:[fresh.clip]});pause=true;
 const p=q.tick();assert.equal((await q.tick()).status,'busy-or-paced');q.sync({observations:[],clips:[]});release();assert.equal((await p).status,'discarded');assert.equal(q.snapshot().analyses.length,0);
 now+=30000;q.sync({observations:[fresh.p,fresh.p],clips:[fresh.clip]});assert.equal(q.snapshot().monitor.eligible,0);
 // A new ranking poll during transcription must not invalidate the same clip.
 const next=fixture('e');const originalAt=next.p.current.at;
 q.sync({observations:[next.p],clips:[next.clip]});const inFlight=q.tick();
 now+=5000;const updated={...next.p,current:{...next.p.current,at:now}};
 q.sync({observations:[updated],clips:[next.clip]});release();
 assert.equal((await inFlight).status,'review-required');
 assert.equal(q.snapshot().analyses[0].observedAt,originalAt);
 assert.equal(q.snapshot().analyses.length,1);
 // A withdrawn and re-granted permission cannot resurrect an in-flight result.
 now+=30000;const other=fixture('f');q.sync({observations:[other.p],clips:[other.clip]});
 const pending=q.tick();q.sync({observations:[{...other.p,editorialAllowed:false}],clips:[other.clip]});q.sync({observations:[other.p],clips:[other.clip]});release();
 assert.equal((await pending).status,'discarded');assert.equal(q.snapshot().analyses.length,0);
 console.log('Multi-stream queue: serial work, pacing, consent withdrawal, in-flight discard, duplicate rejection, no transcript export PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
