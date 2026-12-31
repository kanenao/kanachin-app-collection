import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';
import {walkingFeed418,WALK_TEAM439} from '../rankings/kick-walking-418.mjs';
const browser=await createRequire(import.meta.url)('playwright').chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const raw=fs.readFileSync('rankings/kick-walking-2026.html','utf8');
const time=Date.parse('2026-12-31T17:10:00+09:00');
try{
 for(const width of [1360,390,320])for(const [kind,h] of [['rankings',raw],['KANACHINTV',walkingTvHtml753(raw)]]){
  const page=await browser.newPage({viewport:{width,height:860}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date(time)});
  let stage=0;
  const rosterCount=1+[...h.matchAll(/<article class="planned-card711" data-profile="verified">/g)].length;
  const otherSites=[];
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.hostname==='neet-walking-niigata-2026.pages.dev')otherSites.push(u.href);
   if(u.hostname!=='fixture.test')return r.abort();
   if(u.pathname==='/'+kind+'/kick-walking-2026')return r.fulfill({contentType:'text/html',body:h});
   if(u.pathname==='/api/kick-walking-live')return r.fulfill({json:{
    source:'official-user-batch',status:'ok',checkedAt:time,requested:rosterCount,
    rows:[{slug:'yokoyamamidori',accountId:'56511144',streamKey:'aaaaabbb-aaaa-abab-baba-aaaaaaaaaaaa',startedAt:new Date(time-60000).toISOString()}]
   }});
   if(u.pathname==='/api/kick-walking-2026'){
    if(stage===2)return r.fulfill({status:503,json:{status:'unavailable'}});
    const distanceProgress={kind:'official-event-distance-display',source:WALK_TEAM439,coveredTenths:stage?306:159,
     totalTenths:759,percentTenths:stage?403:209,checkedAt:time-(stage?0:2000)};
    const chosen=stage===3?{kind:'user-event-distance-reference',source:'user-provided-unverified',coveredTenths:310,totalTenths:770,plannedTenths:770,checkedAt:time+1000}:distanceProgress;
    return r.fulfill({json:{...walkingFeed418(time),distanceProgress:chosen,officialDistanceProgress:distanceProgress,routeSync864:{status:stage===3?'reference':'ok'}}});
   }
   return r.fulfill({json:{status:'unavailable',rows:[]}});
  });
  await page.goto('https://fixture.test/'+kind+'/kick-walking-2026',{waitUntil:'domcontentloaded'});
  const marker=page.locator('#routeMarker864'),viewport=page.locator('.walk-viewport864');
  await marker.waitFor({state:'visible',timeout:8000});await marker.scrollIntoViewIfNeeded();
  const details=page.locator('#viewers865'),rail=page.locator('.rail865');
  assert.equal(await page.locator('[data-stop865]').count(),4);
  assert.equal(await page.locator('#left865').innerText(),'残り 60.0 km');
  assert.match(await page.locator('#elapsed865').innerText(),/^05:10:/);
  assert.match(await page.locator('#next865').innerText(),/六日町駅/);
  assert.ok(await rail.evaluate(el=>{
   const a=Array.from(el.querySelectorAll('[data-stop865] span'),s=>s.getBoundingClientRect());
   return a.every((box,i)=>i===0||box.left>=a[i-1].right);
  }));
  await page.locator('[data-stop865="53.0674"]').click();
  assert.equal(await page.locator('#officialGeoMap442').evaluate(el=>el.style.getPropertyValue('--walk-map-scale860')),'2');
  await page.locator('#pin865').click();
  assert.equal(await page.locator('[data-stop865][aria-pressed=true]').count(),0);
  await page.locator('button[data-walk-map-zoom860=reset]').click();
  if(!await details.evaluate(e=>e.open))await details.locator('summary').click();
  assert.equal(await page.locator('#list865 a').count(),rosterCount);
  await page.locator('#live865').click();
  const found=page.locator('#list865 a:visible');
  await found.first().waitFor({state:'visible',timeout:5000});
  assert.equal(await found.count(),1);
  assert.match(await found.first().getAttribute('href'),/creator\/kick\/yokoyamamidori$/);
  await page.locator('#all865').click();
  await page.locator('#filter865').fill('横山緑');
  assert.equal(await found.count(),1);
  await page.locator('#filter865').fill('対象外の検索ワード');
  assert.ok(await page.locator('#empty865').isVisible());
  await page.locator('#filter865').fill('yokoyama');
  assert.deepEqual(otherSites,[]);
  const pos=()=>marker.evaluate(el=>parseFloat(el.style.top));
  const start=await pos();
  assert.match(await marker.innerText(),/15\.9 km/);
  assert.equal(await page.locator('#officialGeoMap442 [data-walk-percent848]').innerText(),'20.9%');
  assert.equal(await marker.locator('.face864 img').count(),1);
  assert.equal(await marker.evaluate(el=>getComputedStyle(el.querySelector('span'),'::after').backgroundImage),'none');
  assert.match(await marker.getAttribute('aria-label'),/個人の現在地ではありません/);
  await page.locator('button[data-walk-map-zoom860=in]').click();
  await page.locator('button[data-walk-map-zoom860=in]').click();
  stage=1;
  for(let i=0;i<5&&await pos()===start;i++)await page.clock.fastForward(6500);
  await page.waitForFunction(()=>document.querySelector('#routeMarker864 b').textContent==='30.6 km',null,{timeout:8000});
  assert.ok(await pos()<start);
  assert.equal(await found.count(),1);
  assert.match(await page.locator('#next865').innerText(),/小出駅/);
  assert.equal(await page.locator('#left865').innerText(),'残り 45.3 km');
  assert.equal(await rail.evaluate(e=>e.style.getPropertyValue('--done')),'40.3%');
  assert.equal(await page.locator('#officialGeoMap442').evaluate(e=>e.style.getPropertyValue('--walk-map-scale860')),'1.5');
  const box=await viewport.boundingBox(),p=await marker.boundingBox();
  assert.ok(p.x>box.x&&p.y>box.y&&p.x+p.width<box.x+box.width&&p.y+p.height<box.y+box.height);
  stage=2;await page.clock.fastForward(12000);
  assert.equal(await marker.locator('b').innerText(),'30.6 km');
  stage=3;for(let i=0;i<6;i++)await page.clock.fastForward(6500);
  await page.waitForFunction(()=>document.querySelector('#officialGeoMap442 [data-walk-covered848]').textContent==='31.0',null,{timeout:8000});
  assert.equal(await marker.locator('b').innerText(),'31.0 km');assert.ok(await marker.isVisible());
  assert.match(await page.locator('#routeState864').innerText(),/参考値を表示/);
  assert.ok(!(await page.locator('#pin865').isVisible()));assert.match(await marker.getAttribute('aria-label'),/参考距離.*現在地ではありません/);assert.equal(await page.locator('#left865').innerText(),'参考 残り 46.0 km');assert.equal(await rail.evaluate(e=>e.style.getPropertyValue('--done')),'40.3%');
  await page.locator('button[data-walk-map-zoom860=reset]').click();
  assert.ok(await page.locator('#officialGeoMap442').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.deepEqual(errors,[]);
  await page.close();console.log('PASS',kind,width,'map refresh, zoom, last read');
 }
}finally{await browser.close();}
