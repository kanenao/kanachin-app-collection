'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function(browser){
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=Date.now(),stamp=new Date(now).toISOString(),start=new Date(now-60000).toISOString(),home={status:'ok',home:true,stale:false,fetchedAt:stamp,entries:[{id:'lv123456',name:'通常Nico',title:'通常番組',startedAt:start,visitors:50,comments:20,overallScore:80}]};
  const nico={...home,home:false,simple316:true,entries:[{id:'lv123457',name:'簡易Nico',title:'公式番組',startedAt:start,visitors:0,comments:20,overallScore:30}]},kick={...nico,entries:[{id:'kicktest',name:'簡易Kick',title:'公式Kick',startedAt:start,viewers:42,overallScore:40}]};
  let mode='simple',hits=0;
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.pathname==='/rankings/next')return route.fulfill({contentType:'text/html',body:fs.readFileSync('rankings/v23.html','utf8')});if(u.pathname==='/api/home-ranking-data'){hits++;return route.fulfill({json:mode==='home'||mode==='partial'?{status:'ok',frames:{nico:mode==='partial'?{...home,stale:true}:home,kick:{...kick,home:true,simple316:false}}}:{status:'unavailable'}});}if(u.pathname==='/api/ranking-fallback')return route.fulfill({json:mode==='none'?{}:mode==='stale'?{nico:{...nico,stale:true,fetchedAt:new Date(now-240000).toISOString()}}:{nico,kick}});return route.fulfill({json:{status:'unavailable'}});});
  try{
   await page.goto('https://example.test/rankings/next');await page.locator('#rows').getByText('簡易Nico',{exact:true}).first().waitFor({timeout:10000});assert.match(await page.locator('#emergencyNotice316').innerText(),/簡易運用中/);
   await page.locator('button[data-metric=aiNews]').click();await page.locator('#editorialRows').getByText('簡易速報｜簡易Nico',{exact:true}).waitFor();assert.match(await page.locator('#editorialRows').innerText(),/来場者 0人/);assert.match(await page.locator('#editorialNote').innerText(),/未実施/);
   await page.locator('button[data-metric=aiPaper]').click();assert.match(await page.locator('#editorialRows').innerText(),/映像・音声・コメント本文は未分析/);assert.equal(await page.locator('#editorialRows .paper-scenes').count(),0);
   await page.locator('button[data-platform=kick]').click();await page.locator('#editorialRows').getByText('簡易速報｜簡易Kick',{exact:true}).waitFor();assert.match(await page.locator('#editorialRows').innerText(),/同時視聴者 42人/);
   await page.locator('button[data-platform=nico]').click();mode='stale';await page.reload();await page.locator('button[data-metric=aiNews]').click();await page.locator('#editorialRows').getByText('前回観測｜簡易Nico',{exact:true}).waitFor();assert.match(await page.locator('#emergencyNotice316').innerText(),/現在の配信状態・順位は未確認/);
   mode='none';await page.reload();await page.locator('#emergencyNotice316').getByText('お知らせ｜自宅サーバーの最新取得を確認できません　最新データを取得できません').waitFor();await page.locator('button[data-metric=aiNews]').click();assert.equal(await page.locator('#editorialRows .news-report').count(),0);
   mode='partial';await page.reload();await page.locator('#emergencyNotice316').getByText(/自宅サーバー接続中・ニコニコの取得待ち/).waitFor();await page.locator('button[data-platform=kick]').click();await page.locator('#emergencyNotice316').waitFor({state:'hidden'});await page.locator('button[data-platform=nico]').click();mode='home';await page.locator('#refresh').click();await page.locator('#emergencyNotice316').waitFor({state:'hidden'});await page.locator('button[data-metric=ai]').click();await page.locator('#rows').getByText('通常Nico',{exact:true}).first().waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log('Emergency browser',width,'PASS');
  }finally{await page.close();}
  const reporter=await browser.newPage({viewport:{width,height:900}});try{
   await reporter.route('**/*',route=>new URL(route.request().url()).pathname==='/admin/live-reporter'?route.fulfill({contentType:'text/html',body:fs.readFileSync('rankings/live-reporter.html','utf8')}):route.fulfill({json:{status:'unavailable',sessions:[]}}));
   await reporter.goto('https://example.test/admin/live-reporter');
   await reporter.getByText('運用方法：まずこれだけ確認',{exact:true}).waitFor();
   assert.equal(await reporter.locator('details').first().getAttribute('open'),'');assert.match(await reporter.locator('body').innerText(),/自宅サーバー停止中の簡易運用/);assert.ok(await reporter.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }finally{await reporter.close();}
 }
};
