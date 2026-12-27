import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {sampleDesk,compareDesk,candidatesDesk,promptDesk,decodeDesk,dispatchDesk,updateDesk} from '../rankings/ai-desk.mjs';

const now=Date.now(), minute=60000, start=now-10*minute;
const frame=(p,at=now)=>({status:'ok',home:true,fetchedAt:new Date(at).toISOString(),
 entries:Array.from({length:8},(_,i)=>({id:p==='nico'?'lv56780'+i:'secretchannel'+i,startedAt:new Date(start).toISOString(),
  name:'secret creator',title:'secret title',visitors:500-i*10,comments:10+i*4,gift:i*5,advertising:10,viewers:100+i*10,
  activeWindowSeconds:600,activePartial:false,activeSampledAt:new Date(at).toISOString(),activeUsers:10-i,kicksGift:10*i}))});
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
 if(name.includes("bge-m3"))return {data:input.text.map((_,i)=>Array.from({length:12},(_,j)=>Number(i===j)))};
 calls++;
 assert.match(name,/granite/);
 const lines=input.messages[1].content.split('\n').slice(1);
 assert.ok(lines.every(x=>x.startsWith(lines[0][0])));
 assert.ok(input.max_tokens<=112);
 return {response:'N1:C K1:A'};
}};
await updateDesk(hub,ai,async()=>data);
await updateDesk(hub,ai,async()=>data);
assert.equal(calls,2);
const read=await dispatchDesk(storage,'read',null,now+1000);
assert.equal(read.state,'ready');
assert.equal(read.plans.kick.picks[0].axis,'A');
assert.equal(read.plans.nico.picks[0].axis,'C');
assert.deepEqual(read.states,{nico:'ready',kick:'ready'});
assert.equal((await dispatchDesk(storage,'read',null,now+13*minute)).status,'waiting');
assert.equal(storage.get('budget').count,2);
const {lease}=await dispatchDesk(storage,'reserve',null,now+3*minute);
assert.ok(lease);
assert.deepEqual(await dispatchDesk(storage,'observe',{lease,enabled:true,data},lease),{});
storage.set('budget',{day:Math.floor((now+7*minute)/86400000),count:260});
const next=await dispatchDesk(storage,'reserve',null,now+7*minute);
assert.deepEqual(await dispatchDesk(storage,'observe',{...next,enabled:true,data},next.lease),{});
assert.equal(storage.get('publication').state,'limit');
const src=fs.readFileSync('rankings/v23.html','utf8').split('<script id="ranking-next-core">')[1].split('</script>')[0];
const api=vm.runInNewContext(src+';({apply:d=>liveDesk=d,insightsFor258,aiEditorial,journalismItems,programObservations520})',{URL,Date});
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
 assert.match(item.recommendation,/ギフトでの応援/);
 const sparse=structuredClone(f);
 sparse.entries.forEach((r,i)=>{r.active10m=r.activeUsers=i===0?250:null;});
 const mixed=structuredClone(plans);
 mixed[p].picks.unshift({id:sparse.entries[0].id,start,axis:'A'});
 api.apply({status:'ok',plans:mixed,changes:diffs});
 const partial=api.insightsFor258(sparse,p,now);
 assert.equal(partial.focusLabel,'ギフト');
 assert.equal(partial.recommendations[0].items[0].id,item.id);
 assert.equal(partial.selected,1);
 api.apply({status:'ok',plans,changes:diffs});
 assert.ok(online.articles.some(a=>a.points!==offline.articles.find(b=>a.id===b.id).points));
 assert.match(item.reason,/1\.15/);
 assert.ok(item.articleDetail.length);
 assert.equal(api.journalismItems(null,f,p,now).news.length,0,'small variations do not become breaking news');
 assert.equal(api.journalismItems(null,f,p,now).papers.length,0,'no newspaper without meaningful comparison');assert.equal(api.journalismItems(null,f,p,now).articles.length,0,'no article without authorized material');
 assert.equal(api.programObservations520(f,p,now).length,f.entries.length);
 const restarted=structuredClone(f);
 restarted.entries.find(r=>r.id===item.id).startedAt=new Date(now-minute).toISOString();
 assert.equal(api.insightsFor258(restarted,p,now).edited,null);
 assert.equal(api.insightsFor258({...f,fetchedAt:new Date(now+17*minute).toISOString()},p,now+17*minute).edited,null);
 api.apply(null);
 assert.ok(!api.insightsFor258(f,p,now).edited);
}
console.log('Live AI desk passed for both services');

