'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/v23.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
const start=worker.indexOf('const officialActiveSeeds266'),end=worker.indexOf('// An individual campaign or its announcement',start);
const supplementAt=worker.indexOf('const supplement=async data=>'),supplementStart=worker.lastIndexOf('async function cfGiftEvents121(',supplementAt),supplementEnd=worker.indexOf('// Retain the full set',supplementAt);
const begin=Date.parse('2026-12-28T12:00:00+09:00'),finish=Date.parse('2027-01-12T00:00:00+09:00');
(async()=>{
 const stamp=begin+60000,store=new Map(),json=(data,status=200)=>new Response(JSON.stringify(data),{status}),rows=Array.from({length:67},(_,i)=>({item_type:'user',status:'enable',rank:i+1,total_score:100-i,item_id:String(100+i),name:'公式テスト'+i}));let reads=0;
 class TestDate extends Date{static now(){return stamp;}}
 const ctx=vm.createContext({Date:TestDate,Request,Response,URL,clean:(v,n)=>v.slice(0,n),json,HOME_ARCHIVE_PRIMARY308:true,GAME_SCORE_ARTICLE395:'fixture',publicEventCards257:async()=>json({status:'unavailable',cards:[]}),caches:{default:{match:async r=>store.get(r.url)?.clone(),put:async(r,v)=>store.set(r.url,v.clone())}},readHomeGift122:async()=>({status:'ok',events:[{key:'other',rows:[{name:'保存済みイベント'}]}]}),homeGiftPrimary122:x=>x,cfNicoPublicRead121:async u=>{assert.match(u,/^https:\/\/audition\.nicovideo\.jp\/capi\/v1\/auditions\/202612-giftevent-bottle\/rankings\?/);reads++;return JSON.stringify({meta:{status:200},data:{entry_items:rows,total_count:67}})}});
 vm.runInContext(worker.slice(start,end)+worker.slice(supplementStart,supplementEnd),ctx);
 assert.equal(ctx.bottleFallback580(begin-1),null);assert.equal(ctx.bottleFallback580(finish),null);
 const request=new Request('https://fixture.local/api/nico-gift-events'),active=await(await ctx.activeEventRanks266(request)).json(),event=active.events[0];assert.equal(event.key,'202612-giftevent-bottle');assert.equal(event.period,'active');assert.equal(event.totalCount,67);assert.equal(event.rows.length,67);assert.equal(event.start,begin);assert.equal(event.end,finish);
 const supplemented=await(await ctx.cfGiftEvents121(request,{})).json();assert.equal(supplemented.events[0].key,'other');assert.equal(supplemented.events[1].rows.length,25);assert.equal(supplemented.officialSupplement,true);assert.equal(reads,1);
 console.log('Exact worker bottle fallback, dates, 67 official ranks, 25 row supplement, retained existing event, cache PASS');
 const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=Date.now(),fetchedAt=new Date(now).toISOString(),startedAt=new Date(now-600000).toISOString(),row={home:true,userId:'36867326',id:'lv123456',overallScore:100,name:'配信者A',title:'番組',visitors:100,comments:50,advertising:5,gift:10,startedAt},frame={home:true,fetchedAt,stale:false,status:'ok',entries:[row]},kick={...frame,entries:[{id:'kicktest',kickOfficialId:123,name:'Kick配信者',title:'Kick',home:true,startedAt,viewers:10}]};
  const phases=['active','entry','upcoming','ended','unknown'],events=phases.map((period,i)=>({key:'202612-giftevent-fixture'+i,period,metric:'gift',title:'状態別イベント-'+period,url:'https://audition.nicovideo.jp/embedded/ranking?key=202612-giftevent-fixture'+i,rows:[{name:row.name,userId:row.userId,rank:1,points:100}],status:'ok',fetchedAt}));
  const data={'/api/home-ranking-data':{status:'ok',frames:{nico:frame,kick}},'/api/nico-gift-events':{status:'ok',events},'/api/nico-active-event-rankings':{status:'ok',checkedAt:now,events:[]},'/api/nico-gift-news':{status:'ok',checkedAt:now,revenueRankings:[],adRankings:[],events:[],rows:[],eventNews:{standings:[],changes:[]}}};
  await page.route('**/*',route=>{const path=new URL(route.request().url()).pathname;if(/^\/rankings\/next(?:\/(?:nico|niconico|kick))?$/.test(path))return route.fulfill({contentType:'text/html',body:html});if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="68"/>'});return route.fulfill({json:data[path]||{status:'unavailable',rows:[]}});});
  try{await page.goto('https://fixture.local/rankings/next');await page.locator('#extraRows [data-active-gift]').first().waitFor({timeout:15000});
    for(const phase of phases.slice(1)){const group=page.locator('#extraRows [data-event-phase390="'+phase+'"]');assert.equal(await group.count(),1);assert.equal(await group.locator(':scope > .history-scroll393').count(),1);assert.equal(await group.locator(':scope > .history-scroll393').evaluate(n=>getComputedStyle(n).overflowY),'auto');assert.equal(await group.locator('[data-active-support]').count(),0);}
    assert.equal(await page.locator('#currentEvents393 .history-scroll393').count(),0);assert.equal(await page.locator('#otherEvents393 .history-scroll393').count(),4);assert.equal(await page.locator('#currentEvents393 [data-active-gift]').count(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
    console.log('Independent active and 4 history sections '+width+' PASS');
  }finally{await page.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
