'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async browser=>{
 const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.UTC(2026,11,25,14,25),stamp=new Date(now).toISOString(),start=new Date(now-600000).toISOString();
 const nico={status:'ok',home:true,stale:false,fetchedAt:stamp,entries:Array.from({length:12},(_,i)=>({id:'lv'+(123456+i),userId:String(100+i),name:'配信者 '+i,title:'番組 '+i,startedAt:start,visitors:300-i,comments:100-i,overallScore:100-i}))};
 const kick={...nico,entries:Array.from({length:6},(_,i)=>({id:'testkick'+i,name:'Kick配信者 '+i,title:'Kick番組 '+i,viewers:100-i,startedAt:start,overallScore:100-i}))};
 for(const width of [1480,1100,768,390,320]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date(now)});
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().resourceType()==='media')return r.abort();if(u.pathname==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico,kick},serverVersion:'hybrid-v0.5.220'}});if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  try{
   await page.goto('https://layout.test/rankings/next');await page.locator('#rows li').first().waitFor();
   const overview=page.locator('#aiOverview380'),main=page.locator('.wrap>main'),nav=page.locator('#rankingNav380');
   assert.equal(await overview.evaluate(n=>n.tagName),'SECTION');assert.equal(await overview.locator('#extraPanel').count(),0);assert.ok(await page.locator('#rankingRightRail384 #extraPanel').isVisible());
   assert.ok(await page.locator('#serverInfo308').isVisible());
   assert.ok(await page.locator('#christmasMusic331').isVisible());
   const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
   assert.ok(await overflow());const m=await main.boundingBox();assert.ok(m.width>= (width>=1200?width*.55:width>=901?width*.6:width*.9),'central ranking sufficiently wide');
   if(width<1200){await page.locator('#navExpand380').click();assert.equal(await page.locator('#navExpand380').getAttribute('aria-expanded'),'true');assert.ok(await nav.locator('[data-metric=listenerGift]').isVisible());assert.ok(await overflow());await page.locator('#navExpand380').click();assert.equal(await page.locator('#navExpand380').getAttribute('aria-expanded'),'false');}
   {assert.ok(await page.locator('#featuredLiveTop').isVisible());assert.equal(await page.locator('#aiTopNews').isVisible(),false);assert.equal(await page.locator('#aiTopPaper').isVisible(),false);assert.equal(await overview.locator('#extraPanel').count(),0);assert.ok(await page.locator('#rankingRightRail384 #extraPanel').isVisible());assert.ok(await overflow());}
   await page.locator('#serverInfo308 .server-storage380 summary').click();assert.ok(await page.locator('#serverArchive308').isVisible());await page.locator('#serverInfo308 .server-storage380 summary').click();
   await page.locator('#musicOptions380 summary').click();assert.ok(await page.locator('#christmasMusicAudio334').isVisible());await page.locator('#musicOptions380 summary').click();
   await page.locator('button[data-platform=kick]').click();await page.locator('#rows').getByText('Kick配信者 0',{exact:true}).waitFor();assert.ok(await page.locator('#kiSide').isVisible());assert.equal(await overview.locator('#extraPanel').count(),0);assert.ok(await overflow());
   await page.locator('button[data-platform=nico]').click();await page.locator('#rows').getByText('配信者 0',{exact:true}).waitFor();
   await page.locator('[data-metric=listenerGift]').click();await page.locator('#listenerGiftCenter377').waitFor();assert.ok(await overflow());
   await page.locator('[data-metric=ai]').click();await page.locator('#rows li').first().waitFor();assert.deepEqual(errors,[]);
   console.log('Balanced V23 layout, disclosure, menu, Nico/Kick/listener rank:',width,'PASS');
  }finally{await page.close()}
 }
};
