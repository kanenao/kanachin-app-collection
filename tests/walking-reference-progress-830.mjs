import assert from 'node:assert/strict';
import fs from 'node:fs';
import {walkingFeed418} from '../rankings/kick-walking-418.mjs';
import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';
const receivedAt=Date.parse('2026-12-31T13:46:00+09:00'),before=walkingFeed418(receivedAt-1),after=walkingFeed418(receivedAt);
assert.equal(before.referenceProgress,null);
assert.deepEqual(after.referenceProgress,{kind:'checkpoint-reference',source:'user-provided-unverified',receivedAt,label:'塩沢方面の途中地点に到着'});
assert.deepEqual(after.latest,before.latest);assert.equal(after.latest.stage,'broadcast');assert.equal(after.latest.area,null);assert.equal(after.latest.reportedAt,Date.parse('2026-12-31T11:46:20+09:00'));assert.equal(after.totalUpdates,before.totalUpdates);assert.equal(after.state,before.state);assert.deepEqual(after.updates,before.updates);
const special=fs.readFileSync('rankings/kick-walking-2026.html','utf8'),tv=walkingTvHtml753(special),fixed=fs.readFileSync('rankings/watch-721.mjs','utf8'),v23=fs.readFileSync('rankings/v23.html','utf8');
const passAt=Date.parse('2026-12-31T14:30:00+09:00'),pass=walkingFeed418(passAt);assert.deepEqual(walkingFeed418(passAt-1).referenceProgress,after.referenceProgress);assert.equal(before.referenceUpdates.length,0);assert.equal(after.referenceUpdates.length,1);assert.deepEqual(pass.referenceProgress,{kind:'pass-reference',source:'user-provided-unverified',receivedAt:passAt,label:'南魚沼市方面で道の駅付近を通過'});assert.deepEqual(pass.referenceUpdates,[pass.referenceProgress,after.referenceProgress]);assert.deepEqual(pass.latest,after.latest);assert.deepEqual(pass.updates,after.updates);assert.equal(pass.state,after.state);
const restAt=Date.parse('2026-12-31T15:15:00+09:00'),rest=walkingFeed418(restAt);assert.deepEqual(walkingFeed418(restAt-1).referenceProgress,pass.referenceProgress);assert.deepEqual(rest.referenceProgress,{kind:'rest-reference',source:'user-provided-unverified',receivedAt:restAt,label:'企画途中で休憩中'});assert.deepEqual(rest.referenceUpdates,[rest.referenceProgress,pass.referenceProgress,after.referenceProgress]);assert.deepEqual(rest.latest,pass.latest);assert.deepEqual(rest.updates,pass.updates);
const distanceAt=Date.parse('2026-12-31T15:23:00+09:00');assert.equal(walkingFeed418(distanceAt-1).distanceProgress,null);const dp=walkingFeed418(distanceAt);assert.deepEqual(dp.distanceProgress,{kind:'official-event-distance-display',coveredTenths:113,totalTenths:759,plannedTenths:770,checkedAt:distanceAt,source:'https://kickers.tokyo/news/122'});assert.deepEqual(dp.latest,rest.latest);assert.deepEqual(dp.referenceUpdates,rest.referenceUpdates);assert.match(special,/walk-distance-bar845/);assert.match(tv,/walk-distance-bar845/);const validate=new Function('start','end',special.slice(special.indexOf('function distanceValid845'),special.indexOf('function paintDistance845'))+';return {valid:distanceValid845,text:distanceText845}')(after.start,after.end);assert.match(validate.text(validate.valid(dp,distanceAt)),/11\.3／約77\.0 km（14\.7%）/);assert.equal(validate.valid({...dp,distanceProgress:{...dp.distanceProgress,source:'https://bad.example/'}},distanceAt),null);assert.equal(validate.valid({...dp,distanceProgress:{...dp.distanceProgress,coveredTenths:800}},distanceAt),null);assert.equal(validate.valid(dp,distanceAt-1),null);
const start=after.start,h=special.slice(special.indexOf('function walkReferenceLabel839'),special.indexOf('function draw(){'));
const f=new Function('start','end','fmt',h+';return (d,now)=>walkReferenceText830(walkReference830(d,now))')(start,after.end,()=> '13:46');
const history=new Function('start','end',h+';return walkReferenceHistoryText839')(start,after.end);assert.match(f(pass,passAt),/南魚沼市方面で道の駅付近を通過.*14:30 JST/);assert.match(history(pass,passAt),/塩沢方面の途中地点に到着.*13:46 JST/);assert.equal(f(pass,passAt-1),'');assert.equal(f({...pass,referenceProgress:{...pass.referenceProgress,kind:'arbitrary'}},passAt),'');assert.doesNotMatch(f({...pass,referenceProgress:{...pass.referenceProgress,label:'PRIVATE_EXACT_LOCATION'}},passAt),/PRIVATE_EXACT_LOCATION/);
assert.match(f(rest,restAt),/企画途中で休憩中.*15:15 JST/);assert.match(history(rest,restAt),/南魚沼市方面で道の駅付近を通過.*14:30 JST/);assert.match(history(rest,restAt),/塩沢方面の途中地点に到着.*13:46 JST/);assert.doesNotMatch(f({...rest,referenceProgress:{...rest.referenceProgress,label:'PRIVATE_EXACT_LOCATION'}},restAt),/PRIVATE_EXACT_LOCATION/);assert.match(f(after,receivedAt),/塩沢方面の途中地点に到着.*提供時刻 2026\/12\/31 13:46 JST/);assert.equal(f(after,receivedAt-1),'');
assert.equal(f({...after,referenceProgress:{...after.referenceProgress,source:'official'}},receivedAt),'');
assert.doesNotMatch(f({...after,referenceProgress:{...after.referenceProgress,label:'PRIVATE_EXACT_LOCATION'}},receivedAt),/PRIVATE_EXACT_LOCATION/);
for(const source of [special,tv,fixed,v23]){assert.match(source,/塩沢方面の途中地点に到着/);assert.match(source,/参考速報は提供情報で、主催公式発表ではありません/);assert.doesNotMatch(source,/塩沢方面の途中地点に到着（/);}
assert.match(tv,/referenceProgress:walkReference830\(event,at\)/);
assert.match(fixed,/referenceReceivedAt/);
assert.match(v23,/kickWalkReference830/);
for(const id of ['ranking-next-core','ranking-next-ui'])new Function(v23.split('<script id="'+id+'">')[1].split('</script>')[0]);
new Function(tv.match(/<script>([\s\S]*?)<\/script>/)[1]);

