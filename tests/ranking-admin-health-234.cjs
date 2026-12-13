'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const worker=fs.readFileSync('worker.js','utf8'),start=worker.indexOf('function homeRankingPayload('),end=worker.indexOf('function directHomeWebhook(',start);
assert.ok(start>=0&&end>start);
let now=Date.now(),calls=0,cached=null,online=true,padding=280000;
const iso=()=>new Date(now-5000).toISOString();
const health=()=>({server:'LIVE Ranking Server',mode:'hybrid-v0.5.99',status:'OK',niconicoSource:'ニコニコ生放送・公式直接取得',niconico:100,kick:50,niconicoStale:false,kickStale:false,updatedAt:iso(),niconicoFetchedAt:iso(),kickFetchedAt:iso(),nicoRealtimeCoverage:{total:100,visitors:60,comments:0,gift:30,advertising:101,allFresh:20},kickChatCoverage:{total:50,subscribed:40,received:30,observed10m:20,publicHistory10m:10},officialCampaigns142:[{rows:'x'.repeat(padding)}],secret:'DO_NOT_EXPOSE'});
const compact=()=>({...health(),niconico:[{id:'lv123456'}],kick:[{id:'streamer'}]});
class Clock extends Date{static now(){return now}}
const ctx=vm.createContext({Date:Clock,Request,Response,URL,TextDecoder,AbortSignal,HOME_RANKING_ORIGIN:'https://example.net',caches:{default:{match:async()=>cached?.clone(),put:async(k,r)=>{cached=r.clone()}}},fetch:async url=>{calls++;if(!online)return new Response(null,{status:503});const data=String(url).includes('/api/rankings/compact')?compact():health();return new Response(JSON.stringify(data),{headers:{'content-type':'application/json'}})},json:(v,s=200,c='no-store')=>new Response(JSON.stringify(v),{status:s,headers:{'cache-control':c}})});
const [status,page,summary]=vm.runInContext(worker.slice(start,end)+'\n[homeRankingStatus,rankingHealthPage234,rankingHealthSummary234]',ctx);
(async()=>{
 const req=new Request('https://example.com/api/home-ranking-status');
 const pub=await status(req);assert.deepEqual(Object.keys(pub).sort(),['checkedAt','httpStatus','probes','rankingReady','reason','status','transport']);assert.equal(pub.rankingReady,true);assert.equal(pub.reason,'ready');assert.equal(pub.transport,'ranking-compact');assert.equal(pub.httpStatus,200);assert.equal(pub.probes.compact.httpStatus,200);assert.equal(pub.probes.health,null);
 const admin=await status(req,true);assert.equal(calls,1);assert.equal(admin.transport,'ranking-compact');assert.equal(admin.diagnostics.nico.comments,0);assert.equal(admin.diagnostics.nico.advertising,null);assert.equal(admin.diagnostics.kick.received,30);assert.equal(admin.diagnostics.snapshotAge,5);
 assert.ok(!JSON.stringify(admin).includes('DO_NOT_EXPOSE'));assert.ok(!JSON.stringify(admin).includes('officialCampaigns142'));assert.match(page(admin),/0 \/ 100/);assert.match(page(admin),/未取得 \/ 100/);assert.match(page(admin),/30 \/ 50/);
 assert.ok(!page({...admin,diagnostics:{version:'<script>alert(1)</script>'}}).includes('<script>'));
 assert.equal(summary({...health(),mode:'invalid'}),null);assert.equal(summary({...health(),nicoRealtimeCoverage:undefined}).nico.total,null);
 now+=20000;padding=2*1024*1024;const oversized=await status(req,true);assert.equal(oversized.status,'offline');assert.equal(oversized.diagnostics,null);assert.equal(oversized.reason,'size');assert.equal(oversized.transport,'health-summary');assert.equal(calls,3);now+=20000;online=false;const fail=await status(req,true);assert.equal(fail.status,'offline');assert.equal(fail.diagnostics,null);assert.equal(fail.reason,'http');assert.equal(fail.transport,'health-summary');assert.equal(calls,5);assert.match(page(fail),/接続未確認/);
 assert.match(worker,/if\(!await kickAdminAuthorized\(request,env\)\)return isStatus[^\n]+\n if\(isHomeHealth\)return adminResponse/);
 assert.match(worker,/isStatus=isHomeHealth\|\|isErrorLog/);
 console.log('Admin authorization order, shared health cache, public response compatibility, coverage validation, zero versus missing, offline and HTML safety passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
