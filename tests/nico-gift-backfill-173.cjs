'use strict';
const assert=require('node:assert/strict');
const {giftHistoryPage173:parse,giftBackfillStep173:step,saveGiftBackfillPage173:save,giftDetails168:details,segmentObservation130:segment}=require('./live-stats.cjs');
function v(n){n=BigInt(n);const b=[];while(n>=128n){b.push(Number(n&127n)|128);n>>=7n;}return Buffer.from([...b,Number(n)]);}
const cat=(...b)=>Buffer.concat(b),f=(n,b)=>cat(v(n*8+2),v(b.length),b),num=(n,x)=>cat(v(n*8),v(x)),str=(n,s)=>f(n,Buffer.from(s)),ts=x=>num(1,x),frame=b=>cat(v(b.length),b);
const now=200000,start=now-1800,id='lv123',base='https://mpn.live.nicovideo.jp',url1=base+'/data/backward/v4/first',url2=base+'/data/backward/v4/second',view=base+'/api/view/v4/example';
const chunk=(eid,at,origin=123,chat=false)=>cat(f(1,cat(str(1,eid),f(2,ts(at)),f(3,f(1,num(1,origin))))),f(2,chat?f(1,str(1,'anonymous')):f(8,cat(str(1,'flower'),num(4,100),str(6,'花束')))));
const pack=(chunks,next)=>cat(...chunks.map(c=>f(1,c)),...(next?[f(2,str(1,next))]:[]));
const g=chunk('gift-1',now-800);
const p1=pack([g,g,chunk('gift-2',now-1000)],url2),p2=pack([chunk('gift-3',start),chunk('before-start',start-1)]);
assert.equal(parse(p1,id,now).gifts.length,3);assert.equal(parse(p1,id,now).next.href,url2);
assert.throws(()=>parse(pack([chunk('foreign',now-2,456)]),id,now),/foreign/);
const obs=segment(cat(frame(chunk('gift-live',now-5)),frame(chunk('anon',now-4,123,true))),{from:now-10,end:now},id);
assert.equal(obs.bad,true);assert.equal(obs.giftForeign,false);assert.equal(obs.gifts.length,1);
const store=new Map(),s={status:'queued',pages:0,found:0,seen:new Set(),start},requests=[];
const fetcher=async u=>{const h=new URL(u).href;requests.push(h);if(h.startsWith(view+'?'))return new Response(frame(f(2,cat(f(1,ts(now-30)),f(2,str(1,url1))))));if(h===url1)return new Response(p1);if(h===url2)return new Response(p2);throw Error('unexpected URL '+h);};
(async()=>{
 await step(view,id,s,now,fetcher,(...args)=>save(...args,store));
 assert.equal(s.status,'start-reached');assert.equal(s.pages,2);assert.equal(details(id,now*1000,store).observedCount,3);assert.equal(details(id,now*1000,store).observedPoints,300);
 save(id,parse(p1,id,now),now,start,store);assert.equal(details(id,now*1000,store).observedCount,3);
 assert.equal(requests.length,3);console.log('Gift backward history, deduplication, origin verification and anonymous chat separation passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
