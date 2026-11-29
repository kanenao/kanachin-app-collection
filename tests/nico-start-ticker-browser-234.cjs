'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html','index.html']){
  const html=fs.readFileSync(file,'utf8'),scripts=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(m=>m[1]),script=scripts.find(s=>s.includes('function gnLiveStart234'));
  assert.ok(script,file);const css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).join('\n');
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.route('**/*',r=>r.fulfill({status:503,contentType:'application/json',body:'{}'}));
  await page.setContent('<style>'+css+'</style><button data-mode="kick" aria-pressed="false">Kick</button><aside id="gift-news-global180" class="gift-news-global180"></aside>');
  await page.addScriptTag({content:script});
  const result=await page.evaluate(()=>{
   const t=Date.now(),e={id:'lv123456',name:'開始配信者',title:'試験番組',startedAt:t-10000,detectedAt:t-1000},root=document.getElementById('gift-news-global180');
   giftNewsState180={status:'ok',events:[],rows:[],eventNews:{},liveStarts:{status:'ok',events:[e]}};
   gnTicker180();const lane=root.querySelector('.gn-start234'),shown=lane?.textContent,href=lane?.querySelector('a')?.href;
   giftNewsState180.liveStarts.events=[{...e,detectedAt:t-601000}];gnTicker180();const expired=!root.querySelector('.gn-start234');
   giftNewsState180.liveStarts={status:'stale',events:[e]};gnTicker180();const stale=!root.querySelector('.gn-start234');
   giftNewsState180.liveStarts={status:'ok',events:[e]};giftNewsState180.status='stale';gnTicker180();const offline=!root.querySelector('.gn-start234');
   giftNewsState180.status='ok';giftNewsState180.eventNews.finals=[{key:'fixture',title:'確定イベント',status:'final',finalConfirmed:true,rows:[{userId:'123',name:'確定者',rank:1,points:10}]}];gnTicker180();
   return {shown,href,expired,stale,offline,labels:[...root.querySelectorAll('.gn-label180')].map(x=>x.textContent)};
  });
  assert.match(result.shown,/配信開始速報.*開始配信者.*試験番組/);assert.equal(result.href,'https://live.nicovideo.jp/watch/lv123456');assert.ok(result.expired&&result.stale&&result.offline);
  assert.deepEqual(result.labels,['ギフト速報','順位速報','確定順位速報','配信開始速報'],file);
  for(const width of [1280,768,390]){await page.setViewportSize({width,height:800});const ok=await page.evaluate(()=>{const root=document.getElementById('gift-news-global180'),r=[...root.querySelectorAll('.gn-lane192')].map(n=>n.getBoundingClientRect());return r.length===4&&r.every((v,i)=>v.right<=root.getBoundingClientRect().right+1&&(!i||v.top>=r[i-1].bottom-1));});assert.ok(ok,file+' width '+width);}
  await page.locator('button').evaluate(b=>b.setAttribute('aria-pressed','true'));assert.equal(await page.locator('#gift-news-global180').isVisible(),false);await page.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
