'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function(browser){
 const html=fs.readFileSync('rankings/live-reporter-auto-330.html','utf8'),path='https://fixture.local/admin/live-reporter';let state='connected',error=null;const now=Date.now();
 for(const width of [1480,390,320]){
  let articles=[{p:'nico',id:'lv123456',start:now-60000,at:now,headline:'テスト記事',news:'<img src=x>',public:true,samples:1},{p:'kick',id:'fixture',start:now-60000,at:now,headline:'テスト速報',news:'保存履歴',public:false,samples:2}];
  const page=await browser.newPage({viewport:{width,height:950}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const r=route.request();if(r.url()===path&&r.method()==='GET')return route.fulfill({contentType:'text/html',body:html});if(r.url()===path&&r.method()==='POST'){const action=r.postDataJSON().action;if(action==='article-list')return route.fulfill({json:{rows:articles}});if(action==='article-remove'){const a=r.postDataJSON();assert.equal(a.confirmed,true);articles=articles.filter(x=>x.id!==a.id);return route.fulfill({json:{ok:true}});}if(action==='agent-status'){if(error)return route.fulfill({status:503,json:{error}});return route.fulfill({json:{status:'ok',connection:state,checkedAt:now,lastSeen:now,stage:'list',attempts:8,commentSamples:4,noComments:4,published:3,lastPublishedAt:now,lastCommentCount:0,lastResult:'no-comments',lastProgram:{p:'nico',id:'lv123456'},notice:'rate-limited'}});}return route.fulfill({json:{token:action==='agent-issue'?'fixture-token':''}});}return route.abort();});
  await page.goto(path);await page.waitForFunction(()=>document.getElementById('connection').textContent==='接続確認済み');assert.equal(await page.locator('#published').textContent(),'3');assert.match(await page.locator('#statusWarn').textContent(),/取得制限/);assert.equal(await page.locator('#share').count(),0);
  state='stale';await page.locator('#refreshStatus').click();await page.waitForFunction(()=>document.getElementById('connection').textContent==='通信が途切れています');
  error='homekey';await page.locator('#refreshStatus').click();await page.waitForFunction(()=>document.getElementById('connection').textContent==='状態未確認');assert.equal(await page.locator('#keyDetails').getAttribute('open'),'');
  error=null;state='connected';page.on('dialog',d=>d.accept());await page.locator('#issue').click();await page.waitForFunction(()=>document.getElementById('deviceToken').value==='fixture-token');
  await page.locator('#showToken').click();assert.equal(await page.locator('#deviceToken').getAttribute('type'),'text');await page.locator('#showToken').click();assert.equal(await page.locator('#deviceToken').getAttribute('type'),'password');
  await page.locator('#refreshArticles').click();await page.waitForFunction(()=>document.querySelectorAll('#articleRows article').length===2);assert.equal(await page.locator('#articleRows img').count(),0);
  await page.locator('#articlePlatform').selectOption('kick');assert.equal(await page.locator('#articleRows article').count(),1);
  await page.locator('#articleRows button').click();await page.waitForFunction(()=>document.querySelectorAll('#articleRows article').length===0);assert.match(await page.locator('#articleStatus').textContent(),/削除しました/);
  await page.locator('#articlePlatform').selectOption('');assert.equal(await page.locator('#articleRows article').count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Automatic reporter dashboard: PC1480/mobile390/320, heartbeat, failure, key fallback and no manual capture passed');
};
