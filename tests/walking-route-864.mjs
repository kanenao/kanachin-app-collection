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
 assert.equal(applyRoute864(before,rec,now+610000).routeSync864.status,'previous');
 src=test;time=rec.next+1;
 await routeCounter864(ctx,env);await task;
 const old=await routeCounter864(ctx,env);
 assert.equal(count,2);assert.equal(old.last.coveredTenths,173);assert.equal(old.status,'correction-pending');
 assert.equal(applyRoute864(before,old,time).routeSync864.status,'previous');
 time=old.next+1;await routeCounter864(ctx,{...env,WALK_ROUTE_PAUSE:'1'});
 time=WALK_END418;await routeCounter864(ctx,env);assert.equal(count,2);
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
}
console.log('Both map pages, reported percentage, source validity, shared browser budget, failure and end of event PASS');

const late884=Date.parse('2026-12-31T20:10:00+09:00'),ref884=walkingFeed418(late884),official884=readDistance864(rows('27.3','35.9'),late884);const both884=applyRoute864(ref884,{last:official884,status:'ok'},late884);assert.equal(both884.distanceProgress.coveredTenths,283);assert.equal(both884.officialDistanceProgress.coveredTenths,273);assert.equal(applyRoute864(ref884,null,late884).officialDistanceProgress,null);for(const h of [html,walkingTvHtml753(html)]){const script=h.match(/<script>([\s\S]*?)<\/script>/)[1];const pick884=new Function('start','end',script.slice(script.indexOf('function distanceValid845'),script.indexOf('function distanceText845'))+';return officialMapDistance884')(before.start,before.end);assert.equal(pick884(both884,late884).coveredTenths,273);assert.equal(pick884({...both884,officialDistanceProgress:both884.distanceProgress},late884),null);assert.match(h,/selected=newsDistance845,d=selected/);assert.match(h,/face864" aria-hidden="true"><img src="https:\/\/files\.kick\.com\/images\/user\//);assert.match(h,/公式公表距離の目安（現在地ではない）/);}
