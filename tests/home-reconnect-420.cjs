'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const page=fs.readFileSync('rankings/v23.html','utf8');
const core=page.match(/<script id="ranking-next-core">([^]*?)<\/script>/)[1];
const {validFrame,staleFrame,selectSharedFrame}=new Function(core+';return {validFrame,staleFrame,selectSharedFrame}')();
const start=page.indexOf('async function update(){'),end=page.indexOf('// UI releases and live-data refreshes are independent.',start);assert.ok(start>=0&&end>start);
const now=1800000000000;
let tick=now,mode='stale',fallbackCalls=0,homeCalls=0,resolveFallback;
const frame=(t,n,stale=false,home=true)=>({status:'ok',home,stale,fetchedAt:new Date(t).toISOString(),entries:[{id:'lv123456789',name:'テスト',visitors:n}]});
const ctx=vm.createContext({Date:{now:()=>tick},AbortSignal,platform:'nico',small:false,document:{body:{dataset:{siteWatchPopout347:'true'}}},homeMissing316:new Set(),homeChecked316:false,homeReachable316:false,requests:new Map(),attempts:new Map(),snapshots:new Map(),fallbackBusy420:new Set(),fallbackDue420:new Map(),frames:{},validFrame,staleFrame,selectSharedFrame,liveProfile:x=>x,by:()=>({}),paintServerInfo308(){},requestPaint(){},fetch:async(url,options)=>{
 if(url.includes('home-ranking-data')){homeCalls++;assert.equal(options.signal.aborted,false);return {ok:true,status:200,headers:{get:()=>null},json:async()=>mode==='stale'?{status:'stale',frames:{nico:frame(now-30000,10,true)}}:mode==='healthy'?{status:'ok',frames:{nico:frame(tick,20)}}:{status:'unavailable',frames:{}}};}
 assert.ok(url.includes('ranking-fallback'));fallbackCalls++;return new Promise(resolve=>{resolveFallback=()=>resolve({ok:true,json:async()=>({nico:frame(tick,99,false,false)})});});
}});
const update=vm.runInContext(page.slice(start,end)+'\nupdate',ctx);
(async()=>{
 await update();assert.equal(homeCalls,1);assert.equal(fallbackCalls,1);assert.equal(ctx.frames.nico.entries[0].visitors,10);assert.equal(ctx.frames.nico.stale,true);assert.equal(ctx.requests.size,0,'home lock free although fallback pending');
 tick+=10000;mode='healthy';await update();assert.equal(homeCalls,2);assert.equal(ctx.frames.nico.entries[0].visitors,20);assert.equal(ctx.homeMissing316.has('nico'),false);
 resolveFallback();await new Promise(setImmediate);assert.equal(ctx.frames.nico.home,true);assert.equal(ctx.frames.nico.entries[0].visitors,20,'late fallback cannot overwrite restored home');
 tick+=10000;mode='unavailable';await update();assert.equal(ctx.frames.nico.stale,true);assert.equal(ctx.frames.nico.entries[0].visitors,20);assert.equal(fallbackCalls,1,'fallback throttled');
 tick+=20000;await update();assert.equal(fallbackCalls,2);resolveFallback();await new Promise(setImmediate);assert.equal(ctx.frames.nico.home,false);assert.equal(ctx.frames.nico.entries[0].visitors,99);
 console.log('Reconnect: cold held snapshot, home refresh unlocked, late fallback guard, throttle and official fallback passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
