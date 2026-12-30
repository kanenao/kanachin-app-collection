import assert from 'node:assert/strict';
import {viewerComments353,makeViewerComments812} from '../rankings/viewer-comments-353.mjs';
const now=Date.now(),start=now-100000,p='nico',id='lv123456',url='https://fixture.local/api/viewer-comments?platform=nico&id='+id+'&start='+start;
let calls=0,lookups=0;const cache=new Map(),io={cache:{match:async r=>cache.get(r.url)?.clone(),put:async(r,v)=>cache.set(r.url,v.clone())},sessions:async()=>{lookups++;return [{p,id,start}]},comments:async s=>{calls++;assert.equal(s.start,start);return [{at:now-1000,body:'公開コメント',userId:'private'}, {at:now-900,body:'hello https://example.com test@example.com 090-1234-5678'}, {at:now-800,body:'公開コメント2'}, {at:now+60000,body:'未来'}, {at:now-100000,body:'過去'}]}};
const r=await viewerComments353(new Request(url),io,now),d=await r.json();assert.equal(d.status,'ok');assert.equal(d.rows.length,3);assert.equal(d.rows[0].body,'公開コメント');assert.deepEqual(Object.keys(d.rows[0]),['at','body']);assert.doesNotMatch(JSON.stringify(d),/private|example.com|090-1234/);assert.equal(r.headers.get('Cache-Control'),'no-store');
await viewerComments353(new Request(url),io,now+1000);assert.equal(calls,1);assert.equal(lookups,1);
assert.equal((await viewerComments353(new Request(url.replace(String(start),String(start+1))),io,now)).status,404);
assert.equal((await viewerComments353(new Request(url,{method:'POST'}),io,now)).status,405);
assert.equal((await viewerComments353(new Request(url,{headers:{'sec-fetch-site':'cross-site'}}),io,now)).status,400);
assert.equal((await viewerComments353(new Request(url.replace(id,'lvxxx')),io,now)).status,400);
const failed=await makeViewerComments812()(new Request(url),{...io,cache:{match:async()=>null,put:async()=>{}},comments:async()=>{throw Error('rate-limited');}},now);assert.equal((await failed.json()).status,'unavailable');
console.log('Public viewer comments: exact active session, cache, bounded sanitized text, no write/post, honest failure PASS');

const limitRows=Array.from({length:75},(_,i)=>({at:now-2000+i,body:'コメント '+i}));let evidence703;const io2={...io,recordEvidence:d=>{evidence703=d;},cache:{match:async()=>null,put:async()=>{}},comments:async()=>limitRows};const data2=await(await makeViewerComments812()(new Request(url),io2,now)).json();assert.equal(data2.rows.length,60);assert.equal(data2.sampleLimit,60);assert.equal(evidence703.rows.length,30);assert.equal(evidence703.rows.at(-1).body,data2.rows.at(-1).body);assert.equal(data2.refreshMs,8000);assert.equal(data2.rows.at(-1).body,'コメント 74');const kickURL=url.replace('platform=nico&id='+id,'platform=kick&id=testslug');const kd=await(await viewerComments353(new Request(kickURL),{...io2,sessions:async()=>[{p:'kick',id:'testslug',start}]},now)).json();assert.equal(kd.refreshMs,3000);
const manual=await makeViewerComments812()(new Request(url),{...io2,sessions:async()=>[],lookup:async()=>({p,id,start})},now);assert.equal((await manual.json()).status,'ok');
const wrong=await makeViewerComments812()(new Request(url),{...io2,sessions:async()=>[],lookup:async()=>({p,id,start:start-1})},now);assert.equal(wrong.status,404);

const autoURL=kickURL.replace(String(start),'auto');let calls422=0,lookups422=0;
const autoIO={cache:{match:async()=>null,put:async()=>{}},sessions:async()=>{throw Error('home unavailable');},lookup:async(id,p)=>{lookups422++;assert.equal(id,'testslug');assert.equal(p,'kick');return {p,id,start};},comments:async()=>{calls422++;await new Promise(r=>setTimeout(r,15));return limitRows;}};
const parallel=await Promise.all(Array.from({length:8},()=>viewerComments353(new Request(autoURL),autoIO,now)));
assert.equal(calls422,1);assert.equal(lookups422,1);for(const r of parallel){const d=await r.json();assert.equal(d.status,'ok');assert.equal(d.start,start);assert.equal(d.refreshMs,3000);}
const unavailable=await makeViewerComments812()(new Request(autoURL),{...autoIO,lookup:async()=>null},now);assert.equal(unavailable.status,404);
const throttled=await makeViewerComments812()(new Request(autoURL),{...autoIO,lookup:async()=>{throw Error('rate-limited');}},now);assert.equal((await throttled.json()).refreshMs,45000);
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

