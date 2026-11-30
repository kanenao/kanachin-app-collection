'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['index.html','rankings/index.html','/tmp/safe-gift-home184.html']){
 const html=fs.readFileSync(file,'utf8'),script=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(m=>m[1]).find(x=>x.includes('function gnEventNews188'));assert.ok(script,file);
 const css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).join('\n');
 const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
 await page.route('**/*',r=>r.fulfill({status:200,contentType:'application/json',body:'{"status":"unavailable"}'}));
 await page.setContent('<style>'+css+'</style><section id="nico-gift-details-168"></section>');await page.addScriptTag({content:script});
 await page.evaluate(()=>{const at=Date.now(),e=(key,userId,rank,points)=>({key,userId:String(userId),id:key+userId,title:key,rank,points,name:'配信者'+userId,scope:'event',period:'active',at});const rows=[e('event-a',1,1,1000),e('event-a',2,2,500),e('event-b',3,1,100),{...e('end',4,1,999),period:'ended'}];giftNewsState180={status:'ok',observed:1,events:[],rankings:[],types:{},coverage:{},eventNews:{changes:[],standings:rows,kohaku:[{team:'紅組',status:'final',finalConfirmed:true,checkedAt:at,rows:[{userId:'5',rank:1,points:200,name:'確定'}]}]}};gnBoard180();});
 const list=page.locator('.gn-event-news188');assert.equal(await list.locator('[data-race244]').count(),3);assert.deepEqual(await list.locator('.gn-race-fill244').evaluateAll(ns=>ns.map(n=>n.style.width)),['100%','50%','100%']);assert.equal(await page.locator('.gn-kohaku-list227 [data-race244=final]').count(),1);
 await page.evaluate(()=>{const list=document.querySelector('.gn-event-news188');window.oldRace244=list;const d=giftNewsState180;giftNewsState180={...d,eventNews:{...d.eventNews,standings:d.eventNews.standings.map(e=>e.userId==='2'?{...e,rank:1,points:1500,previousRank:2}:e.userId==='1'?{...e,rank:2,previousRank:1}:e)}};gnBoard180();});
 assert.ok(await list.evaluate(n=>n===window.oldRace244));assert.deepEqual(await list.locator('[data-race244]').evaluateAll(ns=>ns.map(n=>n.dataset.gnKey185.split(':').at(-1))),['2','1','3']);assert.match(await list.textContent(),/UP 1/);
 for(const width of [1280,390]){await page.setViewportSize({width,height:800});assert.ok(await list.evaluate(n=>n.scrollWidth<=n.clientWidth+2),file+' '+width);}
 await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>{const d=giftNewsState180;giftNewsState180={...d,status:'stale'};gnBoard180();});assert.equal(await list.locator('[data-race244=stale]').count(),3);await page.close();}
 console.log('Official event race 244: per-event scaling, real rank changes, final and stale, retained scroll container and responsive width passed');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
