import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {extraPrograms,savePrograms,restorePrograms} from '../rankings/ai-backup.mjs';
import {sampleDesk} from '../rankings/ai-desk.mjs';
import {reportSessions} from '../rankings/live-reporter.mjs';
const code=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const section=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
const now=Date.now(), startedAt=new Date(now-3600000).toISOString(), fetchedAt=new Date(now-5000).toISOString();
const nico=Array.from({length:102},(_,i)=>({programId:'lv'+(500000+i),title:'番組'+i,startedAt,isOnAir:true,statistics:{watchCount:1000-i,commentCount:i}}));
const kick=Array.from({length:52},(_,i)=>({id:'user-'+i,title:'配信'+i,startedAt,viewers:200-i,profilePicture:'ignored'}));
const sandbox={Request,Response,URL,extraPrograms,caches:{default:{match:async()=>null,put:async()=>{}}},
 rankingCacheKeys:()=>['new','old'].map(p=>new Request('https://site.invalid/?v='+p)),
 fetchBounded:async()=>JSON.stringify({data:nico}),enrichPublicNico:async rows=>assert.equal(rows.slice(0,10).length,10),
 kickRanking:async(env,limit)=>({fetchedAt,entries:kick.slice(0,limit)}),
 enrichKickPublicMetrics:async data=>{assert.equal(data.entries.length,10);return data;},
 json:body=>Response.json(body)};
const src=section('function directNicoText','async function kickRanking(env')+section('function rankKick(rows','\n')+'\n'+section('async function rankingResponse','function kickRankingStream');
const {collectDirectNico,rankKick,rankingResponse}=vm.runInNewContext(src+';({collectDirectNico,rankKick,rankingResponse})',sandbox);
let calls=0;
const read=async()=>{calls++;return JSON.stringify({data:nico})};
assert.equal((await collectDirectNico(read)).rows.length,10);
assert.equal((await collectDirectNico(read,10,3,0,100)).rows.length,100);
assert.equal(calls,2);
assert.equal(rankKick(kick).length,10);
assert.equal(rankKick(kick,50).length,50);
const frames={},store=new Map();
store.put=async(k,v)=>store.set(k,structuredClone(v));
for(const [p,expected] of [['nico',100],['kick',50]]){
 const get=async wide=>(await rankingResponse(new Request('https://site.invalid/'),{},p,null,wide)).json();
 const front=await get(false);
 assert.equal(front.entries.length,10);
 assert.equal(front.extraPrograms,undefined);
 const data=await get(true);
 assert.equal(data.entries.length,10);
 assert.equal(data.extraPrograms.length,expected-10);
 assert.equal(data.extraPrograms[0].profilePicture,undefined);
 data.extraPrograms.push(data.extraPrograms[0]);
 await savePrograms(store,p,data);
 assert.ok(!('extraPrograms' in data));
 for(const mismatch of [{stale:true},{fetchedAt:new Date(now-30000).toISOString()},{entries:[...data.entries].reverse()}]){
  const copy=structuredClone({...data,...mismatch});await restorePrograms(store,p,copy);assert.equal(copy.entries.length,10);
 }
 await restorePrograms(store,p,data);
 assert.equal(data.entries.length,expected);
 assert.equal(new Set(data.entries.map(r=>r.id)).size,expected);
 frames[p]=data;
}
const all=sampleDesk(null,frames,Date.now());
assert.equal(all.nico.rows.length,100);assert.equal(all.kick.rows.length,50);
assert.equal(reportSessions(frames,Date.now()).length,150);
console.log('Backup roster: 100 Nico, 50 Kick, same observation only, unchanged public top 10 and lookup count');
