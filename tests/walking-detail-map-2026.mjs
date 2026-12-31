import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';
import {walkingFeed418,WALK_TEAM439} from '../rankings/kick-walking-418.mjs';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const raw=fs.readFileSync('rankings/kick-walking-2026.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
const assetBase=fs.existsSync('assets/walking-leaflet/leaflet.js')?'assets/walking-leaflet/':'vendor/';
const now=Date.parse('2026-12-31T17:10:00+09:00'),pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jS3sAAAAASUVORK5CYII=','base64');
const opts=process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{};
const browser=await chromium.launch({headless:true,...opts});
try{
 for(const [kind,h,width] of [['rankings',raw,1360],['KANACHINTV',walkingTvHtml753(raw),390]]){
  const page=await browser.newPage({viewport:{width,height:820}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const csp=worker.split('\n').find(l=>l.includes("url.pathname==='/"+kind+"/kick-walking-2026'")&&l.includes('content-security-policy')).match(/"default-src[^"]+"/)[0].slice(1,-1);
  assert.match(csp,/overpass-api\.de\/api\/interpreter/);assert.match(csp,/tile\.openstreetmap\.org/);assert.match(csp,/script-src 'unsafe-inline' 'self'/);
  await page.clock.install({time:new Date(now)});
  let step=0,tiles='ok',facilityCalls=0,gate=null,hold=false;
  let requests=[];
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.hostname==='fixture.test'){
    if(u.pathname==='/'+kind+'/kick-walking-2026')return r.fulfill({contentType:'text/html',headers:{'content-security-policy':csp},body:h});
    if(u.pathname.startsWith('/assets/walking-leaflet/')){
     const name=u.pathname.split('/').pop();return r.fulfill({contentType:name.endsWith('.css')?'text/css':'text/javascript',body:fs.readFileSync(assetBase+name)});
    }
    if(u.pathname==='/api/kick-walking-2026'){
     const d={kind:'official-event-distance-display',source:WALK_TEAM439,coveredTenths:step?306:159,totalTenths:759,percentTenths:step?403:209,checkedAt:now-(step?0:2000)};
     return r.fulfill({json:{...walkingFeed418(now),distanceProgress:d,officialDistanceProgress:d,routeSync864:{status:'ok'}}});
    }
    return r.fulfill({json:{status:'unavailable',rows:[]}});
   }
   if(['cyberjapandata.gsi.go.jp','tile.openstreetmap.org'].includes(u.hostname)){
    requests.push(u.hostname);
    if(hold&&gate)await gate;
    if(tiles==='none'||tiles==='osm-only'&&u.hostname!=='tile.openstreetmap.org')return r.abort();
    return r.fulfill({contentType:'image/png',body:pixel});
   }
   if(u.hostname==='overpass-api.de'){
    facilityCalls++;
    const box=u.searchParams.get('data').match(/\((-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\)/).slice(1).map(Number),lat=(box[0]+box[2])/2,lon=(box[1]+box[3])/2;
    const tags=[{shop:'convenience',name:'<b>テスト店舗</b>'},{highway:'rest_area',name:'道の駅 テスト'},{railway:'station',name:'テスト駅'},{amenity:'library',name:'テスト図書館'}];
    return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{elements:tags.map((t,i)=>({type:'node',id:i+1,lat:lat+(i-1.5)*.002,lon,tags:t}))}});
   }
   return r.abort();
  });
  await page.goto('https://fixture.test/'+kind+'/kick-walking-2026',{waitUntil:'domcontentloaded'});
  const legacy=page.locator('#officialGeoMap442'),panel=page.locator('#walkDetailed2026'),canvas=page.locator('#walkDetailCanvas2026'),open=page.locator('#walkDetailOpen2026');
  await legacy.waitFor({state:'visible'});
  assert.equal(await panel.isVisible(),false);
  assert.equal(facilityCalls,0);assert.equal(await page.locator('script[src*="leaflet"]').count(),0);
  let release;gate=new Promise(r=>release=r);hold=true;await open.click();
  await page.waitForFunction(()=>!!window.L?.map);
  assert.ok(await legacy.isVisible());assert.equal(await canvas.getAttribute('data-staging'),'true');
  hold=false;release();
  await page.waitForFunction(()=>document.getElementById('walkDetailCanvas2026').dataset.staging==='false',null,{timeout:15000});
  assert.equal(await legacy.isVisible(),false);assert.ok(await panel.isVisible());assert.ok(await canvas.locator('.leaflet-tile-loaded').count()>0);
  await page.waitForFunction(()=>document.getElementById('walkDetailDistance2026').textContent.includes('15.9'),null,{timeout:8000});
  assert.match(await page.locator('#walkDetailDistance2026').innerText(),/公表値 15\.9/);
  assert.match(await page.locator('#walkDetailNews2026').innerText(),/速報/);
  await page.locator('#walkDetailMode2026').selectOption('manual');await page.locator('#walkDetailKm2026').fill('25');
  assert.match(await page.locator('#walkDetailDistance2026').innerText(),/手動・自分の画面のみ 25\.0/);
  step=1;for(let i=0;i<4;i++)await page.clock.fastForward(6500);
  assert.match(await page.locator('#walkDetailDistance2026').innerText(),/25\.0/);
  await page.locator('#walkDetailMode2026').selectOption('auto');
  await page.waitForFunction(()=>document.getElementById('walkDetailDistance2026').textContent.includes('30.6'),null,{timeout:8000});
  await page.locator('#walkDetailBase2026').selectOption('osm');await page.waitForFunction(()=>document.getElementById('walkDetailLoad2026').textContent==='OpenStreetMapを表示中');
  assert.ok(requests.includes('tile.openstreetmap.org'));
  assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  // Facility data is requested only at detailed zoom, with bounded viewport and a category filter.
  const zin=canvas.locator('.leaflet-control-zoom-in');for(let i=0;i<5;i++){await zin.click();await page.clock.fastForward(800);}
  await page.clock.fastForward(20000);
  await page.waitForFunction(()=>document.getElementById('walkDetailPoiStatus2026').textContent.includes('4 件'),null,{timeout:12000});
  assert.ok(facilityCalls>0);
  const before=await canvas.locator('.leaflet-overlay-pane path').count();
  await panel.locator('[data-walk-poi2026="convenience"]').uncheck();
  assert.equal(await canvas.locator('.leaflet-overlay-pane path').count(),before-1);
  await page.locator('#walkDetailFull2026').click();await page.clock.fastForward(300);
  assert.ok(await panel.evaluate(e=>document.fullscreenElement===e||e.dataset.expanded==='true'));
  await page.locator('#walkDetailFull2026').click();await page.clock.fastForward(300);
  await page.locator('#walkDetailClose2026').click();assert.ok(await legacy.isVisible());assert.equal(await panel.isVisible(),false);
  // Primary tile outage -> alternate provider, then both unavailable -> stable map never removed.
  tiles='osm-only';await page.reload({waitUntil:'domcontentloaded'});await open.click();
  await page.waitForFunction(()=>document.getElementById('walkDetailLoad2026').textContent==='OpenStreetMapを表示中',null,{timeout:16000});
  await page.locator('#walkDetailClose2026').click();tiles='none';await page.reload({waitUntil:'domcontentloaded'});await open.click();
  await page.waitForFunction(()=>document.getElementById('walkDetailLoad2026').textContent.includes('安定版を表示し30秒後'),null,{timeout:16000});
  assert.ok(await legacy.isVisible());assert.equal(await panel.isVisible(),false);
  tiles='ok';await page.clock.fastForward(31000);
  await page.waitForFunction(()=>document.getElementById('walkDetailCanvas2026').dataset.staging==='false',null,{timeout:16000});
  assert.ok(await panel.isVisible());assert.equal(await legacy.isVisible(),false);
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS',kind,width,'Leaflet, CSP, stable fallback, manual/auto, POI, full screen');
 }
}finally{await browser.close();}
