import assert from 'node:assert/strict';import {createHomeFrameProof935,createRawCollectorProof935} from '../rankings/tv-shared-chat-direct-proof-935.mjs';import {directFixedRoom935} from '../rankings/tv-shared-chat-direct-935.mjs';import {verifiedProgramRoom770} from '../rankings/tv-shared-chat-home-edge-770.mjs';
const now=Date.parse('2027-01-03T05:00:00+09:00'),start=now-600000,at=now-10000,iso=n=>new Date(n).toISOString();
const n={home:true,id:'lv123456',providerKind:'user',userId:'123',channelId:'',startedAt:iso(start)},c={home:true,id:'lv123457',providerKind:'channel',userId:'',channelId:'456',startedAt:iso(start)},k={home:true,id:'fixture',userId:'',startedAt:iso(start),viewerBroadcasterId288:'12345',viewerObservedAt287:at,viewerObservationVerified287:true};
const base={home:true,status:'ok',stale:false,fetchedAt:iso(at),snapshotAt:iso(at+100)};
const initial={status:'ok',homeConnected:true,frames:{nico:{...base,source:'自宅サーバー / ニコニコ生放送・公式直接取得',entries:[n,c]},kick:{...base,source:'自宅サーバー / Kick公式API',entries:[k]}}};
let snapshot=structuredClone(initial);const f=createHomeFrameProof935({readSnapshot:()=>snapshot,clock:()=>now});
for(const t of [{p:'nico',id:'u123',program:n.id,start},{p:'nico',id:'c456',program:c.id,start},{p:'kick',id:k.id,program:k.id,start,uid:'12345'}]){
 const room=t.p==='kick'?'kick:fixture:12345':'nico:'+t.id;
 assert.equal(directFixedRoom935(t,await f.proof(t),now),room);
 assert.equal(verifiedProgramRoom770(t,await f.programProof(t),now),room);
 assert.equal(await f.programProof({...t,start:start+1}),null);
}
const t={p:'kick',id:k.id,program:k.id,start,uid:'12345'};
assert.equal(await f.programProof({...t,uid:'99999'}),null);
for(const mutate of [
 s=>s.homeConnected=false,s=>s.frames.kick.stale=true,s=>s.frames.kick.source='Cloudflare backup',s=>s.frames.kick.fetchedAt=iso(now-31000),s=>s.frames.kick.entries[0].viewerObservedAt287=now-31000,s=>s.frames.kick.entries[0].viewerObservationVerified287=false,s=>s.frames.kick.entries[0].home=false,s=>s.frames.kick.entries.push({...k}),s=>s.frames.kick.entries=[],s=>s.frames.kick.entries[0].viewerBroadcasterId288=''
]){snapshot=structuredClone(initial);mutate(snapshot);assert.equal(await f.programProof(t),null);}
snapshot=structuredClone(initial);assert.equal(await f.proof({p:'nico',id:'u999'}),null);assert.equal(await f.proof({p:'kick',id:'missing'}),null);
console.log('PASS strict actual home frame shape: Nico user/channel, Kick verified UID, exact start, stale/ambiguous/unranked fail closed.');

const raw={niconico:{source:'ニコニコ生放送・公式直接取得',at:iso(at),stale:false,rows:[{...n,nicoObservedAt:at}]},kick:{source:'Kick公式API',at:iso(at),stale:false,rows:[{id:'fixture',startedAt:iso(start),kickBroadcasterId:'12345'}]},errors:{}};
let source=structuredClone(raw);const verified=createRawCollectorProof935({readRaw:()=>source,clock:()=>now});
const nt={p:'nico',id:'u123',program:n.id,start};
assert.equal(verifiedProgramRoom770(nt,await verified.programProof(nt),now),'nico:u123');
assert.equal(verifiedProgramRoom770(t,await verified.programProof(t),now),'kick:fixture:12345');
source.niconico.rows[0].nicoObservedAt=now-45000;assert.equal(await verified.programProof(nt),null);assert.equal(directFixedRoom935(nt,await verified.proof(nt),now),'nico:u123');
source.niconico.rows[0].nicoObservedAt=now-61000;assert.equal(await verified.proof(nt),null);
source=structuredClone(raw);source.errors.kick='collector error';assert.equal(await verified.programProof(t),null);source=structuredClone(raw);source.kick.rows[0].kickBroadcasterId='';assert.equal(await verified.programProof(t),null);
console.log('PASS raw collector freshness: retained Nico rows do not inherit new timestamp; exact official Kick ID, failure gate.');
