'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),raw=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now();
const A='a'.repeat(64),B='b'.repeat(64);
const frame=p=>({status:'ok',home:true,stale:false,fetchedAt:new Date(now).toISOString(),entries:Array.from({length:8},(_,i)=>({id:p==='nico'?'lv12345'+i:'kickfixture'+i,name:'fixture'+i,title:'テスト番組',startedAt:new Date(now-3600000).toISOString(),viewers:110-i*5,visitors:110-i*5,comments:55-i,gift:10,advertising:20}))});
(async()=>{
 const {createRankingUiVersion565,withRankingUiVersion565}=await import('../rankings/ranking-ui-version-565.mjs'),get=createRankingUiVersion565(raw);
 const h=await get();assert.match(h,/^[a-f0-9]{64}$/);assert.equal(await get(),h);assert.notEqual(await createRankingUiVersion565(raw+' ')(),h);assert.equal(withRankingUiVersion565(raw,h).includes('content="'+h+'"'),true);
 const {rankingEntryHtml541}=await import('../rankings/ranking-platform-route-541.mjs');
 // Shorter intervals only in this fixture; the real app remains 60s/15s checks and 12s idle.
 const html=raw.replace('WEB_UI_CHECK_565=60000,WEB_UI_CONFIRM_565=15000,WEB_UI_IDLE_565=12000','WEB_UI_CHECK_565=500,WEB_UI_CONFIRM_565=100,WEB_UI_IDLE_565=250');
 assert.notEqual(html,raw);const browser=await chromium.launch({headless:true});
 try{for(const width of [1480,390,320]){
  let served=A,available=A,homeVersion='hybrid-v0.5.240',navs=0,checks=0,homeCalls=0,fail=false;
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname==='fixture.local'&&u.pathname.startsWith('/rankings/next')){navs++;return route.fulfill({contentType:'text/html',body:rankingEntryHtml541(withRankingUiVersion565(html,served),u)});}
   if(u.pathname==='/api/ranking-ui-version'){checks++;return route.fulfill({status:fail?503:200,json:fail?{status:'unavailable'}:{status:'ok',schema:1,version:available}});}
   if(u.pathname==='/api/home-ranking-data'){homeCalls++;return route.fulfill({json:{status:'ok',serverInfo:{version:homeVersion},frames:{nico:frame('nico'),kick:frame('kick')}}});}
   return route.fulfill({json:{status:'unavailable'}});
  });
  try{
   await page.goto('https://fixture.local/rankings/next/kick');await page.getByText('Web版 最新確認済み',{exact:true}).waitFor();await page.locator('#rows').getByText('fixture0',{exact:true}).first().waitFor();
   const status=page.locator('#webUpdateText565');const home=page.locator('#serverVersion308');await page.getByText('v0.5.240',{exact:true}).waitFor();
   homeVersion='hybrid-v0.5.241';await page.locator('#refresh').click();await page.getByText('v0.5.241',{exact:true}).waitFor();assert.equal(navs,1,'home version changes do not refresh UI');assert.equal(await page.locator('#serverVersionUpdate565').isVisible(),true);
   const metric=page.locator('button[data-metric="momentum"]');if(!await metric.isVisible()){const nav=page.locator('#navExpand380');if(await nav.isVisible())await nav.click();}await metric.click();
   await page.locator('#discoveryQuery').fill('fixture0');await page.locator('#discoveryQuery').focus();
   fail=true;await page.waitForTimeout(2200);await page.getByText(/Web版の更新確認待ち/).waitFor();assert.equal(navs,1,'version network failure must not reload');
   fail=false;available=B;served=width===320?A:B;
   await page.waitForTimeout(4200);assert.equal(navs,1,'active input defers confirmed version');
   await page.locator('#discoveryQuery').blur();
   await page.evaluate(()=>{const d=document.createElement('dialog');d.id='fixtureModal';d.textContent='modal open';document.body.append(d);d.showModal();});
   await page.waitForTimeout(2200);assert.equal(navs,1,'visible modal defers confirmed version');
   await page.evaluate(()=>{document.getElementById('fixtureModal').close();document.getElementById('fixtureModal').remove();document.activeElement?.blur();window.scrollTo(0,160);});
   await page.waitForTimeout(2200);
   assert.equal(navs,1,'confirmed UI version must not auto-reload during idle');assert.match(await status.innerText(),/データは自動更新中/);const prevHomeCalls=homeCalls;await page.locator('#refresh').click();await page.waitForFunction(()=>document.querySelector('body').dataset.rankingMetric==='momentum');assert.equal(navs,1,'data refresh must not reload document');await page.getByRole('button',{name:'新版を適用',exact:true}).click();
   await page.waitForFunction(()=>sessionStorage.getItem('kanachin-web-reload-guard565')!==null,null,{timeout:15000});
   await page.waitForFunction(()=>document.querySelector('body').dataset.rankingMetric==='momentum'&&document.querySelector('#discoveryQuery').value==='fixture0');
   assert.equal(navs,2,'explicit apply causes exactly one reload');
   if(width===320){await page.waitForTimeout(4300);assert.equal(navs,2,'staggered deployment guard prevents loop');assert.match(await status.innerText(),/再読込ループ防止/);}
   else{assert.equal(await page.locator('meta[name="kanachin-ranking-ui-version"]').getAttribute('content'),B);await page.waitForTimeout(2300);assert.equal(navs,2);assert.match(await status.innerText(),/最新確認済み/);}
   assert.ok(checks>=3);assert.ok(homeCalls>=2);assert.deepEqual(errors,[]);console.log('UI release is manual, data auto refresh, restoration and loop guard',width,'PASS');
  }finally{await page.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
