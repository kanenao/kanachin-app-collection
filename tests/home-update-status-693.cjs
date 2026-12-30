'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{chromium}=require('playwright');
const worker=fs.readFileSync('worker.js','utf8'),html=fs.readFileSync('index.html','utf8');
const start=worker.indexOf('function homeRankingPayload('),end=worker.indexOf('function directHomeWebhook(',start);assert.ok(start>=0&&end>start);
let now=Date.now(),mode='ready',healthy=true,healthCalls=0,updateCalls=0;
const iso=t=>new Date(t).toISOString(),health=()=>({server:'LIVE Ranking Server',mode:'hybrid-v1.4.3',status:healthy?'OK':'partial',niconicoSource:'ニコニコ生放送・公式直接取得',niconico:55,kick:50,niconicoStale:!healthy,kickStale:false,updatedAt:iso(now-1000),niconicoFetchedAt:iso(now-2000),kickFetchedAt:iso(now-3000),secret:'PRIVATE'});
const raw=()=>({schema:1,state:'ready',checkedAt:now-1000,core:{state:'running',activeVersion:'1.4.3',pid:123,path:'PRIVATE'},board:{state:'ready',externalOpen:true,rejectedSequence:99,signature:'PRIVATE'}});
const json=(v,s=200,c='no-store')=>new Response(JSON.stringify(v),{status:s,headers:{'content-type':'application/json','cache-control':c}});
class Clock extends Date{static now(){return now}}
(async()=>{
 const {publicHomeHealth680}=await import('../rankings/home-status-public-680.mjs');
 const {compactUpdateStatus693,fetchUpdateStatus693}=await import('../rankings/home-update-status-693.mjs');
 // Test actual extracted route implementation and request/cache behavior, no real network.
 const cache=new Map();const ctx=vm.createContext({Date:Clock,Request,Response,URL,TextDecoder,AbortSignal,HOME_RANKING_ORIGIN:'https://kane-nao.tail7d733c.ts.net',publicHomeHealth680:(v)=>publicHomeHealth680(v,now),compactUpdateStatus693:(r,t,p)=>compactUpdateStatus693(r,t,p),fetchUpdateStatus693:f=>fetchUpdateStatus693(f,now),caches:{default:{match:async k=>cache.get(k.url)?.clone(),put:async(k,r)=>{cache.set(k.url,r.clone())}}},json,fetch:async(u,opt)=>{
 if(u.endsWith('/health?summary=1')){healthCalls++;return mode==='home-fail'?json({},503):json(health());}
 assert.equal(u,'https://kane-nao.tail7d733c.ts.net/api/update-service-status');assert.equal(opt.redirect,'error');assert.equal(opt.method,'GET');assert.ok(opt.signal instanceof AbortSignal);updateCalls++;
 if(mode==='unsupported')return json({},404);
 if(mode==='fail')throw Error('PRIVATE');
 if(mode==='timeout')return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('timeout fixture watchdog')),3500);opt.signal.addEventListener('abort',()=>{clearTimeout(timer);reject(opt.signal.reason)},{once:true})});
 if(mode==='oversize')return new Response('x'.repeat(4097),{headers:{'content-type':'application/json'}});
 if(mode==='malformed')return new Response('{invalid',{headers:{'content-type':'application/json'}});
 if(mode==='stale')return json({...raw(),checkedAt:now-120001});
 if(mode==='expire')return json({...raw(),checkedAt:now-110000});
 if(mode==='board-updating')return json({...raw(),board:{state:'updating',externalOpen:false}});
 if(mode==='board-closed')return json({...raw(),board:{state:'running',externalOpen:false}});
 return json(raw());}});
 const get=vm.runInContext(worker.slice(start,end)+'\nhomeRankingStatus',ctx),req=new Request('https://fixture.test/api/home-ranking-status'),gate={RANKING_INDEPENDENT_UPDATE_STATUS:'1'};
 assert.match(worker,/homeRankingStatus\(request,false,env\)/);
 let r=await get(req,false,{});assert.equal(r.rankingReady,true);assert.equal(Object.hasOwn(r,'updateServices693'),false);assert.equal(updateCalls,0);
 r=await get(req,false,gate);assert.equal(r.rankingReady,true);assert.equal(r.updateServices693.board.state,'ready');assert.equal(r.updateServices693.core.version,'1.4.3');assert.equal(updateCalls,1);assert.equal(healthCalls,2);assert.ok(!JSON.stringify(r).includes('PRIVATE'));assert.deepEqual(Object.keys(r.updateServices693.board),['state']);await get(req,false,gate);assert.equal(updateCalls,1);await get(req,false,{});assert.equal(updateCalls,1);
 for(const [m,expected] of [['board-updating','ready'],['board-closed','ready'],['unsupported','unsupported'],['fail','unknown'],['timeout','unknown'],['oversize','unknown'],['malformed','unknown'],['stale','stale'],['home-fail','unknown'],['expire','ready']]){
  mode=m;now+=20000;healthy=m!=='board-updating';
  r=await get(req,false,gate);assert.equal(r.updateServices693.state,expected);if(m==='board-updating'){assert.equal(r.publicHealth680.nico.state,'stale');assert.equal(r.publicHealth680.kick.state,'healthy');assert.equal(r.rankingReady,false);assert.equal(r.updateServices693.board.state,'updating')}if(m==='board-closed')assert.equal(r.updateServices693.board.state,'starting');if(expected!=='ready')assert.equal(r.updateServices693.core.version,null);
  if(m!=='home-fail'&&m!=='board-updating')assert.equal(r.rankingReady,true);
 }
 now+=15000;r=await get(req,false,gate);assert.equal(r.updateServices693.state,'stale');assert.equal(r.updateServices693.core.version,null);
 // Browser renders actual portal code and same one 30s request in three widths.
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
 try{for(const width of [1480,390,320]){
  const p=await b.newPage({viewport:{width,height:900}});let calls=0,stage='legacy';await p.clock.install({time:new Date(now)});
  await p.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='fixture.test')return route.abort();if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:html});
   if(u.pathname==='/api/home-ranking-status'){calls++;const t=await p.evaluate(()=>Date.now());const d={...health(),status:'OK',niconicoStale:stage==='updating',updatedAt:iso(t-2000),niconicoFetchedAt:iso(t-3000),kickFetchedAt:iso(t-4000)};if(stage==='error')return route.fulfill({status:503,json:{status:'error'}});
   const source={...raw(),checkedAt:stage==='stale'?t-121000:t-1000,board:{state:stage==='updating'?'updating':'ready',externalOpen:stage!=='updating'}};
   const update=stage==='unsupported'?{state:'unsupported'}:stage==='stale'?{state:'stale'}:compactUpdateStatus693(source,t);
   return route.fulfill({json:{status:'online',rankingReady:stage!=='updating',checkedAt:t,publicHealth680:publicHomeHealth680(d,t),...(stage==='legacy'?{}:{updateServices693:update})}});}
   return route.fulfill({json:{status:'unavailable'}})});
  await p.goto('https://fixture.test/');await p.waitForFunction(()=>document.querySelector('#portalHealth680 [data-platform=home]').dataset.state==='healthy');const panel=p.locator('#portalUpdateServices693');assert.equal(await panel.isVisible(),false);
  for(const [state,core,board] of [['ready','稼働中 v1.4.3','稼働中'],['updating','稼働中 v1.4.3','更新中'],['unsupported','未対応','未対応'],['stale','更新遅延','更新遅延'],['error','未確認','未確認'],['ready','稼働中 v1.4.3','稼働中']]){
   stage=state;const prior=calls;await p.clock.fastForward(31000);await p.waitForFunction(([c,b])=>document.querySelector('#portalUpdateCore693').textContent==='ランキング本体：'+c&&document.querySelector('#portalUpdateBoard693').textContent==='掲示板：'+b,[core,board]);assert.equal(calls,prior+1);assert.equal(await panel.isVisible(),true);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(state==='updating'){assert.equal(await p.locator('#portalHealth680 [data-platform=nico]').getAttribute('data-state'),'stale');assert.equal(await p.locator('#portalHealth680 [data-platform=kick]').getAttribute('data-state'),'healthy')}
   if(['unsupported','stale','error'].includes(state))assert.match(await p.locator('#portalUpdateTime693').innerText(),/未取得/);
  }
  stage='legacy';await p.clock.fastForward(31000);await p.waitForFunction(()=>document.querySelector('#portalUpdateServices693').hidden);console.log(width+' portal independent status and unchanged shared polling PASS');await p.close();
 }}finally{await b.close()}
 console.log('Actual existing status route: gate off, separate cache, whitelist, 404/stale/oversize/timeout/error, Nico/Kick preservation PASS')
})().catch(e=>{console.error(e);process.exitCode=1});
