'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{chromium}=require('playwright');
const html=fs.readFileSync('index.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
(async()=>{
 const {publicHomeHealth680}=await import('../rankings/home-status-public-680.mjs');const {makeSnapshotGate780}=await import('../rankings/snapshot-gate-780.mjs');
 let now=Date.now(),latency=6000,calls=0,cached=null,mode='good';
 class Clock extends Date{static now(){return now}}
 const good=()=>({server:'LIVE Ranking Server',mode:'hybrid-v1.4.2',status:'OK',niconicoSource:'ニコニコ生放送・公式直接取得',niconico:82,kick:50,niconicoStale:false,kickStale:false,updatedAt:new Date(now-5000).toISOString(),niconicoFetchedAt:new Date(now-10000).toISOString(),kickFetchedAt:new Date(now-10000).toISOString()});
 const ctx=vm.createContext({makeSnapshotGate780,Date:Clock,Request,Response,URL,TextDecoder,AbortSignal:{timeout:ms=>({ms})},HOME_RANKING_ORIGIN:'https://fixture-home.test',publicHomeHealth680,caches:{default:{match:async()=>cached?.clone(),put:async(_k,r)=>{assert.equal(r.headers.get('cache-control'),'public, max-age=20');cached=r.clone()}}},fetch:async(_url,options)=>{calls++;assert.equal(options.signal.ms,8000);if(latency>=options.signal.ms)throw Error('timeout');if(mode==='offline')return new Response(null,{status:503});const d=mode==='old'?{...good(),mode:'live-bridge',niconicoSource:'old'}:mode==='stale'?{...good(),niconicoStale:true}:good();return new Response(JSON.stringify(d),{headers:{'content-type':'application/json'}})},json:(x,s=200,c='no-store')=>new Response(JSON.stringify(x),{status:s,headers:{'cache-control':c}})});
 const start=worker.indexOf('function homeRankingPayload('),end=worker.indexOf('function directHomeWebhook(',start);assert.ok(start>=0&&end>start);
 const status=vm.runInContext(worker.slice(start,end)+'\n;homeRankingStatus',ctx),req=new Request('https://fixture.test/api/home-ranking-status');
 let d=await status(req);assert.equal(d.status,'online');assert.equal(d.rankingReady,true);assert.equal(calls,1);
 now+=19999;assert.equal((await status(req)).status,'online');assert.equal(calls,1,'20s shared cache remains');
 now+=1;mode='stale';d=await status(req);assert.equal(d.status,'online');assert.equal(d.rankingReady,false);assert.equal(calls,2);
 now+=20000;mode='old';d=await status(req);assert.equal(d.status,'online');assert.equal(d.rankingReady,false);
 now+=20000;mode='offline';d=await status(req);assert.equal(d.status,'offline');assert.equal(d.rankingReady,false);
 now+=20000;mode='good';latency=8100;d=await status(req);assert.equal(d.status,'offline');assert.equal(d.rankingReady,false);assert.equal(d.publicHealth680,null);assert.equal(calls,5,'no extra retry');
 console.log('Edge: 6s response, shared cache20s, stale and old home, genuine offline, timeout8s and no retry PASS');
 const width=Number(process.env.TEST_WIDTH||1480),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']}: {})});
 try{const p=await browser.newPage({viewport:{width,height:900}});let requests=0,held=null;await p.clock.install({time:new Date(now)});await p.addInitScript(()=>{const original=AbortSignal.timeout.bind(AbortSignal);window.__healthTimeouts=[];AbortSignal.timeout=(ms)=>{if(ms===8000||ms===12000){window.__healthTimeouts.push(ms);const c=new AbortController();setTimeout(()=>c.abort(new DOMException('Timeout','TimeoutError')),ms);return c.signal}return original(ms)}});
 await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.hostname!=='fixture.test')return r.abort();if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-status'){requests++;await new Promise(resolve=>{held={r,resolve}});return;}return r.fulfill({json:{status:'unavailable'}})});
 await p.goto('https://fixture.test/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__healthTimeouts.length>0);assert.ok(held);await p.clock.fastForward(9000);
 const at=await p.evaluate(()=>Date.now()),h={...good(),updatedAt:new Date(at-2000).toISOString(),niconicoFetchedAt:new Date(at-3000).toISOString(),kickFetchedAt:new Date(at-4000).toISOString()};
 const first=held;held=null;await first.r.fulfill({json:{status:'online',checkedAt:at,rankingReady:true,publicHealth680:publicHomeHealth680(h,at)}});first.resolve();
 await p.waitForFunction(()=>document.querySelector('#portalHealth680 [data-platform=home]').dataset.state==='healthy');assert.equal(requests,1);assert.equal(await p.locator('#home-ranking-maintenance').isVisible(),false);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.clock.fastForward(31000);await p.waitForFunction(()=>window.__healthTimeouts.filter(x=>x===12000).length===2);assert.ok(held);await p.clock.fastForward(12500);
 await p.waitForFunction(()=>document.querySelector('#home-ranking-maintenance').textContent.includes('現在の取得状況は未確認'));assert.equal(requests,2);assert.equal(await p.locator('#portalHealth680 [data-platform=home]').getAttribute('data-state'),'unknown');
 const late=held;held=null;try{await late.r.abort()}catch{}late.resolve();assert.equal(requests,2);
 console.log(width+' Browser: delayed 9s response remains online; genuine 12s timeout unknown, no duplicate poll, no overflow PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
