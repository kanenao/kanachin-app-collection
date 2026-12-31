import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';
import {walkingFeed418,WALK_TEAM439} from '../rankings/kick-walking-418.mjs';
const browser=await createRequire(import.meta.url)('playwright').chromium.launch({headless:true});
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
   if(u.hostname==='player.kick.com')return r.fulfill({contentType:'text/html',body:'<title>Player fixture</title>'});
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
    const changes=[{at:time-2000,tenths:159}];
    if(stage)changes.unshift({at:time,tenths:306});
    return r.fulfill({json:{...walkingFeed418(time),distanceProgress,routeSync864:{status:'ok',changes}}});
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
  const news=page.locator('#walkNewsNormal862');
  assert.match(await news.innerText(),/公式距離 15\.9 km.*残り 60\.0 km.*1枠.*横山緑/s);
  assert.doesNotMatch(await news.innerText(),/休憩中/);
  if(kind==='KANACHINTV'){
   assert.equal(await page.locator('#walkAuto866').isVisible(),true);
   assert.equal(await page.locator('#walkReferenceProgress830').isVisible(),false);
   assert.match(await page.locator('#walkReferenceHistory839').textContent(),/参考履歴.*休憩中/);
  }
  const pos=()=>marker.evaluate(el=>parseFloat(el.style.top));
  const start=await pos();
  assert.match(await marker.innerText(),/15\.9 km/);
  assert.equal(await page.locator('#officialGeoMap442 [data-walk-percent848]').innerText(),'20.9%');
  assert.ok(await marker.evaluate(el=>getComputedStyle(el.querySelector('span'),'::after').backgroundImage.includes('/56511144/')));
  await page.locator('button[data-walk-map-zoom860=in]').click();
  await page.locator('button[data-walk-map-zoom860=in]').click();
  stage=1;
  for(let i=0;i<5&&await pos()===start;i++)await page.clock.fastForward(6500);
  await page.waitForFunction(()=>document.querySelector('#routeMarker864 b').textContent==='30.6 km',null,{timeout:8000});
  assert.ok(await pos()<start);
  assert.match(await news.innerText(),/30\.6 km.*\+14\.7 km/s);
  if(kind==='KANACHINTV')assert.match(await page.locator('#walkChanges866').textContent(),/30\.6 km\n.*15\.9 km/);
  assert.equal(await found.count(),1);
  assert.match(await page.locator('#next865').innerText(),/小出駅/);
  assert.equal(await page.locator('#left865').innerText(),'残り 45.3 km');
  assert.equal(await rail.evaluate(e=>e.style.getPropertyValue('--done')),'40.3%');
  assert.equal(await page.locator('#officialGeoMap442').evaluate(e=>e.style.getPropertyValue('--walk-map-scale860')),'1.5');
  const box=await viewport.boundingBox(),p=await marker.boundingBox();
  assert.ok(p.x>box.x&&p.y>box.y&&p.x+p.width<box.x+box.width&&p.y+p.height<box.y+box.height);
  stage=2;await page.clock.fastForward(12000);
  assert.equal(await marker.locator('b').innerText(),'30.6 km');
  await page.locator('button[data-walk-map-zoom860=reset]').click();
  assert.ok(await page.locator('#officialGeoMap442').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  if(kind==='KANACHINTV'&&width===1360){
   await page.waitForFunction(()=>document.querySelector('#walkHeadline866').textContent.includes('再試行中'));
   await page.locator('#walkOpenAll719').click();
   const card=page.locator('#walkMultiGrid719 [data-slug719="yokoyamamidori"]');
   const player=card.locator('iframe');
   await player.evaluate(el=>el.dataset.retained='yes');
   await card.getByText('全画面',{exact:true}).click();
   const full=card.locator('.walk-news-full831');
   await full.waitFor({state:'visible',timeout:5000});
   assert.match(await full.innerText(),/前回確認分.*30\.6 km/s);
   stage=3;
   await page.clock.fastForward(6500);
   await page.waitForFunction(()=>!document.querySelector('.walk-news-full831').textContent.includes('前回確認分'));
   assert.match(await full.innerText(),/\+14\.7 km/);
   await page.evaluate(()=>document.exitFullscreen());
   await page.locator('#walkVideoOnly724').click();
   const video=page.locator('#walkNews831');
   assert.match(await video.innerText(),/30\.6 km.*\+14\.7 km/s);
   stage=2;await page.clock.fastForward(6500);
   await page.waitForFunction(()=>document.querySelector('#walkNews831').textContent.includes('前回確認分'));
   assert.equal(await player.getAttribute('data-retained'),'yes');
  }
  assert.deepEqual(errors,[]);
  await page.close();console.log('PASS',kind,width,'map refresh, zoom, last read');
 }
}finally{await browser.close();}
