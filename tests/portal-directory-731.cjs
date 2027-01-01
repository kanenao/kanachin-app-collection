'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async browser=>{
 const original=fs.readFileSync('index.html','utf8'),{legacyNotice622,LEGACY_END_622}=await import('../rankings/legacy-retirement-622.mjs');
 const start=Date.parse('2026-12-30T22:15:00+09:00');
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:850}}),errors=[],unknown=[];let now=start,healthCalls=0,releaseCalls=0,mode='healthy';
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date(now)});
  await page.routeWebSocket('**/*',ws=>ws.close());
  await page.route('**/*',async r=>{const u=new URL(r.request().url());
   if(u.hostname==='fixture.test'&&u.pathname==='/')return r.fulfill({contentType:'text/html',body:legacyNotice622(original.replaceAll('__SITE_REVISION__','fixture-revision'),{mode:'top',now,url:u})});
   if(u.hostname==='fixture.test'&&u.pathname==='/assets/ranking-failover-907.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync('assets/ranking-failover-907.js','utf8')});
   if(u.pathname==='/api/home-ranking-status'){healthCalls++;return r.fulfill({json:{status:'online',rankingReady:true,checkedAt:now,publicHealth680:{state:'healthy',updatedAt:now,nico:{state:mode,fetchedAt:now},kick:{state:'healthy',fetchedAt:now}}}});}
   if(u.pathname==='/api/ranking-notices')return r.fulfill({json:{status:'ok',notices:[]}});
   if(u.hostname==='api.github.com'&&u.pathname.endsWith('/releases')){releaseCalls++;return r.fulfill({json:[{tag_name:'v1.2.3',published_at:'2026-12-01T01:00:00Z',prerelease:false,draft:false,body:'Fixture version',assets:[{id:1,name:'app.zip',download_count:4}]}]});}
   if(u.hostname==='fixture.test'&&u.pathname.startsWith('/rankings/')||u.hostname==='fixture.test'&&u.pathname==='/KANACHINTV')return r.fulfill({contentType:'text/html',body:'<title>Local entry route fixture</title>'});
   unknown.push(u.pathname);return r.abort();
  });
  await page.goto('https://fixture.test/');
  const main=page.locator('main'),health=page.locator('#portalHealth680');
  await health.locator('[data-platform="home"][data-state="healthy"]').waitFor();
  await page.locator('.app [data-channel="stable"] a').first().waitFor();
  assert.equal(healthCalls,1);assert.equal(releaseCalls,3);
  assert.equal(await page.locator('#legacyRetire622').isVisible(),true);assert.match(await page.locator('#legacyRetire622').innerText(),/2026年12月31日/);
  assert.equal(await page.locator('nav a[href="/api/ranking-page?view=classic"]').isVisible(),true);
  assert.equal(await main.locator('h1').count(),1);assert.equal(await main.locator('.directory-group731').count(),8);
  assert.equal(await page.locator('nav #boardEntry679[href="/rankings/board"]').count(),1);
  for(const href of ['/rankings/next','/rankings/next/niconico','/rankings/next/kick','/rankings/next/combined','/KANACHINTV','/rankings/creator-search','/rankings/board','/rankings/listener-gifts?platform=nico','/rankings/listener-gifts?platform=kick','/rankings/thumb-history','/rankings/kick-program-archive','/rankings/nico-gift-encyclopedia'])assert.ok(await main.locator('a[href="'+href+'"]').count(),href);
  assert.equal(await main.locator('a[href*="?metric="]').count(),0);assert.equal(await main.locator('iframe').count(),0);
  assert.equal(await page.locator('#portal-season624').isVisible(),true);assert.equal(await main.locator('#portal-season624 a[href="/rankings/kick-walking-2026"]').isVisible(),true);
  assert.match(await main.locator('#features624').innerText(),/電子番組表.*公式イベント/s);assert.match(await main.locator('#features624').innerText(),/フォロワー推移/);
  assert.equal(await page.locator('.app').count(),3);assert.equal(await page.locator('.app:visible').count(),3);await page.locator('#search').fill('Kick Live Message Recorder');assert.equal(await page.locator('.app:visible').count(),1);await page.locator('#search').fill('');assert.equal(await page.locator('.app:visible').count(),3);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  for(const sel of ['.quick-card731','.directory-group731','.portal-platform624','.portal-health-item680','.app'])for(const box of await page.locator(sel).evaluateAll(els=>els.map(e=>({l:e.getBoundingClientRect().left,r:e.getBoundingClientRect().right,inner:e.clientWidth,scroll:e.scrollWidth}))))assert.ok(box.l>=-1&&box.r<=width+1&&box.scroll<=box.inner+2,JSON.stringify({width,sel,box}));
  mode='stale';now+=31000;await page.clock.fastForward(31000);await health.locator('[data-platform="nico"][data-state="stale"]').waitFor();assert.equal(healthCalls,2);
  if(width===1480){await page.screenshot({path:process.env.PORTAL_PREVIEW_731||'/tmp/portal731-desktop.png',fullPage:true});}
  await main.locator('.quick-card731[href="/KANACHINTV"]').click();await page.waitForURL('**/KANACHINTV');assert.equal(await page.title(),'Local entry route fixture');
  now=LEGACY_END_622+1000;await page.clock.setSystemTime(new Date(now));await page.goto('https://fixture.test/');assert.match(await page.locator('#legacyRetire622').innerText(),/終了しました/);assert.equal(await page.locator('nav a[data-retired-legacy622]').isVisible(),false);assert.equal(await page.locator('[data-season-until="2027-01-01T00:00:00+09:00"]').isVisible(),false);assert.equal(await page.locator('.walk624').isVisible(),true);now=Date.parse('2027-01-01T13:41:28+09:00')+1000;await page.clock.setSystemTime(new Date(now));await page.goto('https://fixture.test/');assert.equal(await page.locator('.walk624').isVisible(),false);assert.equal(await page.locator('.walk624 a[href="/rankings/kick-walking-2026"]').count(),1);assert.equal(await page.locator('nav a[href="/KANACHINTV"]').isVisible(),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);assert.deepEqual(unknown,[]);
  await page.close();
 }
 console.log('Portal directory: real homepage HTML with retirement wrapper, PC/mobile 3 widths, communication state, verified navigation, seasonal cutoff, app API/search PASS');
};
