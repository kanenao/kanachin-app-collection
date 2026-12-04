'use strict';
const assert=require('node:assert/strict'),http=require('node:http');
const {createReviewService}=require('../ranking-research/live-review-service.cjs');
(async()=>{
 let now=1800000000000,input={schema:1,generatedAt:now,observations:[{}],clips:[]},syncs=0,ticks=0,release,eligible=0;
 const queue={sync(x){syncs++;eligible=x.observations.length;},tick(){ticks++;return new Promise(r=>{release=r;});},snapshot(){return {schema:1,kind:'private-review-queue',publicationStatus:'review-required',generatedAt:now,analyses:[],items:[],monitor:{eligible}};}};
 const service=createReviewService({queue,clock:()=>now,load:async()=>input,html:'<title>Review</title>',pollMs:60000});
 try{
  const port=await service.start(0),base='http://127.0.0.1:'+port;
  assert.equal((await fetch(base+'/')).status,200);
  const r=await fetch(base+'/api/review');assert.equal(r.status,200);assert.equal((await r.json()).monitor.eligible,1);
  await service.cycle();assert.equal(ticks,1,'do not overlap worker');
  assert.equal((await fetch(base+'/api/review',{method:'POST'})).status,405);
  assert.equal((await fetch(base+'/api/review',{headers:{Origin:'https://other.invalid'}})).status,403);
  const host=await new Promise((resolve,reject)=>{http.get(base+'/api/review',{headers:{Host:'other.invalid'}},r=>{r.resume();resolve(r.statusCode)}).on('error',reject)});assert.equal(host,403);
  now+=60001;assert.equal((await fetch(base+'/api/review')).status,503);assert.equal(eligible,0);
  input={...input,generatedAt:now};await service.refresh();assert.equal((await fetch(base+'/api/review')).status,200);
  input={...input,generatedAt:now,validUntil:now+1000};await service.refresh();assert.equal((await fetch(base+'/api/review')).status,200);
  now+=1000;assert.equal((await fetch(base+'/api/review')).status,503,'source permission expiry cannot be extended by polling');
  input=null;await service.refresh();assert.equal((await fetch(base+'/api/review')).status,503);assert.equal(eligible,0);
  assert.ok(syncs>=4);console.log('Private review daemon: HTTP, no overlapping worker, input expiry, fail closed and origin guards PASS');
 }finally{if(release)release();await service.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
