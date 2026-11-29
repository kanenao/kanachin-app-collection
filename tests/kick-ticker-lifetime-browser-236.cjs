'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html','index.html']){
  const html=fs.readFileSync(file,'utf8'),scripts=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(m=>m[1]),script=scripts.find(s=>s.includes('function kickTicker236'));
  assert.ok(script,file);const css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).join('\n');const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.route('**/*',r=>r.fulfill({status:503,contentType:'application/json',body:'{}'}));
  const attr=file.startsWith('/tmp')?'data-mode':'data-rank-view';
  await page.setContent('<style>'+css+'</style>'+['all','nico','events','kick'].map(x=>'<button '+attr+'="'+x+'" aria-pressed="'+(x==='all')+'">'+x+'</button>').join('')+'<aside id="gift-news-global180" class="gift-news-global180"></aside><section class="rankings"><div class="rank-content" id="fixture"><dl class="rank-metrics"></dl></div></section>');
  await page.addScriptTag({content:script});
  await page.evaluate(()=>{const now=Date.now();giftNewsState180={status:'ok',events:[],rows:[],kickStarts236:{status:'ok',checkedAt:now,events:[{id:'example',name:'配信者',title:'テスト配信',startedAt:now-5000,detectedAt:now}]}};gnTicker180();kickLifetimeCard236(document.getElementById('fixture'),{kicks:1000,giftSubs:2,jpy:2850,events:3,firstAt:now,rate:150,rateDate:'2026-11-29'});});
  for(const mode of ['all','nico','events','kick']){await page.evaluate(({attr,mode})=>document.querySelectorAll('button['+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute(attr)===mode))),{attr,mode});assert.equal(await page.locator('#kick-news-global236').isVisible(),mode==='kick',file+' '+mode);if(mode==='kick')assert.equal(await page.locator('#gift-news-global180').isVisible(),false,file);}
  assert.equal(await page.locator('#kick-news-global236 a').getAttribute('href'),'https://kick.com/example');assert.match(await page.locator('.kick-lifetime236').textContent(),/1,000 KICKs.*2 件.*2,850 円/);
  await page.setViewportSize({width:390,height:800});assert.ok(await page.locator('#kick-news-global236').evaluate(n=>n.getBoundingClientRect().right<=innerWidth));
  await page.evaluate(()=>{giftNewsState180.kickStarts236.events[0].detectedAt=Date.now()-601000;gnTicker180();});assert.equal(await page.locator('#kick-news-global236').isVisible(),false);
  await page.evaluate(()=>{giftNewsState180.kickStarts236.events[0].detectedAt=Date.now();giftNewsState180.kickStarts236.status='stale';gnTicker180();});assert.equal(await page.locator('#kick-news-global236').isVisible(),false);
  await page.evaluate(()=>kickLifetimeCard236(document.getElementById('fixture'),null));assert.match(await page.locator('.kick-lifetime236').textContent(),/未取得/);assert.doesNotMatch(await page.locator('.kick-lifetime236').textContent(),/2,850/);await page.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