// Two consumers of the same public event feed share one in-flight request and cache.
// The full-screen news loop paints only the news, never the player or ranking.
const snippet=special.slice(special.indexOf('let eventNewsInFlight847='),special.indexOf('function layoutVideo724('));let mockAt=restAt+1000,requests847=0,paints847=0,accepts847=0,resolve847;const doc847={hidden:false,fullscreenElement:null,addEventListener(){}};const win847={addEventListener(){}};
const fn847=new Function('fetch','Date','document','window','videoOnly724','inWindow','newsAccept831','newsFail831','paintNews831',snippet+';return {fetch:fetchEventNews847,refresh:refreshNewsOnly847}')((url)=>{assert.equal(url,'/api/kick-walking-2026');requests847++;return new Promise(resolve=>resolve847=resolve);},{now:()=>mockAt},doc847,win847,true,()=>true,()=>accepts847++,()=>{},()=>paints847++);
const promise1=fn847.fetch(),promise2=fn847.refresh();assert.equal(requests847,1);resolve847({ok:true,json:async()=>rest});await Promise.all([promise1,promise2]);assert.equal(accepts847,1);assert.equal(paints847,1);await fn847.fetch();assert.equal(requests847,1);mockAt+=6000;const next847=fn847.refresh();assert.equal(requests847,2);resolve847({ok:true,json:async()=>dp});await next847;assert.equal(paints847,2);doc847.hidden=true;mockAt+=6000;await fn847.refresh();assert.equal(requests847,2);

console.log('PASS: user reference separate from official stage/elapsed/location, receipt time only, all four display paths; shared deduplicated news poll');

