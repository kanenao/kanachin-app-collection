'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async browser=>{
 const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),token='a'.repeat(32);
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:850}}),errors=[];let calls=0,receipts=3,details=0;page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});
   if(u.pathname==='/api/listener-gifts'){if(u.searchParams.has('year'))return r.fulfill({json:{status:'unavailable',platform:'nico',rows:[]}});calls++;return r.fulfill({json:{status:'ok',platform:'nico',days:30,sort:'points',page:1,observedReceipts:receipts,observedListeners:1,from:now-60000,sourceAt:now,checkedAt:now,rows:[{name:'公開名テスト',rank:1,count:receipts,points:receipts*100,detailToken:token}]}});}
   if(u.pathname==='/api/listener-gifts-detail'){details++;return r.fulfill({json:{status:'ok',page:1,total:receipts,detailed:receipts,missing:0,rows:[{gift:'花束',recipient:'公開配信者',count:receipts,points:receipts*100}]}});}
   if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  await page.goto('https://fixture.local/rankings/next?metric=listenerGift&platform=nico');await page.locator('button[data-listener-days377="30"]').click();await page.locator('#listenerStatus377').getByText('1名・3件',{exact:false}).waitFor();assert.equal(calls,1);
  await page.locator('.listener-detail377 summary').click();await page.locator('.listener-detail377').getByText('受取：公開配信者').waitFor();assert.equal(details,1);
  receipts=4;await page.clock.fastForward(18000);await page.locator('#listenerStatus377').getByText('1名・4件',{exact:false}).waitFor();assert.equal(calls,2);assert.match(await page.locator('.listener-value377').innerText(),/400 pt/);assert.equal(await page.locator('.listener-detail377[open]').count(),1);await page.locator('.listener-detail-status377').getByText('送信合計 4件',{exact:false}).waitFor();assert.equal(details,2);assert.match(await page.locator('#listenerTiming414').innerText(),/自動更新|取得中/);
  await page.locator('button[data-metric="ai"]').click();const old=calls;await page.clock.fastForward(65000);assert.equal(calls,old,'no polls for inactive metric');assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Listener live: automatic 15–30s, open details retained/refreshed, no inactive traffic PASS');
};
