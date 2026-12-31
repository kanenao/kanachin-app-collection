import fs from 'node:fs';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';import {walkingFeed418} from '../rankings/kick-walking-418.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),special=fs.readFileSync('rankings/kick-walking-2026.html','utf8'),html=walkingTvHtml753(special),now=Date.parse('2026-12-31T14:03:00+09:00'),fixture=walkingFeed418(now);
assert.match(html,/walkReferenceCard835/);assert.match(html,/const eventRequest=get\('\/api\/kick-walking-2026'\),batchRequest=get\('\/api\/kick-walking-live'\)/);
assert.ok(html.indexOf('const event=await eventRequest')<html.indexOf('paintNews831();tvInfo756();tvPhase753();'));
assert.ok(html.indexOf('paintNews831();tvInfo756();tvPhase753();')<html.indexOf('const batch=await batchRequest'));
new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process']}: {})});
const waitFor=async pred=>{for(let i=0;i<100;i++){if(pred())return;await new Promise(r=>setTimeout(r,30));}throw Error('fixture request not started');};
try{
for(const width of process.env.WIDTH?[Number(process.env.WIDTH)]:[1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[],calls=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
 let delayBatch=true,releaseBatch;const batchGate=new Promise(r=>{releaseBatch=r});
 let delayEvent=false,releaseEvent;let eventGate;let newer=false,fixtureNow=now;
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='fixture.test')return route.abort();
  if(u.pathname==='/KANACHINTV/kick-walking-2026')return route.fulfill({contentType:'text/html',body:html});
  calls.push(u.pathname);
  if(u.pathname==='/api/kick-walking-2026'){if(delayEvent)await eventGate;const d=newer?{...fixture,referenceProgress:{...fixture.referenceProgress,receivedAt:fixtureNow}}:fixture;try{return await route.fulfill({json:d});}catch{return;}}
  if(u.pathname==='/api/kick-walking-live'){if(delayBatch)await batchGate;try{return await route.fulfill({json:{schema:1,status:'ok',source:'official-user-batch',requested:27,partial:true,checkedAt:fixtureNow,rows:[]}});}catch{return;}}
  if(u.pathname==='/api/kick-walking-weather')return route.fulfill({json:{status:'unavailable',checkedAt:fixtureNow}});
  if(u.pathname==='/api/home-ranking-data')return route.fulfill({json:{status:'unavailable'}});
  return route.abort();
 });
 await page.goto('https://fixture.test/KANACHINTV/kick-walking-2026');
 await waitFor(()=>calls.includes('/api/kick-walking-live'));
 const ref=page.locator('#eventLive756 #walkReferenceProgress830');await ref.waitFor({timeout:5000});
 assert.match(await ref.innerText(),/塩沢方面の途中地点に到着.*2026\/12\/31 13:46 JST/);
 assert.match(await page.locator('#eventPhase756').innerText(),/公式企画配信開始/);
 assert.match(await page.locator('#walkNews831').textContent(),/塩沢方面の途中地点に到着.*13:46 JST/);assert.match(await page.locator('#eventLive756').innerText(),/参考速報は提供情報で、主催公式発表ではありません/);assert.match(await page.locator('#walkNews831 .walk-news-reference831').getAttribute('aria-label'),/主催公式発表ではありません/);assert.doesNotMatch(await ref.innerText(),/利用者提供・主催公式未確認/);
 assert.equal(await page.locator('a[href="/rankings/kick-walking-2026"]').count(),3);assert.equal(await page.locator('a[href="/rankings/kick-walking-2026"]:visible').count(),2);const fullNewsLink=page.locator('#walkNews831 a[href="/rankings/kick-walking-2026"]');assert.equal(await fullNewsLink.count(),1);assert.equal(await fullNewsLink.isVisible(),false);
 assert.equal(await ref.getAttribute('class'),'walkReferenceCard835');assert.equal(await ref.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(255, 244, 218)');
 assert.equal(calls.filter(x=>x==='/api/kick-walking-2026').length,1);assert.equal(calls.filter(x=>x==='/api/kick-walking-live').length,1);assert.equal(calls.filter(x=>x==='/api/home-ranking-data').length,0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await page.locator('iframe').count(),0);
 delayBatch=false;releaseBatch();await page.locator('#refresh').isEnabled();
 await page.waitForFunction(()=>!document.querySelector('#refresh').disabled);
 // A second update resolves after visibility cancellation; it must not replace the prior accepted reference.
 newer=true;delayEvent=true;eventGate=new Promise(r=>{releaseEvent=r});fixtureNow=now;
 await page.locator('#refresh').click();
 await waitFor(()=>calls.filter(x=>x==='/api/kick-walking-2026').length===2);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
 releaseEvent();await new Promise(r=>setTimeout(r,100));
 assert.match(await ref.innerText(),/2026\/12\/31 13:46 JST/);
 assert.doesNotMatch(await ref.innerText(),/14:03 JST/);assert.deepEqual(errors,[]);
 await page.unrouteAll({behavior:'wait'});await page.close();console.log('PASS '+width+'px: early reference/official news before slow batch; one request each, delayed hidden event ignored');
}
}finally{await browser.close();}
