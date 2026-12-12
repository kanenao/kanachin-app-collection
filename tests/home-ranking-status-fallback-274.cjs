'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
// Keep the production D1 binding untouched and require a separate Worker Preview database.
const wrangler=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));
const productionDb=wrangler.d1_databases?.find(db=>db.binding==='KICK_GIFT_DB');
const previewDb=wrangler.previews?.d1_databases?.find(db=>db.binding==='KICK_GIFT_DB');
assert.equal(productionDb?.database_name,'kick-gifts','production D1 name must remain unchanged');
assert.equal(productionDb?.database_id,'a02750be-3819-4c78-9197-290b64d0f686','production D1 ID must remain unchanged');
assert.equal(previewDb?.database_name,'kick-gifts-preview','Worker Preview must use its own D1 database');
assert.equal(previewDb?.database_id,'efa4bc9d-0143-4132-87b2-3445d1b7b4d6','Worker Preview D1 ID must match the provisioned database');
assert.notEqual(previewDb.database_id,productionDb.database_id,'Preview must never share the production D1 database');
assert.equal(wrangler.preview_urls,true,'workers.dev Preview URLs must be enabled for the branch Preview');
const worker=fs.readFileSync('worker.js','utf8');
const start=worker.indexOf('async function homeRankingStatus(request,details=false){');
const end=worker.indexOf('\nfunction directHomeWebhook(',start);
assert.ok(start>=0&&end>start,'homeRankingStatus source anchors');
const source=worker.slice(start,end);
const fresh=()=>new Date().toISOString();
const compact=()=>({server:'LIVE Ranking Server',mode:'hybrid-v0.5.174',status:'OK',updatedAt:fresh(),niconicoFetchedAt:fresh(),kickFetchedAt:fresh(),niconicoSource:'ニコニコ生放送・公式直接取得',niconicoStale:false,kickStale:false,niconico:[{id:'lv12345'}],kick:[{id:'streamer'}]});
const health=()=>({server:'LIVE Ranking Server',mode:'hybrid-v0.5.174',status:'OK',updatedAt:fresh(),niconicoFetchedAt:fresh(),kickFetchedAt:fresh(),niconicoSource:'ニコニコ生放送・公式直接取得',niconicoStale:false,kickStale:false,niconico:12,kick:10,nicoRealtimeCoverage:{total:12},kickChatCoverage:{total:10}});
function fixture(fetcher){
 let saved=null,cacheControl=null;const calls=[];
 const caches={default:{match:async()=>saved?.clone()||null,put:async(key,value)=>{assert.match(key.url,/home-ranking-health-r274/);saved=value.clone();cacheControl=value.headers.get('cache-control');}}};
 const json=(value,status=200,cache='no-store')=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json','cache-control':cache}});
 const payload=d=>d?.server==='LIVE Ranking Server'&&/^hybrid-v\d+\.\d+\.\d+$/.test(d.mode||'')&&['OK','partial','pending'].includes(d.status)?'online':'offline';
 const ready=d=>['niconico','kick'].every(k=>d?.[k+'Stale']===false&&(Array.isArray(d[k])?d[k].length>0:Number.isSafeInteger(d[k])&&d[k]>0));
 const summary=d=>({snapshotAge:0,nicoAge:0,kickAge:0,nicoStale:d.niconicoStale,kickStale:d.kickStale});
 const frames=d=>payload(d)==='online'?{status:'ok'}:null;
 const run=new Function('fetch','caches','Request','URL','AbortSignal','TextDecoder','json','HOME_RANKING_ORIGIN','homeRankingPayload','homeRankingReady','rankingHealthSummary234','enhancedHomeFrames',source+'\nreturn homeRankingStatus;')(async(url,options)=>{calls.push(String(url));return fetcher(String(url),options);},caches,Request,URL,AbortSignal,TextDecoder,json,'https://home.example',payload,ready,summary,frames);
 return {run,calls,get cacheControl(){return cacheControl;}};
}
(async()=>{
 const req=new Request('https://worker.example/api/home-ranking-status');
 // The ranking page's own compact feed is the primary liveness source.
 const primary=fixture(async url=>new Response(JSON.stringify(compact()),{headers:{'content-type':'application/json'}}));
 const publicResult=await primary.run(req);
 assert.equal(publicResult.status,'online');assert.equal(publicResult.rankingReady,true);
 assert.equal(publicResult.transport,'ranking-compact');assert.equal(publicResult.reason,'ready');
 assert.equal(primary.calls.length,1);assert.ok(primary.calls[0].endsWith('/api/rankings/compact'));
 assert.equal(primary.cacheControl,'public, max-age=8');
 assert.deepEqual(Object.keys(publicResult).sort(),['checkedAt','httpStatus','probes','rankingReady','reason','status','transport']);
 const cachedDetails=await primary.run(req,true);
 assert.equal(cachedDetails.transport,'ranking-compact');assert.equal(primary.calls.length,1,'online cache should be reused');
 // Older builds and compact-feed failures fall back to the lightweight health response.
 const fallback=fixture(async url=>url.endsWith('/api/rankings/compact')?new Response(null,{status:404}):new Response(JSON.stringify(health()),{headers:{'content-type':'application/json'}}));
 const fallbackResult=await fallback.run(req,true);
 assert.equal(fallbackResult.status,'online');assert.equal(fallbackResult.rankingReady,true);
 assert.equal(fallbackResult.transport,'health-summary');assert.equal(fallbackResult.probes.compact.httpStatus,404);assert.equal(fallbackResult.probes.health.httpStatus,200);assert.equal(fallback.calls.length,2);
 // If both probes fail, report a real HTTP reason and use a short retry cache.
 const offline=fixture(async()=>new Response(null,{status:503}));
 const offlineResult=await offline.run(req,true);
 assert.equal(offlineResult.status,'offline');assert.equal(offlineResult.reason,'http');
 assert.equal(offlineResult.httpStatus,503);assert.equal(offlineResult.transport,'health-summary');assert.equal(offlineResult.probes.compact.httpStatus,503);assert.equal(offlineResult.probes.health.httpStatus,503);
 assert.equal(offline.cacheControl,'public, max-age=3');assert.equal(offline.calls.length,2);
 await offline.run(req);assert.equal(offline.calls.length,2,'offline cache should suppress repeated probes briefly');
 // Preserve both probe results and safe response headers for a 525 TLS failure.
 const tlsFailure=fixture(async()=>new Response('<html>525 SSL handshake failed</html>',{status:525,headers:{'content-type':'text/html','server':'cloudflare','cf-ray':'abc123-TYO'}}));
 const tls=await tlsFailure.run(req,true);
 assert.equal(tls.status,'offline');assert.equal(tls.reason,'http');assert.equal(tls.httpStatus,525);
 assert.equal(tls.transport,'health-summary');assert.equal(tls.probes.compact.httpStatus,525);assert.equal(tls.probes.health.httpStatus,525);
 assert.equal(tls.probes.health.server,'cloudflare');assert.equal(tls.probes.health.cfRay,'abc123-TYO');
 assert.ok(!JSON.stringify(tls).includes('525 SSL handshake failed'),'upstream response bodies must not be exposed');
 // Non-JSON responses must not be mistaken for a live home server.
 const badFormat=fixture(async url=>url.endsWith('/api/rankings/compact')?new Response('<html>login</html>',{headers:{'content-type':'text/html'}}):new Response(null,{status:503}));
 const bad=await badFormat.run(req,true);assert.equal(bad.status,'offline');assert.equal(bad.reason,'http');
 console.log('Home status fallback: compact primary, legacy health fallback, detailed errors, short offline cache passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
// Re-run the branch preview after confirming the isolated D1 binding in Cloudflare.
