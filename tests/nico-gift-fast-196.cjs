'use strict';
const assert=require('node:assert/strict'),{createGiftScheduler196:create}=require('./live-stats.cjs'),{giftNewsSnapshot196:overlay}=require('./server.cjs');
(async()=>{
 let now=1000000,history=[],metadata=[],hold,errors=[],mode='ok';
 const rows=Array.from({length:20},(_,i)=>({id:'lv'+(10000+i)}));
 const p=create({clock:()=>now,history:async(id)=>{history.push(id);if(mode==='hold')await new Promise(r=>hold=r);if(mode==='limit')throw Object.assign(Error('HTTP 429'),{status:429});},metadata:async id=>{metadata.push(id);},onError:e=>errors.push(e.message)});
 const step=async()=>await Promise.all(p.pump(now));
 p.update(rows,now);await step();assert.equal(history.length,1);assert.equal(metadata.length,1);
 now+=1000;await step();assert.equal(history.length,1);now+=1000;await step();assert.equal(history.length,2);assert.equal(metadata.length,1);
 for(let i=0;i<18;i++){now+=2000;await step();}assert.equal(new Set(history).size>=14,true);assert.equal(metadata.length,4);
 mode='hold';now+=2000;const inflight=p.pump(now);await Promise.resolve();const count=history.length;now+=2000;p.pump(now);assert.equal(history.length,count);hold();await Promise.all(inflight);
 mode='limit';now+=2000;await step();assert.equal(errors.at(-1),'HTTP 429');const before=history.length;now+=10000;await step();assert.equal(history.length,before);assert.ok(p.status().pauseUntil>now);
 now+=300000;mode='ok';await step();assert.equal(history.length,before);p.update(rows,now);await step();assert.ok(history.length>before);
 const original={niconico:[{id:rows[0].id,nicoGiftDetails:{status:'stale'}}],niconicoStale:false};const stats={preferredGiftDetails176:()=>({status:'observed',recent:[{id:'new'}]})};
 assert.equal(overlay(original,now,stats).niconico[0].nicoGiftDetails.recent[0].id,'new');assert.equal(original.niconico[0].nicoGiftDetails.status,'stale');assert.equal(overlay({...original,niconicoStale:true},now,stats).niconico[0].nicoGiftDetails.status,'stale');
 console.log('Gift history fast lane, metadata independence, fairness, in-flight limit, HTTP 429 pause, stale targets and live news overlay passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
