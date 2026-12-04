'use strict';
const assert=require('node:assert/strict');
const {normalizeHome,createHomeBridge}=require('../ranking-research/home-ai-bridge.cjs');
const {liveEvidence}=require('../ranking-research/live-evidence.cjs');
let now=1800000000000;const start=now-600000;
function snapshot(n=0){return {status:'ok',kickStale:false,niconicoStale:false,kickFetchedAt:new Date(now).toISOString(),niconicoFetchedAt:new Date(now).toISOString(),niconico:[{id:'lv123',providerKind:'user',userId:'123',startedAt:start,comments:100+n,commentsAt:now,visitors:200+n,visitorsAt:now,activeEstimate:10,activeEstimateAt:now}],kick:[{id:'slug',kickBroadcasterId:'456',kickStreamId:'1234',startedAt:start,viewers:50,chatPartial:false,chatWindowSeconds:10,chatCounts:{10:0},chatSampledAt:now,activePartial:false,activeWindowSeconds:600,activeUsers:5,activeSampledAt:now}]};}
const bridge=createHomeBridge({clock:()=>now}),perm=[{platform:'kick',channelId:'456',editorialAllowed:true,transcriptAllowed:true}];
const first=bridge.build(snapshot(),perm);assert.equal(first.observations.length,2);assert.equal(first.observations[0].editorialAllowed,false);
const kick=first.observations[1];assert.equal(liveEvidence(kick.current,null,now).facts.commentsPerMinute.value,0);assert.equal(kick.current.commentTotal,undefined);
const partial=snapshot();partial.kick[0].chatPartial=true;assert.equal(normalizeHome(partial,now)[1].chatWindowCount,undefined);
now+=60000;const second=bridge.build(snapshot(30),perm);const n=second.observations[0];assert.equal(liveEvidence(n.current,n.previous,now).facts.commentsPerMinute.value,30);
const clip={platform:'kick',channelId:'456',streamId:'1234',startedAt:start,observedAt:now,transcriptAllowed:true,audioPath:'fixture.wav'};
assert.equal(bridge.build(snapshot(30),perm,[clip]).clips.length,1);assert.equal(bridge.build(snapshot(30),[],[clip]).clips.length,0);
const bad=snapshot();bad.kick[0].kickStreamId='';assert.equal(normalizeHome(bad,now).length,1);
assert.equal(normalizeHome({...snapshot(),kickStale:true},now).length,1);
const stale=snapshot();stale.niconico[0].commentsAt=now-200000;assert.equal(normalizeHome(stale,now)[0].commentTotal,undefined);
console.log('Home bridge: identity, real window rate, zero, stale and partial exclusion, permission and clip join PASS');

const fastBridge=createHomeBridge({clock:()=>now});
let last;
for(let i=0;i<=12;i++){now+=5000;last=fastBridge.build(snapshot(i*5),perm);}
const fastNico=last.observations[0];assert.equal(liveEvidence(fastNico.current,fastNico.previous,now).facts.commentsPerMinute.value,60);
console.log('5-second polling retains a valid 60-second comparison baseline PASS');

const oldClip={...clip,observedAt:now-10000};
assert.equal(bridge.build(snapshot(),perm,[oldClip]).clips.length,1);
assert.equal(bridge.build(snapshot(),perm,[{...oldClip,observedAt:now+1}]).clips.length,0);
assert.equal(bridge.build(snapshot(),perm,[{...oldClip,observedAt:now-180001}]).clips.length,0);
console.log('Same-stream clip survives metrics polling, but future/stale clips are rejected');