const routeAt848=Date.parse('2026-12-31T15:39:00+09:00'),route848=walkingFeed418(routeAt848);assert.equal(route848.referenceProgress.kind,'route-pass-reference');assert.match(f(route848,routeAt848),/企画が途中地点を通過.*15:39 JST/);assert.equal(route848.referenceUpdates.length,4);assert.deepEqual(route848.distanceProgress,dp.distanceProgress);assert.match(special,/walk-map-distance848/);assert.match(tv,/ゴロリ（サポート役）/);assert.match(v23,/ウォーキングサポート役/);

const supportPart849=special.slice(special.indexOf('let supportRow849='),special.indexOf('function leaveVideo724'));
const n849=Date.parse('2026-12-31T15:50:00+09:00'),at849=new Date(n849-1000).toISOString();
const row849={id:'gorori3737',kickOfficialId:'56727504',viewerBroadcasterId288:56727504,viewerObservedAt287:n849,viewerObservationVerified287:true,live:true,startedAt:at849};
const doc849={status:'live',source:'Kick公式公開チャンネル',p:'kick',id:'gorori3737',uid:'56727504',checkedAt:n849,rows:[row849]};
const f849=new Function('n849','doc849',`let batch=null;let rankFresh=false,rankAt=0,liveRows719=[];const multiRoster719=[{slug:'gorori3737',id:'56727504'}],document={hidden:false},inWindow=()=>true,rowStart719=r=>Date.parse(r?.startedAt||''),activeBatch724=()=>batch; `+supportPart849+`;return {valid:supportValid849,put:r=>supportRow849=r,live:verifiedLive719,batch:b=>batch=b}`)(n849,doc849);
assert.deepEqual(f849.valid(doc849,n849),row849);assert.equal(f849.valid({...doc849,uid:'123'},n849),null);assert.equal(f849.valid({...doc849,rows:[{...row849,viewerObservedAt287:n849-90000}]},n849),null);assert.equal(f849.valid({...doc849,status:'offline'},n849),null);f849.put(row849);assert.equal(f849.live(n849).size,1);assert.equal(f849.live(n849,false).size,0);assert.equal(f849.live(n849+90000).size,0);f849.batch({partial:false,rows:[]});assert.equal(f849.live(n849).size,0);f849.batch({partial:true,rows:[]});assert.equal(f849.live(n849).size,1);assert.match(tv,/refreshSupport849/);assert.ok(special.indexOf('id="walkingRoute849"')<special.indexOf('id="plannedParticipants711"'));assert.match(special,/<div id="officialGeoPanel442">/);
console.log('Exact support fallback, freshness, complete-batch precedence and open map PASS');

for(const name of ['加瀬ちゃん','伊藤福島','ゴロリ']){assert.ok(special.includes(name+'（サポート役）'));assert.ok(tv.includes(name+'（サポート役）'));}

assert.match(special,/supportRole849\?3:0/);assert.match(special,/walkSupport849=supportRole849/);

for(const slug850 of ['ikesuka','zuieki_kicktv']){assert.match(special,new RegExp('data-multi-excluded850="true">[\\s\\S]*?href="https://kick.com/'+slug850+'"'));assert.doesNotMatch(tv.match(/<section hidden id="plannedParticipants711">[\s\S]*?<\/section>/)?.[0]??'',new RegExp('href="https://kick.com/'+slug850+'"'));}assert.doesNotMatch(special,/<article id="walkLinkOnly827"/);assert.doesNotMatch(tv,/<article id="walkLinkOnly827"/);assert.match(special,/https:\/\/kick\.com\/znk2525/);

assert.match(special,/else if\(!document\.hidden\)\{void refreshSupport849\(\);\}/);assert.doesNotMatch(special.slice(special.indexOf('async function refreshSupport849'),special.indexOf('function pauseSupport849')),/verifiedLive719\(now,false\)\.has/);

for(const h of [special,tv]){assert.match(h,/id="walkAddGorori853"/);assert.match(h,/id="walkVideoGorori853"/);assert.match(h,/all:multiAll719\|\|resumeAll853/);assert.match(h,/if\(resumeAll853\)\{multiAll719=true;resumeAll853=false;\}/);}assert.match(special,/data-walk-geo-reference853/);assert.match(special,/n\.textContent!==reference\)n\.textContent=reference/);
