'use strict';
const fs=require('fs'),assert=require('assert/strict');
module.exports=async browser=>{
const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),stamp=new Date(now).toISOString(),nico={status:'ok',home:true,stale:false,fetchedAt:stamp,entries:Array.from({length:12},(_,i)=>({id:'lv'+(123456+i),userId:String(100+i),name:'配信者 '+i,title:'番組 '+i,startedAt:new Date(now-60000*(i+1)).toISOString(),overallScore:50,visitors:50,comments:30,gift:100}))},kick={...nico,entries:Array.from({length:12},(_,i)=>({id:'kickfixture'+i,name:'Kick配信者 '+i,channelId:String(321+i),title:'番組 '+i,startedAt:new Date(now-60000).toISOString(),viewers:50,overallScore:10,kickRevenueEstimate:{totalJpy:100}}))};
for(const width of [1480,1100,390,320]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date(now)});await page.route('**/*',r=>{const p=new URL(r.request().url()).pathname;if(r.request().resourceType()==='media')return r.abort();if(p==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(p==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico,kick}}});if(p==='/api/nico-gift-news')return r.fulfill({json:{status:'ok',checkedAt:now,rows:[],events:[],revenueRankings:[]}});if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return r.fulfill({json:{status:'unavailable',rows:[]}})});
 try{await page.goto('https://sidebartools.local/rankings/next');await page.locator('#rows li').first().waitFor();const nav=page.locator('#rankingNav380'),search=page.locator('#navSearch387'),select=page.locator('#rightJumpSelect387'),rail=page.locator('#rankingRightRail384');
 if(width<1200)await page.locator('#navExpand380').click();await search.fill('ギフト');assert.ok(await nav.locator('button[data-metric=listenerGift]').isVisible());assert.equal(await nav.locator('button[data-metric=ai]').isVisible(),false);assert.match(await page.locator('#navSearchStatus387').innerText(),/件/);
 await search.fill('存在しない項目');assert.match(await page.locator('#navSearchStatus387').innerText(),/^0件/);
 await page.locator('#navSearchClear387').click();assert.equal(await search.inputValue(),'');assert.ok(await nav.locator('button[data-metric=ai]').isVisible());
 if(width<1200)await page.locator('#navExpand380').click();
 const options=await select.locator('option').allTextContents();assert.ok(options.some(x=>x.includes('ギフト')));assert.ok(options.some(x=>x.includes('公式イベント')));
 if(width>=901){const before=await page.evaluate(()=>scrollY);await select.selectOption('giftMovementPanel');assert.ok(await rail.evaluate(n=>n.scrollTop>0));assert.equal(await page.evaluate(()=>scrollY),before);await page.locator('#rightRailTop384').click();assert.equal(await rail.evaluate(n=>n.scrollTop),0);}
 await page.locator('button[data-platform=kick]').click();await page.locator('#kickStartLeft .ns-row').first().waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('#rightJumpSelect387 option')].some(o=>o.value==='kiSide'));assert.ok((await select.locator('option').allTextContents()).some(x=>x.includes('レイド')));
 assert.equal(await select.locator('option[value=nicoAward369]').count(),0);if(width>=901){await select.selectOption('kickProgramGiftMovement');assert.ok(await rail.evaluate(n=>n.scrollTop>0));}
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log('Sidebar search, dynamic service-specific jump, independent scroll, menu and overflow:',width,'PASS');
 }finally{await page.close()}
}
};
