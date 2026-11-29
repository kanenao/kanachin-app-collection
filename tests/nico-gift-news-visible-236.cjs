'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const file of process.argv.slice(2).length?process.argv.slice(2):['rankings/index.html','index.html','/tmp/safe-gift-home184.html']){
  const html=fs.readFileSync(file,'utf8'),script=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(m=>m[1]).find(x=>x.includes('function gnExtras187'));assert.ok(script,file);
  const css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).join('\n');
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.route('**/*',r=>r.fulfill({status:200,contentType:'application/json',body:'{"status":"unavailable"}'}));
  await page.setContent('<style>'+css+'</style><div class="rankings"><section class="rank-panel" data-platform="nico"><ol class="rank-list"><li data-rank-id="lv123456" data-gift-present220="true"><strong class="rank-position">1位</strong><div class="rank-content"><div class="rank-top"><div class="rank-program-info">番組</div></div><dl class="rank-metrics"><div><dt>ギフト</dt><dd>100</dd></div></dl></div></li></ol></section></div>');
  await page.evaluate(()=>{document.documentElement.dataset.rankLayout222='list';});await page.addScriptTag({content:script});
  await page.evaluate(()=>{
   const body=document.querySelector('.rank-content'),now=Date.now(),r={id:'lv123456',rank:1,status:'observed',recent:[{key:'g1',name:'テストギフト',point:100,at:now}],eventRanks:[{key:'202611-kohaku-shiro',team:'白組',source:'official-api',scope:'audition-total',rank:13,points:500,checkedAt:new Date(now).toISOString()}]};
   giftNewsState180={status:'ok',rows:[r],events:[],rankings:[],types:{},coverage:{},observed:1};
   gnExtras187(body,'gift').append(gn180('div','','取得ギフト一覧'));
   if(typeof giftNewsRow180==='function')giftNewsRow180(r,body);if(typeof gnPublicRows180==='function')gnPublicRows180();
   const events=gnExtras187(body,'events');if(!events.querySelector('.gn-official-box186')){const box=gn180('div','gn-official-box186');events.append(box);gnOfficialCard186(box,r.eventRanks);}
  });
  const master=page.locator('.gn-gift-master228'),news=page.locator('.gn-news-always236'),events=page.locator('.gn-event-always229');assert.equal(await news.locator('.gn-row180').count(),1,file+' duplicate news');assert.equal(await page.locator('.gn-row180').count(),1,file+' direct and polling renderers must share news');
  for(const width of [1280,768,390]){await page.setViewportSize({width,height:800});assert.ok(await news.isVisible(),file+' news');assert.match(await news.textContent(),/テストギフト/);assert.ok(await events.isVisible(),file+' events');assert.equal(await master.locator('.gn-extra-gift187').isVisible(),false);const fit=await news.evaluate(n=>{const a=n.getBoundingClientRect(),b=n.parentElement.getBoundingClientRect();return {ok:a.width>0&&a.right<=b.right+2&&a.left>=b.left-2,newsWidth:a.width,parentWidth:b.width,newsRight:a.right,parentRight:b.right};});assert.ok(fit.ok,file+' '+width+' '+JSON.stringify(fit));}
  await master.locator('summary').first().click();assert.ok(await master.locator('.gn-extra-gift187').isVisible());assert.ok(await events.isVisible());assert.ok(await news.isVisible());
  await master.locator('summary').first().click();assert.ok(await news.isVisible());assert.equal(await master.locator('.gn-extra-gift187').isVisible(),false);
  await page.evaluate(()=>{gnResetExtras187(document.querySelector('.rank-content'));});assert.equal(await news.count(),0);assert.equal(await master.count(),0);assert.equal(await events.count(),0);
  await page.close();
 }
 console.log('Nico news stays visible while inventory is collapsed; event visibility, real render path, responsive fit and reset passed');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
