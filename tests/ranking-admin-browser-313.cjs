'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function(browser){
 const html=fs.readFileSync('rankings/ranking-admin.html','utf8'),rank=fs.readFileSync('rankings/v23.html','utf8');
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}});let authorized=true,errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const now=Date.now(),date=new Date(now).toISOString();
  await page.route('**/*',async r=>{const p=new URL(r.request().url()).pathname;
   if(p==='/rankings/next')return r.fulfill({contentType:'text/html',body:rank});
   if(p==='/rankings/admin')return r.fulfill({contentType:'text/html',body:html});
   if(p==='/api/ranking-admin')return r.fulfill({status:authorized?200:401,contentType:'application/json',body:JSON.stringify(authorized?{status:'ok',metricsStatus:'ok',metrics:{active:4,visitors:10,history:[]},serverNow:now,source:[{platform:'nico',status:'ok',entries:100,stale:false,home:true}],operations:{version:'0.5.196',archiveReady:true,archiveMigrationComplete:false,load:{at:now,cpu:17,memory:38},history:[{platform:'nico',at:now,fetchedAt:now,count:100,status:'ok',version:'0.5.196'},{platform:'kick',at:now,fetchedAt:now,count:50,status:'stale',version:'0.5.196'}]}}:{status:'unauthorized'})});
   return r.fulfill({contentType:'application/json',body:'{"status":"unavailable","rows":[]}'});
  });
  await page.goto('https://rank.test/rankings/next');const link=page.locator('#rankingAdmin313');assert.equal(await link.getAttribute('href'),'/rankings/admin');await link.click();await page.waitForURL('**/rankings/admin');await page.locator('#dashboard').waitFor({state:'visible'});
  assert.match(await page.locator('#operations313').innerText(),/17%/);assert.match(await page.locator('#operations313').innerText(),/38%/);assert.equal(await page.locator('#updates313 tr').count(),2);assert.match(await page.locator('#updates313').innerText(),/更新待ち/);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  authorized=false;await page.locator('#refresh').click();await page.locator('#login').waitFor({state:'visible'});assert.equal(await page.locator('#dashboard').isVisible(),false);assert.equal(await page.locator('#updates313 tr').count(),0);assert.equal(await page.locator('#operations313').innerText(),'');assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Admin route link, authorized load/history, session expiry clearing, 1480/390/320px passed');
};