// AI articles, news, recommendations, scores and papers cover the full live frame.
const many={};
for(const p of ['nico','kick']){
 many[p]={...frame(p),entries:Array.from({length:p==='nico'?100:50},(_,i)=>({
  id:p==='nico'?'lv55500'+String(i).padStart(3,'0'):'longtail-'+i,title:'対戦ゲーム '+i,name:'選手'+i,startedAt:new Date(start).toISOString(),
  visitors:3000-i,comments:600-i,viewers:1500-i,gift:i,kicksGift:i
 }))};
}
const all=sampleDesk(many,null,now);
const longlist=candidatesDesk(all,{});
assert.equal(longlist.size,150);
assert.equal(new Set([...longlist.values()].map(x=>x.id)).size,150);
assert.match(promptDesk(longlist)[1].content,/N100 /);
assert.match(promptDesk(longlist)[1].content,/K50 /);
assert.doesNotMatch(JSON.stringify(promptDesk(longlist)),/選手|対戦ゲーム|longtail/);
const tailPlan=decodeDesk('N100:G K50:G',longlist,all,now);
assert.ok(tailPlan.nico&&tailPlan.kick);
const fullStore=new Map();
fullStore.put=async(k,v)=>{for(const [key,value] of Object.entries(typeof k==='string'?{[k]:v}:k))fullStore.set(key,structuredClone(value));};
let embedCount=0;
const fullAI={run:async(name,q)=>{
 if(name.includes('granite'))return {response:'N100:G K50:G'};
 assert.match(name,/bge-m3/);
 const labels=q.text[0].includes('雑談と日常');
 if(!labels)embedCount+=q.text.length;
 return {data:q.text.map((_,i)=>Array.from({length:12},(_,j)=>Number((labels?i:1)===j)))};
}};
let tick=now;
const fullHub={fetch:async(url,init)=>Response.json(await dispatchDesk(fullStore,url.split('desk-')[1],JSON.parse(init.body),tick))};
await updateDesk(fullHub,fullAI,async()=>structuredClone(all));
assert.equal(embedCount,100); // 50 identical titles are shared across services.
const desk=await dispatchDesk(fullStore,'read',{},now+1000);
assert.equal(desk.topics.length,150);
assert.doesNotMatch(JSON.stringify([...fullStore.values()]),/対戦ゲーム|選手/);
tick+=180000;
await updateDesk(fullHub,fullAI,async()=>structuredClone(all));
assert.equal(embedCount,100);
api.apply(desk);
for(const p of ['nico','kick']){
 const f=many[p], v=api.insightsFor258(f,p,now+1000),n=f.entries.length;
 for(const list of [v.news,v.papers,v.articles,v.recommendations[0].items]){
  assert.equal(list.length,n);
  assert.equal(new Set(list.map(x=>x.id)).size,n);
  assert.equal(list.at(-1).genre,'ゲーム');
 }
 assert.equal(api.journalismItems(null,f,p,now+1000).papers.length,0);
 assert.equal(api.programObservations520(f,p,now+1000).length,n);
 assert.equal(v.scored,n);
 assert.equal(v.titleCount,n);
 const renamed=structuredClone(f);
 renamed.entries[0].title='別タイトル';
 assert.equal(api.insightsFor258(renamed,p,now+1000).titleCount,n-1);
 const sparse=structuredClone(f);
 sparse.entries.push({id:p==='nico'?'lv9999999':'empty',startedAt:start,title:'未取得',live:true});
 const extra=api.insightsFor258(sparse,p,now+1000);
 assert.equal(extra.total,n+1);assert.equal(extra.scored,n);
 assert.equal(extra.articles.at(-1).points,undefined);assert.equal(extra.articles.at(-1).coverage522.used,0);
}
console.log('Every live program included: 100 Nico, 50 Kick, numeric scores/observations, no fabricated articles, missing data and changed titles');

// Model failures are isolated; selection retry never spends more than the daily cap.
const failureStore=new Map();
failureStore.put=async(k,v)=>{for(const [key,value] of Object.entries(typeof k==='string'?{[k]:v}:k))failureStore.set(key,structuredClone(value));};
const failureHub={fetch:async(url,init)=>Response.json(await dispatchDesk(failureStore,url.split('desk-')[1],JSON.parse(init.body),now))};
await updateDesk(failureHub,{run:async(name,q)=>{if(!name.includes('granite'))return fullAI.run(name,q);if(q.messages[1].content.split('\n')[1].startsWith('K'))throw Error('Kick failure');return {response:'N100:G'};}},async()=>structuredClone(all));
const partial=await dispatchDesk(failureStore,'read',{},now+1000);
assert.equal(partial.states.kick,'unavailable');assert.equal(partial.states.nico,'ready');
assert.equal(partial.plans.nico.picks[0].id,tailPlan.nico.picks[0].id);
assert.equal(partial.plans.kick,undefined);assert.equal(partial.topics.length,150);
assert.equal(failureStore.get('budget').count,2);
