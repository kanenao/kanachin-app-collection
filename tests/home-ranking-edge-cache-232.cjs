'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const worker=fs.readFileSync('worker.js','utf8');
const start=worker.indexOf('const homeRankGate780='),end=worker.indexOf('export default',start);
assert.ok(start>=0&&end>start);
let now=100000,observed=100000,fetches=0,saved=null,success=true,ttl='',gift=5,padding=0,partial=false;
const continuity=new Function(fs.readFileSync('rankings/ranking-continuity-691.mjs','utf8').replace(/export function /g,'function ')+';return {mergeContinuity691,cachedContinuity691,browserOnlyContinuity691}')();
const request=new Request('https://example.com/api/home-ranking-data');
const makeSnapshotGate780=new Function(fs.readFileSync('rankings/snapshot-gate-780.mjs','utf8').replace(/export function /g,'function ')+';return makeSnapshotGate780')();
const ctx=vm.createContext({makeSnapshotGate780,kickFrameNames720:x=>x,...continuity,Request,Response,URL,TextDecoder,TextEncoder,crypto:require('node:crypto').webcrypto,AbortSignal,Date:{now:()=>now,parse:Date.parse},HOME_RANKING_ORIGIN:'https://example.net',caches:{default:{match:async()=>saved?.clone(),put:async(key,value)=>{saved=value.clone();ttl=value.headers.get('cache-control');}}},fetch:async()=>{fetches++;return success?new Response(JSON.stringify({mode:'hybrid-v0.5.99',padding:'x'.repeat(padding)}),{headers:{'content-type':'application/json'}}):new Response(null,{status:503});},json:(value,status=200,cache='no-store')=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json','cache-control':cache}}),enhancedHomeFrames:()=>({status:'ok',checkedAt:now,frames:{nico:{home:true,status:'ok',stale:false,fetchedAt:new Date(observed).toISOString(),entries:[{id:'lv123456',gift}]},kick:{home:true,status:'ok',stale:false,fetchedAt:new Date(observed).toISOString(),entries:partial?[]:[{id:'verifiedkick',viewers:42}]}}}),directHomeWebhook:()=>true,cloudflareOwnsKickWebhook:()=>false});
const fn=vm.runInContext(worker.slice(start,end)+'\nenhancedHomeRanking',ctx);
(async()=>{
 const run=async()=>{const r=await fn(request,null,{});assert.equal(r.headers.get('cache-control'),'no-store');return r.json();};
 assert.equal((await run()).status,'ok');assert.equal(fetches,1);assert.equal(ttl,'public, max-age=900');
 now+=7999;assert.equal((await run()).status,'ok');assert.equal(fetches,1);
 now++;assert.equal((await run()).status,'ok');assert.equal(fetches,2);
 success=false;now+=8000;assert.equal((await run()).status,'unavailable');assert.equal(fetches,3);assert.equal(ttl,'public, max-age=900');
 now+=2999;assert.equal((await run()).status,'unavailable');assert.equal(fetches,3);
 success=true;now++;assert.equal((await run()).status,'ok');assert.equal(fetches,4);
 now-=1;assert.equal((await run()).status,'ok');assert.equal(fetches,5,'future cache must not be reused');
 const bad=await fn(new Request(request,{method:'POST'}),null,{});assert.equal(bad.status,405);assert.equal(fetches,5);
 const opt=(tag)=>new Request(request,{headers:{'x-ranking-conditional':'1',...(tag?{'if-none-match':tag}:{})}});
 const first=await fn(opt(),null,{}),tag=first.headers.get('etag');assert.equal(first.status,200);assert.match(tag,/^W\/"[a-f0-9]{64}"$/);assert.equal((await first.json()).frames.nico.entries[0].gift,5);
 now+=8000;const unchanged=await fn(opt(tag),null,{});assert.equal(unchanged.status,304);assert.equal(unchanged.headers.get('x-ranking-checked-at'),String(now));assert.equal(await unchanged.text(),'');
 gift=6;now+=8000;const changed=await fn(opt(tag),null,{});assert.equal(changed.status,200);assert.notEqual(changed.headers.get('etag'),tag);assert.equal((await changed.json()).frames.nico.entries[0].gift,6);
 success=false;now+=8000;const offline=await fn(opt(changed.headers.get('etag')),null,{});assert.equal(offline.status,200);const held=await offline.json();assert.equal(held.status,'stale');assert.equal(held.frames.nico.stale,true);assert.equal(held.frames.nico.entries[0].gift,6);assert.equal(held.frames.nico.fetchedAt,'1970-01-01T00:01:40.000Z');assert.equal(offline.headers.get('etag'),null);
 // Real home snapshots may slightly exceed the former 2 MiB transport cap.
 success=true;padding=2200000;now+=3000;
 const large=await run();assert.equal(large.status,'ok');
 assert.equal(large.frames.nico.entries[0].gift,6);assert.equal(Object.hasOwn(large,'padding'),false);
 padding=4*1024*1024;now+=8000;assert.equal((await run()).status,'unavailable','oversized payload is still rejected');
 padding=0;now+=3000;assert.equal((await run()).status,'ok','recovery after size rejection');
 // Repeated failures never advance the observation or permit expired frames.
 success=false;now+=8000;const stale=await (await fn(opt(),null,{})).json();assert.equal(stale.status,'stale');
 now+=900001;const expired=await (await fn(opt(),null,{})).json();assert.equal(expired.status,'unavailable');assert.deepEqual(expired.frames,{});assert.equal(ttl,'public, max-age=3');
 success=true;now+=3000;observed=now;assert.equal((await run()).status,'ok');
 // A restart with Nico already recovered and Kick still empty must retain
 // Kick from its original timestamp, never replace the public cache with 0.
 const before=observed;now+=8000;observed=now;partial=true;const out=await (await fn(opt(),null,{})).json();
 assert.equal(out.status,'partial');assert.equal(out.homeConnected,true);assert.equal(out.frames.nico.stale,false);assert.equal(out.frames.kick.stale,true);assert.equal(out.frames.kick.entries[0].viewers,42);assert.equal(out.frames.kick.entries[0].held,true);assert.equal(Date.parse(out.frames.kick.fetchedAt),before);assert.equal((await run()).status,'unavailable','non-browser reader receives no held observations');
 now+=8000;partial=false;observed=now;const recovered=await (await fn(opt(),null,{})).json();assert.equal(recovered.status,'ok');assert.equal(recovered.frames.kick.stale,false);
 console.log('Fresh shared edge cache, expiry, short failure cache, recovery, conditional transfer and bounded large snapshots passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
