import assert from 'node:assert/strict';
import {viewerComments353} from '../rankings/viewer-comments-353.mjs';
const now=Date.now(),start=now-100000,p='nico',id='lv123456',url='https://fixture.local/api/viewer-comments?platform=nico&id='+id+'&start='+start;
let calls=0,lookups=0;const cache=new Map(),io={cache:{match:async r=>cache.get(r.url)?.clone(),put:async(r,v)=>cache.set(r.url,v.clone())},sessions:async()=>{lookups++;return [{p,id,start}]},comments:async s=>{calls++;assert.equal(s.start,start);return [{at:now-1000,body:'公開コメント',userId:'private'}, {at:now-900,body:'hello https://example.com test@example.com 090-1234-5678'}, {at:now-800,body:'公開コメント2'}, {at:now+1,body:'未来'}, {at:now-100000,body:'過去'}]}};
const r=await viewerComments353(new Request(url),io,now),d=await r.json();assert.equal(d.status,'ok');assert.equal(d.rows.length,3);assert.equal(d.rows[0].body,'公開コメント');assert.deepEqual(Object.keys(d.rows[0]),['at','body']);assert.doesNotMatch(JSON.stringify(d),/private|example.com|090-1234/);assert.equal(r.headers.get('Cache-Control'),'no-store');
await viewerComments353(new Request(url),io,now+1000);assert.equal(calls,1);assert.equal(lookups,1);
assert.equal((await viewerComments353(new Request(url.replace(String(start),String(start+1))),io,now)).status,404);
assert.equal((await viewerComments353(new Request(url,{method:'POST'}),io,now)).status,405);
assert.equal((await viewerComments353(new Request(url,{headers:{'sec-fetch-site':'cross-site'}}),io,now)).status,400);
assert.equal((await viewerComments353(new Request(url.replace(id,'lvxxx')),io,now)).status,400);
const failed=await viewerComments353(new Request(url),{...io,cache:{match:async()=>null,put:async()=>{}},comments:async()=>{throw Error('rate-limited');}},now);assert.equal((await failed.json()).status,'unavailable');
console.log('Public viewer comments: exact active session, cache, bounded sanitized text, no write/post, honest failure PASS');

const limitRows=Array.from({length:45},(_,i)=>({at:now-2000+i,body:'コメント '+i}));const io2={...io,cache:{match:async()=>null,put:async()=>{}},comments:async()=>limitRows};const data2=await(await viewerComments353(new Request(url),io2,now)).json();assert.equal(data2.rows.length,30);assert.equal(data2.refreshMs,8000);assert.equal(data2.rows.at(-1).body,'コメント 44');const kickURL=url.replace('platform=nico&id='+id,'platform=kick&id=testslug');const kd=await(await viewerComments353(new Request(kickURL),{...io2,sessions:async()=>[{p:'kick',id:'testslug',start}]},now)).json();assert.equal(kd.refreshMs,3000);
const manual=await viewerComments353(new Request(url),{...io2,sessions:async()=>[],lookup:async()=>({p,id,start})},now);assert.equal((await manual.json()).status,'ok');
const wrong=await viewerComments353(new Request(url),{...io2,sessions:async()=>[],lookup:async()=>({p,id,start:start-1})},now);assert.equal(wrong.status,404);

const autoURL=kickURL.replace(String(start),'auto');let calls422=0,lookups422=0;
const autoIO={cache:{match:async()=>null,put:async()=>{}},sessions:async()=>{throw Error('home unavailable');},lookup:async(id,p)=>{lookups422++;assert.equal(id,'testslug');assert.equal(p,'kick');return {p,id,start};},comments:async()=>{calls422++;await new Promise(r=>setTimeout(r,15));return limitRows;}};
const parallel=await Promise.all(Array.from({length:8},()=>viewerComments353(new Request(autoURL),autoIO,now)));
assert.equal(calls422,1);assert.equal(lookups422,1);for(const r of parallel){const d=await r.json();assert.equal(d.status,'ok');assert.equal(d.start,start);assert.equal(d.refreshMs,3000);}
const unavailable=await viewerComments353(new Request(autoURL),{...autoIO,lookup:async()=>null},now);assert.equal(unavailable.status,404);
const throttled=await viewerComments353(new Request(autoURL),{...autoIO,lookup:async()=>{throw Error('rate-limited');}},now);assert.equal((await throttled.json()).refreshMs,45000);
console.log('On-demand unranked Kick session, concurrent dedup and upstream backoff PASS');

// Actual viewer samples reuse only a fresh verified identity, ask for the newest page only,
 // and include comments that arrived while the request was being served.
const {reportComments}=await import('../rankings/report-comments.mjs');
const requestAt=Date.now()-1000,liveStart=requestAt-60000,identity={channelId:'55',room:'56',startedAt:new Date(liveStart).toISOString(),verifiedAt:Date.now()};
let profiles=0,pages=0;
const reportIO={fetchBounded:async()=>{profiles++;return JSON.stringify({slug:'testslug',livestream:{is_live:true,start_time:new Date(liveStart).toISOString()}})},kickVerifiedIdentity:()=>identity,kickChatTime:x=>typeof x==='number'?x:Date.parse(x),readKickHistoryPage:async(i,c)=>{pages++;assert.equal(i.room,'56');assert.equal(c,'');return {data:{messages:[{created_at:requestAt+1,chatroom_id:'56',content:'request in progress'},{created_at:requestAt-1,chatroom_id:'56',content:'before request'},{created_at:requestAt+1,chatroom_id:'99',content:'other room'}],cursor:'old'}};}};
const selection={p:'kick',id:'testslug',start:liveStart,from:liveStart,to:requestAt,kickIdentity603:identity};
const latest=await reportComments(selection,reportIO,{viewer:true});assert.equal(profiles,0);assert.equal(pages,1);assert.equal(latest.at(-1).body,'request in progress');assert.doesNotMatch(JSON.stringify(latest),/other room/);
const stale=await reportComments({...selection,kickIdentity603:{...identity,verifiedAt:Date.now()-10000}},reportIO,{viewer:true});assert.equal(profiles,1);assert.equal(pages,2);assert.equal(stale.length,2);
console.log('Kick viewer current one-page sample, strict room/session, fresh identity reuse, late arriving current comments PASS');
