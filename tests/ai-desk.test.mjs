import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {sampleDesk,compareDesk,candidatesDesk,promptDesk,decodeDesk,dispatchDesk,updateDesk} from '../rankings/ai-desk.mjs';

const now=Date.now(), minute=60000, start=now-10*minute;
const frame=(p,at=now)=>({status:'ok',home:true,fetchedAt:new Date(at).toISOString(),
 entries:Array.from({length:8},(_,i)=>({id:p==='nico'?'lv56780'+i:'secretchannel'+i,startedAt:new Date(start).toISOString(),
  name:'secret creator',title:'secret title',visitors:500-i*10,comments:10+i*4,gift:i*5,advertising:10,viewers:100+i*10,
  activeWindowSeconds:600,activeUsers:10-i,kicksGift:10*i}))});
const frames={nico:frame('nico'),kick:frame('kick')};
const data=sampleDesk(frames,{},now);
const prev=sampleDesk({nico:frame('nico',now-3*minute),kick:frame('kick',now-3*minute)},null,now-3*minute);
prev.nico.rows.forEach((x,i)=>{x.V-=i*3;x.comments-=i;});
prev.kick.rows[1].start-=minute;
prev.kick.rows[0].V+=4;
const diffs=compareDesk(data,prev);
assert.equal(diffs.kick.rows.length,7);
assert.equal(diffs.kick.rows[0].V,-4);
assert.equal(diffs.nico.rows[7].comments,7);
assert.deepEqual(compareDesk(data,data),{});
assert.deepEqual(sampleDesk({nico:{...frames.nico,stale:true},kick:{...frames.kick,entries:[frames.kick.entries[0],frames.kick.entries[0]]}},null,now),{});
const options=candidatesDesk(data,diffs);
assert.doesNotMatch(JSON.stringify(promptDesk(options)),/secret|lv5678|http/);
const response=[...options].filter(([,x])=>x.weights.G===100).map(([key])=>key+':G').join(' ');
assert.ok(response.includes('N')&&response.includes('K'));
const plans=decodeDesk(response+' '+response+' K45:V <script> N1:X',options,data,now);
assert.equal(plans.kick.picks.length,1);
assert.equal(plans.nico.picks.length,1);
assert.doesNotMatch(JSON.stringify(plans),/script/);
assert.deepEqual(decodeDesk('N22:V NO K0:A',options,data,now),{});

const storage=new Map();
storage.put=async(k,v)=>{for(const [key,value] of Object.entries(typeof k==='string'?{[k]:v}:k))storage.set(key,structuredClone(value));};
const hub={fetch:async(url,init)=>Response.json(await dispatchDesk(storage,url.split('desk-')[1],JSON.parse(init.body)))};
let calls=0;
const ai={run:async(name,input)=>{
 calls++;
 assert.match(name,/granite/);
 assert.ok(input.max_tokens<=112);
 return {response:'N1:C K1:A'};
}};
await updateDesk(hub,ai,async()=>data);
await updateDesk(hub,ai,async()=>data);
assert.equal(calls,1);
const read=await dispatchDesk(storage,'read',null,now+1000);
assert.equal(read.state,'ready');
assert.equal(read.plans.kick.picks[0].axis,'A');
assert.equal((await dispatchDesk(storage,'read',null,now+13*minute)).status,'waiting');
assert.equal(storage.get('budget').count,1);
const {lease}=await dispatchDesk(storage,'reserve',null,now+3*minute);
assert.ok(lease);
assert.deepEqual(await dispatchDesk(storage,'observe',{lease,enabled:true,data},lease),{});
storage.set('budget',{day:Math.floor((now+7*minute)/86400000),count:260});
const next=await dispatchDesk(storage,'reserve',null,now+7*minute);
assert.deepEqual(await dispatchDesk(storage,'observe',{...next,enabled:true,data},next.lease),{});
assert.equal(storage.get('publication').state,'limit');
const src=fs.readFileSync('rankings/v23.html','utf8').split('<script id="ranking-next-core">')[1].split('</script>')[0];
const api=vm.runInNewContext(src+';({apply:d=>liveDesk=d,insightsFor258,aiEditorial,journalismItems})',{URL,Date});
for(const p of ['nico','kick']){
 const f=frames[p];
 api.apply(null);
 const offline=api.insightsFor258(f,p,now);
 assert.ok(offline.scored && !offline.edited);
 api.apply({status:'ok',plans,changes:diffs});
 const online=api.insightsFor258(f,p,now);
 const item=online.recommendations[0].items[0];
 assert.ok(item.feature);
 assert.equal(item.id,plans[p].picks[0].id);
 assert.equal(online.focusLabel,'ギフト');
 assert.ok(online.articles.some(a=>a.points!==offline.articles.find(b=>a.id===b.id).points));
 assert.match(item.reason,/1\.15/);
 assert.ok(item.articleDetail.length);
 assert.equal(api.journalismItems(null,f,p,now).news[0].id,item.id);
 assert.equal(api.journalismItems(null,f,p,now).papers[0].id,item.id);
 const restarted=structuredClone(f);
 restarted.entries.find(r=>r.id===item.id).startedAt=new Date(now-minute).toISOString();
 assert.equal(api.insightsFor258(restarted,p,now).edited,null);
 assert.equal(api.insightsFor258({...f,fetchedAt:new Date(now+13*minute).toISOString()},p,now+13*minute).edited,null);
 api.apply(null);
 assert.ok(!api.insightsFor258(f,p,now).edited);
}
console.log('Live AI desk passed for both services');
