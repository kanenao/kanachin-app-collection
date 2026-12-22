import assert from 'node:assert/strict';
import {nextKickObservations,correlateKickSurges288,saveKickArchive288,migrateKickArchive288,readKickArchive288,departureRequests288,verifyDepartures288} from '../rankings/kick-observations.mjs';
const now=Date.now(),start=now-600000,head=(id,value,at=now)=>({id,name:id,start,at,value});
let s=nextKickObservations(null,[head('sender',200),head('receiver',50),head('other',100)],now).state;
const t=now+20000;
let next=nextKickObservations(s,[head('sender',70,t),head('receiver',180,t),head('other',95,t)],t);
assert.equal(next.newEvents.length,1);const event=next.newEvents[0];assert.equal(event.sourceStatus,'correlated');assert.equal(event.senderCandidate.id,'sender');assert.equal(event.senderCandidate.drop,130);assert.equal(event.delta,130);
const d=event.senderCandidate;
assert.equal(correlateKickSurges288([event],[d,{...d,id:'other'}])[0].sourceStatus,'ambiguous');
assert.equal(correlateKickSurges288([event],[{...d,beforeAt:d.beforeAt-100000}])[0].sourceStatus,'unknown');
assert.equal(correlateKickSurges288([event,{...event,id:'receiver2'}],[d])[0].sourceStatus,'ambiguous');
assert.equal(nextKickObservations(s,[head('receiver',180,t),head('other',95,t)],t).newEvents[0].sourceStatus,'unknown');
const departed=nextKickObservations(s,[head('receiver',180,t),head('other',95,t)],t).newEvents;
assert.equal(departureRequests288(departed).length,1);
assert.equal(departureRequests288(departed)[0].id,'sender');
const db=new Map(),storage={get:async k=>Array.isArray(k)?new Map(k.filter(x=>db.has(x)).map(x=>[x,db.get(x)])):db.get(k),put:async (k,v)=>{if(typeof k==='string')db.set(k,v);else for(const [key,val] of Object.entries(k))db.set(key,val);},list:async opt=>new Map([...db].filter(([k])=>k.startsWith(opt.prefix)&&(!opt.end||k<opt.end)).sort(([a],[b])=>b.localeCompare(a)).slice(0,opt.limit))};
await migrateKickArchive288(storage,{events:[{...event,sourceStatus:'unknown',senderCandidate:undefined}]});await saveKickArchive288(storage,[event]);await saveKickArchive288(storage,[event]);
let read=await readKickArchive288(storage,null,t);assert.equal(read.rows.length,1);assert.equal(read.rows[0].senderCandidate.id,'sender');assert.equal(read.rows[0].confirmed,false);assert.equal(read.retention,'no-expiry');
// Events are still available after years, independently of the rolling estimator.
for(let i=1;i<=72;i++){const at=t-i*86400000;await saveKickArchive288(storage,[{id:'receiver',name:'receiver',start:at-60000,at,before:10,after:50,delta:40}]);}
let cursor=null,keys=new Set(),pages=0;do{const page=await readKickArchive288(storage,cursor,t+5*365*86400000);assert.ok(page.rows.length<=30);for(const r of page.rows){assert.ok(!keys.has(r.key));keys.add(r.key);}cursor=page.nextCursor;pages++;}while(cursor);
assert.equal(keys.size,73);assert.equal(pages,3);assert.equal((await readKickArchive288(storage,'invalid',t)).status,'error');
// Actual offline confirmation is evidence of an ending, never confirmation of a raid.
const separate=new Map(),st={get:async k=>Array.isArray(k)?new Map(k.filter(x=>separate.has(x)).map(x=>[x,separate.get(x)])):separate.get(k),put:async (k,v)=>{if(typeof k==='string')separate.set(k,v);else for(const [x,y] of Object.entries(k))separate.set(x,y);}};
await saveKickArchive288(st,departed);const check=departureRequests288(departed)[0];
assert.equal(await verifyDepartures288(st,[{...check,offline:false,broadcaster:123,checkedAt:t+1000}],t+1000),0);
assert.equal(await verifyDepartures288(st,[{...check,offline:true,broadcaster:123,checkedAt:t+1000}],t+1000),1);
assert.equal(separate.get(check.key).sourceStatus,'ended-candidate');assert.equal(separate.get(check.key).confirmed,false);
await saveKickArchive288(st,[{id:'magurokun8787',start:1797955222000,at:1797958837376,name:'まぐろ君',before:68,after:236,delta:168}]);
const reference=[...separate.values()].find(x=>x.id==='magurokun8787');assert.equal(reference.reference.sender,'chiko_sapporo');assert.equal(reference.reference.reportedCount,198);assert.equal(reference.delta,168);assert.equal(reference.confirmed,false);
console.log('Kick archive: unique and ambiguous sender candidates, no missing-to-zero, migration, dedupe and years-long pagination passed');