// The official Nico watch page can be reused only in the same request after exact public-session verification.
// Endpoint is never returned in the public viewer JSON.
const nicoStart=Date.now()-600000,endpoint='https://live2.nicovideo.jp/wsapi/v2/watch/123456',nicoSession={p:'nico',id:'lv123456',start:nicoStart,from:nicoStart,to:Date.now(),nicoIdentity611:{id:'lv123456',start:nicoStart,endpoint,verifiedAt:Date.now()}};
let watchPages611=0,connects611=0;
const nicoIO={fetchBounded:async()=>{watchPages611++;return 'fixture';},publicNicoDetail:()=>({statisticsEndpoint:endpoint,startedAt:new Date(nicoStart).toISOString()}),nicoFetchNoRedirect:async e=>{connects611++;assert.equal(e,endpoint);throw Error('fixture stop');}};
await assert.rejects(()=>reportComments(nicoSession,nicoIO,{viewer:true}),/fixture stop/);assert.equal(watchPages611,0);assert.equal(connects611,1);
await assert.rejects(()=>reportComments({...nicoSession,nicoIdentity611:{...nicoSession.nicoIdentity611,verifiedAt:Date.now()-30001}},nicoIO,{viewer:true}),/fixture stop/);assert.equal(watchPages611,1);
await assert.rejects(()=>reportComments({...nicoSession,nicoIdentity611:{...nicoSession.nicoIdentity611,endpoint:'https://example.com/wsapi/v2/watch/123456'}},nicoIO,{viewer:true}),/fixture stop/);assert.equal(watchPages611,2);
const ephemeral=await(await makeViewerComments812()(new Request(url.replace(String(start),'auto')),{...io2,lookup:async()=>({p,id,start,nicoIdentity611:{endpoint:'https://example.invalid/private',verifiedAt:now}})},now)).json();assert.equal(ephemeral.status,'ok');assert.doesNotMatch(JSON.stringify(ephemeral),/nicoIdentity611|example.invalid/);

// NDGR latest available sample returns promptly without retrospective fill after current rows.
const {readNicoSample}=await import('../rankings/report-comments.mjs'),enc=new TextEncoder(),fieldsMap=new Map();
const pack=(pairs)=>{const bytes=new Uint8Array([fieldsMap.size+1]);fieldsMap.set(bytes,new Map(pairs));return bytes;};
const currentAt=Math.floor(Date.now()/1000),from611=(currentAt-60)*1000,now611=(currentAt-1)*1000;
const segment=pack([[1,pack([[1,BigInt(currentAt-20)]])],[2,pack([[1,BigInt(currentAt)]])],[3,enc.encode('https://msg.nicovideo.jp/current')]]);
const entry=new Map([[1,segment]]),stamp611=pack([[1,BigInt(currentAt)]]),meta611=pack([[2,stamp611]]),raw611=pack([[1,pack([[1,enc.encode('現在のテストコメント')]])]]),chunk611=new Map([[1,meta611],[2,raw611]]);
let views611=0,segmentReads611=0,back611=0;
const sampleIO={activityFields:b=>fieldsMap.get(b),activityFeedUrl:s=>new URL(s),activityFrames:async function*(u){if(u.hostname==='view.nicovideo.jp'){views611++;yield entry;return;}segmentReads611++;yield chunk611;},activityBytes:async()=>{back611++;throw Error('not expected');}};
const samples611=[];await readNicoSample(sampleIO,new URL('https://view.nicovideo.jp/feed'),new AbortController().signal,samples611,from611,now611,30,{viewer:true});assert.equal(samples611.length,1);assert.equal(samples611[0].at,currentAt*1000);assert.equal(views611,1);assert.equal(segmentReads611,1);assert.equal(back611,0);
console.log('Nico viewer first sample: ephemeral exact endpoint, never expose it, latest current comment without retrospective fill PASS');

const segment2=pack([[1,pack([[1,BigInt(currentAt-40)]])],[2,pack([[1,BigInt(currentAt-20)]])],[3,enc.encode('https://msg.nicovideo.jp/previous')]]),segment3=pack([[1,pack([[1,BigInt(currentAt-60)]])],[2,pack([[1,BigInt(currentAt-40)]])],[3,enc.encode('https://msg.nicovideo.jp/oldest')]]);let reads703=0;const moreIO={...sampleIO,activityFrames:async function*(u){if(u.hostname==='view.nicovideo.jp'){yield entry;yield new Map([[1,segment2]]);yield new Map([[1,segment3]]);return;}reads703++;yield chunk611;}};const more=[];await readNicoSample(moreIO,new URL('https://view.nicovideo.jp/feed'),new AbortController().signal,more,from611,now611,60,{viewer:true});assert.equal(reads703,2);assert.equal(more.length,2);assert.equal(back611,0);console.log('Nico selected sample bounded to two segments, no retrospective fill after current rows PASS');

const scheduleEnd=start+7200000;
for(const end of [scheduleEnd,start-1,start+8*86400000,undefined]){
 const d=await(await makeViewerComments812()(new Request(url.replace(String(start),'auto')),{...io2,lookup:async()=>({p,id,start,scheduledEnd:end})},now)).json();
 assert.equal(d.scheduledEnd,end===scheduleEnd?end:undefined);
}
const noKickEnd=await(await makeViewerComments812()(new Request(kickURL.replace(String(start),'auto')),{...io2,lookup:async()=>({p:'kick',id:'testslug',start,scheduledEnd:scheduleEnd})},now)).json();assert.equal(noKickEnd.scheduledEnd,undefined);
console.log('Exact selected Nico schedule; future extension accepted, invalid/Kick end omitted PASS');
