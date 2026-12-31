import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {walkingFeed418} from '../rankings/kick-walking-418.mjs';
import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const special=fs.readFileSync('rankings/kick-walking-2026.html','utf8'),tv=walkingTvHtml753(special),now=Date.parse('2026-12-31T13:01:00+09:00'),start=Date.parse('2026-12-31T11:46:20+09:00');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process']}: {})});
try{
 for(const width of process.env.WIDTH?[Number(process.env.WIDTH)]:[1480,390,320]){
  for(const route of ['/rankings/kick-walking-2026','/KANACHINTV/kick-walking-2026']){
   const page=await browser.newPage({viewport:{width,height:900}});const calls=[],errors=[];let mode='unknown',fixtureNow=now;page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
   await page.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.hostname!=='fixture.test')return r.abort();
    assert.equal(r.request().method(),'GET');
    if(u.pathname===route)return r.fulfill({contentType:'text/html',body:route.startsWith('/rankings')?special:tv});
    const t=fixtureNow;
    calls.push(u.pathname);
    if(u.pathname==='/api/kick-walking-2026')return r.fulfill({json:walkingFeed418(t)});
    if(u.pathname==='/api/kick-walking-live')return r.fulfill({json:{schema:1,status:'ok',partial:mode==='unknown',source:'official-user-batch',requested:27,checkedAt:t,rows:mode==='live'?[{slug:'yokoyamamidori',accountId:'56511144',startedAt:new Date(start).toISOString(),streamKey:'00000000-0000-0000-0000-000000000001'}]:[]}});
    if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{kick:{status:'ok',home:true,stale:false,fetchedAt:new Date(t).toISOString(),entries:[]}}}});
    if(u.pathname==='/api/kick-walking-weather')return r.fulfill({json:{status:'unavailable',checkedAt:t}});
    return r.abort();
   });
   await page.goto('https://fixture.test'+route);
   const value=page.locator(route.startsWith('/rankings')?'#count':'#tvCountdownValue790'),status=page.locator(route.startsWith('/rankings')?'#count':'#tvCountdownBasis792');
   await page.waitForFunction(id=>document.querySelector(id)?.textContent.includes('現在のLIVE状態未確認'),route.startsWith('/rankings')?'#count':'#tvCountdownBasis792');
   assert.match(await value.innerText(),/01:14:4\d/);
   for(let attempt=0;attempt<20&&!calls.includes('/api/kick-walking-live');attempt++)await new Promise(r=>setTimeout(r,50));await new Promise(r=>setTimeout(r,150));const previous=await value.innerText();fixtureNow+=1000;await page.clock.fastForward(1000);assert.notEqual(await value.innerText(),previous);assert.ok(calls.filter(x=>x.startsWith('/api/')).every(x=>['/api/kick-walking-2026','/api/kick-walking-live','/api/home-ranking-data','/api/rankings/kick','/api/kick-walking-weather'].includes(x)));
   mode='offline';fixtureNow+=31000;await page.clock.fastForward(31000);
   await page.waitForFunction(id=>document.querySelector(id)?.textContent.includes('配信終了を確認した時点'),route.startsWith('/rankings')?'#count':'#tvCountdownBasis792');
   const stopped=await value.innerText();fixtureNow+=2000;await page.clock.fastForward(2000);assert.equal(await value.innerText(),stopped);
   assert.match(await status.innerText(),/実歩行時間ではありません/);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
   console.log('PASS '+route+' '+width+'px: seconds, unknown, official offline freeze, no extra poll/media');
   await page.unrouteAll({behavior:'wait'});await page.close();
  }
 }
}finally{await browser.close();}
