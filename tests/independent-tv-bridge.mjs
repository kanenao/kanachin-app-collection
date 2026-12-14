import assert from 'node:assert/strict';
import {pathStatus,makeTvPayload,bridgeTick,statusEndpoint,hlsSessionCount} from '../tools/independent-tv/status-bridge.mjs';
const now=1800000000000,onlineTime=new Date(now-60000).toISOString(),row={name:'tv',online:true,available:true,onlineTime,source:{type:'rtmpConn',id:'private-id'}},doc={itemCount:1,pageCount:1,items:[row]};
assert.deepEqual(pathStatus(doc,now),{live:true,startedAt:now-60000});
assert.deepEqual(pathStatus({itemCount:0,pageCount:0,items:[]},now),{live:false,startedAt:null});
assert.deepEqual(pathStatus({...doc,items:[{...row,online:false}]},now),{live:false,startedAt:null});
for(const r of [{...row,online:undefined},{...row,available:false},{...row,source:{type:'hlsSource'}},{...row,onlineTime:new Date(now+1).toISOString()}])assert.equal(pathStatus({...doc,items:[r]},now),null);
assert.equal(pathStatus({...doc,pageCount:2},now),null);
const metadata={title:'独自テレビ',schedule:[{title:'ランキング速報',from:now-1000,to:now+1000}]};
assert.equal(makeTvPayload(pathStatus(doc,now),metadata,now).title,'ランキング速報');
const cruise={platform:'kick',id:'sample_channel',name:'試験配信者',title:'試験番組',position:2,total:4,observedAt:now-1000};
const cruiseMeta={title:'LIVEクルーズ',schedule:[{title:'配信巡回',kind:'live-cruise',from:now-2000,to:now+30000}],cruise};
assert.deepEqual(makeTvPayload(pathStatus(doc,now),cruiseMeta,now).cruise,cruise);
assert.equal(makeTvPayload(pathStatus(doc,now),cruiseMeta,now).schedule[0].kind,'live-cruise');
assert.equal(makeTvPayload({live:false,startedAt:null},cruiseMeta,now).cruise,undefined);
assert.equal(makeTvPayload(pathStatus(doc,now),{...cruiseMeta,cruise:{...cruise,observedAt:now-16000}},now).cruise,undefined);
assert.equal(makeTvPayload(pathStatus(doc,now),{title:'<script>',schedule:[]},now),null);
const endpoint='https://example.com/api/independent-tv',token='test-token-012345678901234567890123456789',calls=[];
const reply=(d,status=200)=>({ok:status===200,status,text:async()=>JSON.stringify(d)});
const fetcher=async(url,opts)=>{calls.push({url,opts});return url===endpoint?reply({status:'accepted'}):reply(doc)};
const options={fetcher,clock:()=>now,metadata:async()=>metadata,endpoint,token};
assert.equal((await bridgeTick(options)).status,'dry-run');assert.equal(calls.length,3);assert.equal(calls[0].opts.headers,undefined);
assert.equal((await bridgeTick({...options,publish:true})).status,'accepted');const req=calls.at(-1);assert.equal(req.url,endpoint);assert.equal(req.opts.redirect,'error');assert.equal(req.opts.headers.authorization,'Bearer '+token);const sent=JSON.parse(req.opts.body);assert.equal(sent.live,true);assert.equal(sent.startedAt,now-60000);assert.equal(sent.source,undefined);assert.equal(sent.token,undefined);
assert.equal((await bridgeTick({...options,publish:true,fetcher:async()=>{throw Error('offline')}})).status,'source-unavailable');
assert.equal((await bridgeTick({...options,publish:true,fetcher:async(url)=>url===endpoint?reply({status:'older-or-duplicate'},409):reply(doc)})).status,'older-or-duplicate');
assert.equal((await bridgeTick({...options,publish:true,endpoint:'http://example.com/api/independent-tv'})).status,'unconfigured');
assert.equal(statusEndpoint(endpoint+'?token=bad'),null);
assert.equal(hlsSessionCount('hls_sessions{path="tv"} 0\n'),0);
assert.equal(hlsSessionCount('hls_sessions{path="other"} 100\nhls_sessions{path="tv"} 12\nhls_sessions_outbound_bytes{path="tv"} 999'),12);
for(const s of ['','hls_sessions{path="other"} 10','hls_sessions{path="tv"} -1','hls_sessions{path="tv"} 1.5','hls_sessions{path="tv"} 1\nhls_sessions{path="tv"} 2'])assert.equal(hlsSessionCount(s),null);
const scrape=async(url)=>url.includes('/metrics?')?{ok:true,text:async()=>'hls_sessions{path="tv"} 12\n'}:reply(doc);
const measured=await bridgeTick({...options,fetcher:scrape});assert.deepEqual(measured.payload.viewerSessions,{source:'mediamtx-hls-sessions',count:12,observedAt:now});
let reads=0;const restarted=await bridgeTick({...options,fetcher:async(url)=>url.includes('/metrics?')?{ok:true,text:async()=>'hls_sessions{path="tv"} 12\n'}:reply(++reads===1?doc:{...doc,items:[{...row,onlineTime:new Date(now-1000).toISOString()}]})});assert.equal(restarted.payload.viewerSessions,undefined);assert.equal(restarted.payload.startedAt,now-1000);
// A failing optional metric must not hide a stopped or inaccessible mandatory video source.
for(const failure of ['missing','http','throw']){
 let localReads=0;
 const stop=await bridgeTick({...options,fetcher:async url=>{if(url.includes('/metrics?')){if(failure==='throw')throw Error('metrics offline');return failure==='http'?reply({},503):reply({});}return reply(++localReads===1?doc:{...doc,items:[{...row,online:false}]});}});
 assert.equal(localReads,2);assert.equal(stop.status,'dry-run');assert.equal(stop.payload.live,false);assert.equal(stop.payload.viewerSessions,undefined);
}
for(const failure of ['throw','http','invalid']){
 let localReads=0,posts=0;
 const bad=await bridgeTick({...options,publish:true,fetcher:async url=>{if(url===endpoint){posts++;return reply({status:'accepted'});}if(url.includes('/metrics?'))return {ok:true,text:async()=>'hls_sessions{path="tv"} 12\n'};if(++localReads===1)return reply(doc);if(failure==='throw')throw Error('source offline');return failure==='http'?reply({},503):reply({...doc,items:[{...row,available:false}]});}});
 assert.equal(bad.status,failure==='invalid'?'source-invalid':'source-unavailable');assert.equal(posts,0);
}
let tick=now,localReads=0;const delayed=await bridgeTick({...options,clock:()=>tick,metadata:async()=>{tick+=30000;return metadata;},fetcher:async url=>{if(url.includes('/metrics?')){tick+=2000;throw Error('metric unavailable');}localReads++;tick+=1000;return reply(doc);}});
assert.equal(localReads,2);assert.equal(delayed.payload.observedAt,now+34000);assert.equal(delayed.payload.viewerSessions,undefined);
console.log('TV bridge: actual RTMP source, offline, schedule, dry-run, explicit publication and failure handling passed');

const planNow=1800000000000,plannedMeta={title:'KANACHIN TV',scheduleSource:'obs-planned-clock',generatedAt:planNow-1000,schedule:[{title:'ニュース',from:planNow-1000,to:planNow+60000,kind:'normal'}]};
assert.equal(makeTvPayload({live:true,startedAt:planNow-10000},plannedMeta,planNow).title,'予定：ニュース');
const expiredPlan=makeTvPayload({live:true,startedAt:planNow-10000},{...plannedMeta,generatedAt:planNow-90000},planNow);
assert.equal(expiredPlan.live,true);assert.equal(expiredPlan.schedule.length,0);assert.equal(expiredPlan.title,'KANACHIN TV（OBS送出）');
