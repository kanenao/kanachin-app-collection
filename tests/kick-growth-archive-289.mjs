import assert from 'node:assert/strict';
import {nextKickObservations,saveGrowthArchive289,migrateGrowthArchive289,readGrowthArchive289} from '../rankings/kick-observations.mjs';
const at=Date.now(),start=at-600000;
const db=new Map(),storage={get:async k=>Array.isArray(k)?new Map(k.filter(x=>db.has(x)).map(x=>[x,db.get(x)])):db.get(k),put:async(k,v)=>{if(typeof k==='string')db.set(k,v);else for(const [key,val] of Object.entries(k))db.set(key,val);},list:async opt=>new Map([...db].filter(([k])=>k.startsWith(opt.prefix)&&(!opt.end||k<opt.end)).sort(([a],[b])=>b.localeCompare(a)).slice(0,opt.limit))};
const state=nextKickObservations(null,Array.from({length:9},(_,i)=>({id:'user'+i,start,at,value:100,name:'name'+i})),at).state;
const next=nextKickObservations(state,Array.from({length:9},(_,i)=>({id:'user'+i,start,at:at+20000,value:101+i,name:'name'+i})),at+20000);
assert.equal(next.growthEvents.length,5);assert.equal(next.growthEvents[0].delta,9);assert.equal(next.growthEvents.at(-1).delta,5);
await migrateGrowthArchive289(storage,next.state);await saveGrowthArchive289(storage,next.growthEvents);await saveGrowthArchive289(storage,next.growthEvents);
let doc=await readGrowthArchive289(storage,null,at+20000);
assert.equal(doc.rows.length,5);assert.equal(doc.retention,'no-expiry');assert.ok(doc.rows.every(r=>r.confirmed===false&&r.delta>0));
for(let i=1;i<=30;i++){const t=at-i*86400000;await saveGrowthArchive289(storage,[{id:'older',start:t-100000,name:'older',beforeAt:t-15000,at:t,before:5,after:6,delta:1}]);}
await saveGrowthArchive289(storage,[{id:'invalid',start,at:at+300000,beforeAt:at,before:1,after:200,delta:199}]);
let cursor=null,ids=new Set(),pages=0;do{doc=await readGrowthArchive289(storage,cursor,at+365*86400000);for(const r of doc.rows){const k=r.id+'|'+r.at;assert.ok(!ids.has(k));ids.add(k);}cursor=doc.nextCursor;pages++;}while(cursor);
assert.equal(ids.size,35);assert.equal(pages,4);assert.equal((await readGrowthArchive289(storage,'bad',at)).status,'error');
console.log('Kick normal growth: top five, same-stream observations, old retained samples, dedupe, no expiry and pagination passed');
