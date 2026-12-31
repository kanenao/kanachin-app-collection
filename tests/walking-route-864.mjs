import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readDistance864,applyRoute864,routeCounter864} from '../rankings/walking-route-864.mjs';
import {walkingFeed418,WALK_TEAM439,WALK_END418} from '../rankings/kick-walking-418.mjs';
import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';
const now=Date.parse('2026-12-31T17:00:00+09:00'),before=walkingFeed418(now);
const rows=(n,percent)=>({success:true,result:[
 {selector:'div.absolute.bottom-4.right-4',results:[{text:'進んだ距離\n'+n+' / 75.9 km '+percent+'%'}]},
 {selector:'div.absolute.bottom-1.right-1',results:[{text:n+'km/75.9km('+percent+'%)'}]}
]});
const test=rows('15.9','20.9');
assert.equal(readDistance864(test,now).percentTenths,209);
for(const bad of [null,{},rows('16.2','20.9'),rows('-1','2'),rows('76.0','100.1'),rows('1 / 2','5'),{success:false,result:test.result}])
 assert.equal(readDistance864(bad,now),null);
const mixed=rows('16','21.1');mixed.result.push(test.result[0]);mixed.result.shift();
assert.equal(readDistance864(mixed,now),null);
const fallback=applyRoute864(before,null,now);
assert.equal(fallback.distanceProgress.snapshot,true);
assert.equal(fallback.routeSync864.status,'reference');
assert.deepEqual(fallback.routeSync864.changes,[]);
let time=now,count=0,task,src=rows('17.3','22.8');
const db=new Map(),ctx={storage:{get:k=>db.get(k),put:(k,v)=>db.set(k,v)},waitUntil(t){task=t;}};
const env={WALK_BROWSER:{quickAction:async(action,options)=>{
 assert.equal(action,'scrape');assert.equal(options.url,WALK_TEAM439);
 assert.deepEqual(options.elements.map(x=>x.selector),test.result.map(x=>x.selector));count++;
 return Response.json(src,{headers:{'x-browser-ms-used':'1100'}});
}}};
const oldTime=Date.now;
try{
 Date.now=()=>time;
 await routeCounter864(ctx,env);await task;
 const rec=await routeCounter864(ctx,env);
 assert.equal(rec.status,'ok');assert.equal(count,1);assert.equal(rec.last.coveredTenths,173);
 const d=applyRoute864(before,rec,now);
 assert.equal(d.routeSync864.status,'ok');assert.equal(d.distanceProgress.totalTenths,759);
 assert.deepEqual(d.latest,before.latest);assert.deepEqual(d.referenceProgress,before.referenceProgress);
 assert.deepEqual(d.routeSync864.changes,[{at:now,tenths:173}]);
 assert.equal(applyRoute864(before,rec,now+610000).routeSync864.status,'previous');
 src=test;time=rec.next+1;
 await routeCounter864(ctx,env);await task;
 const old=await routeCounter864(ctx,env);
 assert.equal(count,2);assert.equal(old.last.coveredTenths,173);assert.equal(old.status,'older');
 assert.equal(applyRoute864(before,old,time).routeSync864.status,'previous');
 assert.deepEqual(old.changes,rec.changes);
 // Same reading, even after a failure, must not create a new headline.
 time=old.next+1;src=rows('17.3','22.8');
 await routeCounter864(ctx,env);await task;
 const same=await routeCounter864(ctx,env);
 assert.equal(same.last.checkedAt,time);assert.deepEqual(same.changes,rec.changes);
 // A new UTC browser budget day keeps history even with no viewers.
 time=Date.parse('2027-01-01T00:05:00Z');src=rows('18.1','23.8');
 await routeCounter864(ctx,env);await task;
 const moved=await routeCounter864(ctx,env);
 assert.deepEqual(moved.changes,[{at:time,tenths:181},{at:now,tenths:173}]);
 assert.deepEqual(applyRoute864(walkingFeed418(time),moved,time).routeSync864.changes,moved.changes);
 const invalid={...moved,changes:[{at:time+1,tenths:181},{at:now,tenths:999}]};
 assert.deepEqual(applyRoute864(walkingFeed418(time),invalid,time).routeSync864.changes,[{at:time,tenths:181}]);
 time=moved.next+1;await routeCounter864(ctx,{...env,WALK_ROUTE_PAUSE:'1'});
 time=WALK_END418;await routeCounter864(ctx,env);assert.equal(count,4);
}finally{Date.now=oldTime}
const html=fs.readFileSync('rankings/kick-walking-2026.html','utf8');
for(const h of [html,walkingTvHtml753(html)]){
 const script=h.match(/<script>([\s\S]*?)<\/script>/)[1];new Function(script);
 assert.equal((h.match(/id="routeMarker864"/g)||[]).length,1);
 assert.ok(h.includes('paintDistance845();paintRoute864()'));
 const parse=new Function('start','end',script.slice(script.indexOf('function distanceValid845'),script.indexOf('function paintDistance845'))+';return distanceValid845;')(before.start,before.end);
 assert.equal(parse(fallback,now).percent,20.9);
 assert.ok(parse(fallback,now).snapshot);
 assert.equal(parse({...fallback,distanceProgress:{...fallback.distanceProgress,source:'https://other.test'}},now),null);
 const helpers=script.slice(script.indexOf('let changes866='),script.indexOf('function paintNews831('));
 const simulate=new Function('start','end','d','sync','now','fail',`
  const newsDistance845=d,newsFailed831=fail,routeSync864=sync.status,newsTime831=t=>String(t);
  ${helpers}
  changes866=readChanges866(sync,d);
  return {headline:progressHeadline866(now),ref:activeReference866({receivedAt:now-3600000},now)};
 `);
 const simulateAt=(doc,fail=false)=>simulate(before.start,before.end,parse(doc,now),doc.routeSync864,now,fail);
 assert.equal(simulateAt(fallback).headline,'');
 const current=applyRoute864(before,{last:readDistance864(rows('17.3','22.8'),now),status:'ok',
  changes:[{at:now,tenths:173},{at:now-60000,tenths:159}]},now);
 assert.match(simulateAt(current).headline,/17\.3 km.*58\.6 km.*\+1\.4 km/);
 assert.equal(simulateAt(current).ref,null);
 assert.match(simulateAt(current,true).headline,/前回確認分/);
 assert.doesNotMatch(simulateAt(current).headline,/休憩|再開|到着|現在地/);
}
console.log('Both map pages, reported percentage, source validity, shared browser budget, failure and end of event PASS');
