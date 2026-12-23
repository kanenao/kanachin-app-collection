'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const w=fs.readFileSync('worker.js','utf8');
const segment=w.slice(w.indexOf('const LIVE_INTERVAL='),w.indexOf('const RANKING_ORIGIN='));
const routeSegment=w.slice(w.indexOf('async function kickAdminRoute('),w.indexOf('async function kickConnectionStatus('));
const literal=w.match(/const KICK_ADMIN_PAGE=("(?:\\.|[^"\\])*");/)[1],html=JSON.parse(literal);
const now=Date.now(),day=new Date(now).toISOString().slice(0,10),stamp=new Date(now-2000).toISOString();
const actual={status:'ok',serverVersion:'hybrid-v0.5.196',snapshotAt:stamp,frames:{nico:{home:true,status:'ok',stale:false,fetchedAt:stamp,entries:[{},{}]},kick:{home:true,status:'ok',stale:false,fetchedAt:stamp,entries:[]}},serverInfo:{version:'hybrid-v0.5.196',updatedAt:stamp,monitor:{load:{at:now-1000,cpu:0,memory:38}}}};
let homeInput=actual,cloudInput=null,homeCalls=0,cloudCalls=0;
const j=(d,status=200,cache='no-store')=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json','cache-control':cache}});
const env={KICK_ADMIN_PASSWORD:'fixture-password-000'},req=new Request('https://fixture.local/admin/budget');
let authorized=false,adminReads=0;
const ctx={exports:{RankingLiveHub:{idFromName:name=>{assert.equal(name,'shared-rankings-v1');return name;},get:name=>({fetch:async url=>{assert.equal(url,'https://internal/admin-budget');cloudCalls++;if(!cloudInput)throw Error('DO unavailable');return j(cloudInput);}})}}};
const funcs=vm.runInNewContext(segment+';({rankingBudgetView,homeBudgetSnapshot314,safeLegacyBudget314,adminRankingBudgetResponse314})',{Date,Number,Math,JSON,Object,Array,Request,URL,Response,setTimeout,clearTimeout,HOME_ARCHIVE_PRIMARY308:true,json:j,enhancedHomeRanking:async(r,sideEffects,e)=>{assert.equal(new URL(r.url).pathname,'/api/home-ranking-data');assert.equal(sideEffects,null,'admin read must avoid extra archive/diagnostic writes');assert.equal(e,env);homeCalls++;return j(homeInput);}});
(async()=>{
 const snap=funcs.homeBudgetSnapshot314(actual,now);assert.equal(snap.status,'ok');assert.equal(snap.nico.count,2);assert.equal(snap.kick.count,0);assert.equal(snap.load.cpu,0);assert.equal(snap.load.memory,38);assert.equal(snap.loadStatus,'ok');
 const stale=funcs.homeBudgetSnapshot314({...actual,serverInfo:{monitor:{load:{at:now-100000,cpu:1,memory:2}}}},now);assert.equal(stale.load,null);assert.equal(stale.loadStatus,'stale');
 assert.equal(funcs.homeBudgetSnapshot314({status:'ok',frames:{nico:{...actual.frames.nico,home:false}}},now).status,'unavailable');
 const empty=funcs.rankingBudgetView(null,now,true,false,true);assert.equal(empty.status,'unavailable');assert.equal(empty.reason,'not-recorded');assert.equal(empty.cycles,undefined);assert.equal(empty.cycleLimit,1440);
 assert.equal(funcs.rankingBudgetView({day,cycles:null,workMs:0},now,false,false,true).reason,'invalid-record');
 const good=funcs.rankingBudgetView({day,cycles:5,workMs:120000},now,false,true,true);assert.equal(good.cycles,5);assert.equal(good.workMs,120000);assert.equal(good.remainingCycles,1435);assert.equal(good.running,true);assert.equal(good.reserveMs,120000);
 const zero=funcs.rankingBudgetView({day,cycles:0,workMs:0},now,true,false,true);assert.equal(zero.cycles,0);assert.equal(zero.status,'ok');
 // Independent failure modes: no DO => home remains visible; home unavailable => legacy remains visible.
 let r=await funcs.adminRankingBudgetResponse314(req,env,ctx),d=await r.json();assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(d.status,'ok');assert.equal(d.home.status,'ok');assert.equal(d.cloudflare.status,'unavailable');assert.equal(d.cloudflare.cycles,undefined);
 cloudInput=good;homeInput={status:'unavailable'};d=await (await funcs.adminRankingBudgetResponse314(req,env,ctx)).json();assert.equal(d.home.status,'unavailable');assert.equal(d.cloudflare.cycles,5);assert.equal(d.cycles,5,'valid legacy fields backward compatible');
 homeInput=actual;cloudInput=empty;d=await (await funcs.adminRankingBudgetResponse314(req,env,ctx)).json();assert.equal(d.cloudflare.reason,'not-recorded');assert.equal(d.home.load.cpu,0);assert.equal(homeCalls,3);assert.equal(cloudCalls,3);
 const route=vm.runInNewContext(routeSegment+';kickAdminRoute',{URL,Request,Response,Date,adminSecretReady:()=>true,kickAdminAuthorized:async()=>authorized,adminResponse:(body,status)=>new Response(body,{status}),adminRankingBudgetResponse314:async()=>{adminReads++;return j({status:'ok'});}});
 assert.equal((await route(req,env,'/admin/budget',ctx)).status,401);assert.equal(adminReads,0);
 assert.equal((await route(new Request(req.url,{method:'POST'}),env,'/admin/budget',ctx)).status,405);assert.equal(adminReads,0);
 authorized=true;assert.equal((await route(req,env,'/admin/budget',ctx)).status,200);assert.equal(adminReads,1);
 assert.match(html,/自宅サーバーのランキング取得状況（実測）/);assert.match(html,/旧Cloudflare待機取得専用/);assert.match(html,/未取得は0回・0秒を意味しません/);
 assert.doesNotMatch(fs.readFileSync('rankings/v23.html','utf8'),/box\.dataset\.signature/);
 const realPath=process.env.ADMIN_BUDGET_ACTUAL;
 if(realPath){const publicSnapshot=JSON.parse(fs.readFileSync(realPath,'utf8')),observed=funcs.homeBudgetSnapshot314(publicSnapshot,Math.max(publicSnapshot.checkedAt,publicSnapshot.serverInfo?.monitor?.load?.at||0));assert.equal(observed.status,'ok');assert.equal(observed.nico.count,publicSnapshot.frames.nico.entries.length);assert.equal(observed.kick.count,publicSnapshot.frames.kick.entries.length);console.log('Actual snapshot replay:',observed.nico.count,observed.kick.count,observed.load);}
 console.log('Admin budget: authenticated GET only, actual source isolation, missing vs zero, stale load, valid reserved quota and both failure modes passed');
})().catch(e=>{console.error(e);process.exitCode=1});
