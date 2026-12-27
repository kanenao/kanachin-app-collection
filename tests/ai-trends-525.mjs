import assert from 'node:assert/strict';
import {actualChat525,appendTrends525,trends525} from '../rankings/ai-trends-525.mjs';
import {sampleDesk,dispatchDesk} from '../rankings/ai-desk.mjs';
const now=Date.now(),m=60000,start=now-30*m,times=[now-9*m,now-6*m,now-3*m,now];
const make=(i,at=times[i])=>({nico:{at,home:true,rows:[{id:'lv123456',start,V:[100,160,190,205][i],comments:[5,35,50,50][i]}]},kick:{at,home:true,rows:[{id:'fixture',start,V:[10,40,70,100][i],chat:{v:[30,20,10,5][i],t:at-1000,sec:30,source:'window'}}]}});
let h={};for(let i=0;i<4;i++)h=appendTrends525(h,make(i),times[i]);
let result=trends525(h,make(3),now);
assert.equal(result.nico.rows[0].metrics[0].kind,'slowing');assert.equal(result.nico.rows[0].metrics[0].n,4);assert.equal(result.nico.rows[0].metrics[0].delta,105);
assert.equal(result.nico.rows[0].metrics[1].kind,'slowing');assert.equal(result.kick.rows[0].metrics[0].kind,'rising');assert.equal(result.kick.rows[0].metrics[1].kind,'falling');assert.equal(result.kick.rows[0].metrics[1].source,'window');
const prior={nico:h.nico.slice(0,-1),kick:h.kick.slice(0,-1)};
const duplicate=appendTrends525(h,make(3),now);assert.equal(duplicate.nico.length,4);
const conflict=make(3);conflict.nico.rows[0].V+=1;const ignored=appendTrends525(h,conflict,now);assert.deepEqual(trends525(ignored,conflict,now).nico.rows,[]);
const missing=structuredClone(make(3));missing.kick.rows[0].chat=null;const noChat=appendTrends525(prior,missing,now);assert.ok(!trends525(noChat,missing,now).kick?.rows.some(x=>x.metrics.some(m=>m.key==='chat')));
const changedWindow=make(3);changedWindow.kick.rows[0].chat.sec=15;assert.ok(!trends525(appendTrends525(prior,changedWindow,now),changedWindow,now).kick.rows[0].metrics.some(x=>x.key==='chat'));
const switched=make(3);switched.kick.home=false;assert.deepEqual(trends525(appendTrends525(prior,switched,now),switched,now).kick.rows,[]);
const renewed=make(3);renewed.nico.rows[0].start=start+m;assert.deepEqual(trends525(appendTrends525(prior,renewed,now),renewed,now).nico.rows,[]);
const reverse=make(3);reverse.nico.rows[0].V=50;const rp=trends525(appendTrends525(prior,reverse,now),reverse,now);assert.ok(!rp.nico.rows.some(x=>x.metrics.some(m=>m.key==='V')));
let flat={};for(let i=0;i<4;i++){const d=make(i);d.kick.rows[0].V=50;flat=appendTrends525(flat,d,times[i]);}const last=make(3);last.kick.rows[0].V=50;const ff=trends525(flat,last,now);assert.equal(ff.kick.rows[0].metrics[0].kind,'flat');
const sample={startedAt:start,chatPartial:false,chatWindowSeconds:30,chatCounts:{30:0},sampledAt:now-1000};
assert.equal(actualChat525(sample,now,start).v,0);assert.equal(actualChat525({...sample,chatPartial:true},now,start),null);assert.equal(actualChat525({...sample,sampledAt:now-m},now,start),null);assert.equal(actualChat525({chatSubscriptionVerified:true,webhookChatWindowSeconds:30,webhookChatSampledAt:now,webhookChatReceived:4},now,start).source,'webhook');
const frame={status:'ok',home:true,fetchedAt:new Date(now).toISOString(),entries:[{id:'fixture',viewers:5,...sample}]};assert.equal(sampleDesk({kick:frame},null,now).kick.rows[0].chat.v,0);
let bulk={};for(let i=0;i<6;i++){const at=now-(5-i)*m,d={};for(const p of ['nico','kick'])d[p]={at,home:true,rows:Array.from({length:150},(_,j)=>({id:p==='nico'?'lv'+(1234500+j):'x'.repeat(33)+j,start,V:j,comments:j,chat:{v:j,t:at,sec:30,source:'window'}}))};bulk=appendTrends525(bulk,d,at);}
assert.ok(JSON.stringify(bulk).length<=90000);assert.ok(bulk.nico.length<=6&&bulk.kick.length<=6);
const storage=new Map();storage.put=async (obj,value)=>typeof obj==='string'?storage.set(obj,value):Object.entries(obj).forEach(([k,v])=>storage.set(k,structuredClone(v)));
for(let i=0;i<4;i++){const t=times[i],lease=(await dispatchDesk(storage,'reserve',{},t)).lease;await dispatchDesk(storage,'observe',{lease,data:make(i),enabled:false},t);}
const pub=await dispatchDesk(storage,'read',{},now);assert.equal(pub.trends.kick.rows[0].metrics[0].n,4);assert.ok(!JSON.stringify(storage.get('trend-history-525')).includes('title'));
console.log('Same session trends: complete 3–6 points, pace change, verified comments, conflicts, source/gap/age gating and compact storage PASS');
