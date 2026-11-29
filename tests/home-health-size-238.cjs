'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync('worker.js','utf8'),src=s.slice(s.indexOf('function homeRankingPayload('),s.indexOf('\nfunction directHomeWebhook'));
const make=new Function('fetch','caches','Request','URL','AbortSignal','TextDecoder','json','HOME_RANKING_ORIGIN',src+'\nreturn homeRankingStatus;');
(async()=>{const t=new Date().toISOString(),fixture={status:'OK',server:'LIVE Ranking Server',mode:'hybrid-v0.5.99',updatedAt:t,niconicoFetchedAt:t,kickFetchedAt:t,niconicoStale:false,kickStale:false,niconicoSource:'ニコニコ生放送・公式直接取得',niconico:68,kick:50,officialCampaigns142:[{rows:'x'.repeat(302000)}]};
for(const [data,status,type,expected,reason] of [[fixture,200,'application/json','online','ready'],[{...fixture,officialCampaigns142:['x'.repeat(2100000)]},200,'application/json','offline','size'],[{status:'OK'},200,'application/json','offline','invalid-health'],[{},503,'application/json','offline','http'],[{...fixture,niconicoStale:true},200,'application/json','online','warming'],[{},200,'text/html','offline','format']]){
 const run=make(async()=>new Response(JSON.stringify(data),{status,headers:{'content-type':type}}),{default:{match:async()=>null,put:async()=>{}}},Request,URL,AbortSignal,TextDecoder,x=>x,'https://example.invalid');
 const v=await run({url:'https://example.invalid'});assert.equal(v.status,expected);assert.equal(v.reason,reason);
}
const run=make(async()=>{throw new DOMException('timeout','TimeoutError');},{default:{match:async()=>null,put:async()=>{}}},Request,URL,AbortSignal,TextDecoder,x=>x,'https://example.invalid');assert.equal((await run({url:'https://example.invalid'})).reason,'timeout');
for(const legacy of [false,true]){
 const calls=[],run=make(async url=>{calls.push(url);if(legacy&&url.endsWith('/health/compact'))return new Response(null,{status:404});return new Response(JSON.stringify(fixture),{headers:{'content-type':'application/json'}});},{default:{match:async()=>null,put:async()=>{}}},Request,URL,AbortSignal,TextDecoder,x=>x,'https://example.invalid');const v=await run({url:'https://example.invalid'});assert.equal(v.status,'online');assert.equal(v.transport,legacy?'legacy':'compact-v1');assert.equal(calls.length,legacy?2:1);
}
console.log('Large health response and failure diagnostics passed');})().catch(e=>{console.error(e);process.exitCode=1;});
