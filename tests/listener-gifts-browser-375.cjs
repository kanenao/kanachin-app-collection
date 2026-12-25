'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async browser=>{
 const html=fs.readFileSync('rankings/listener-gifts.html','utf8'),at=Date.now(),base='https://fixture.local';
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  let waiting=false;await page.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().resourceType()==='media')return r.abort();
   if(u.pathname==='/rankings/listener-gifts')return r.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/listener-gifts'){const platform=u.searchParams.get('platform'),days=Number(u.searchParams.get('days')),sort=u.searchParams.get('sort');return r.fulfill({json:waiting?{status:'unavailable',platform,rows:[]}:{status:'ok',platform,days,sort,startedAt:at-1000,sourceAt:at,checkedAt:at,from:at-1000,observedReceipts:2,observedListeners:1,complete:false,rows:[{rank:1,name:platform==='nico'?'公開名テスト':'Kick公開名',count:2,...(platform==='nico'?{points:500}:{kicks:800,subs:3})}]}});}return r.fulfill({status:404,body:''});});
  await page.goto(base+'/rankings/listener-gifts');await page.locator('#rows .name').waitFor();assert.match(await page.locator('#rows').innerText(),/公開名テスト.*500 pt/s);assert.equal(await page.locator('.gift-price376').innerText(),'参考 約500円相当');assert.match(await page.locator('#priceBasis376').innerText(),/1pt＝1円.*無料チケット/s);
  await page.locator('button[data-days="7"]').click();assert.equal(await page.locator('button[data-days="7"]').getAttribute('aria-pressed'),'true');
  await page.locator('button[data-p="kick"]').click();await page.locator('#rows').getByText('Kick公開名').waitFor();assert.match(await page.locator('.score').innerText(),/800 KICKs/);assert.equal(await page.locator('.gift-price376').innerText(),'参考 約5,000円相当');assert.match(await page.locator('#priceBasis376').innerText(),/iOS.*1,000 KICKs＝2,500円.*1件＝1,000円/s);
  await page.locator('#sort').selectOption('subs');await page.waitForFunction(()=>document.querySelector('.score')?.textContent.startsWith('3件'));
  waiting=true;await page.locator('#refresh').click();await page.locator('#rows').getByText('ランキング未取得').waitFor();assert.match(await page.locator('#scope').innerText(),/未取得を0として表示しません/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Listener ranking browser: PC 1480/390/320, periods, units and unavailable state PASS');
};
