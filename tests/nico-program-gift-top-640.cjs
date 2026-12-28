'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),iso=x=>new Date(x).toISOString();
const nico=(i,gift)=>({id:'lv'+(123400+i),userId:String(123400+i),providerKind:'user',home:true,name:'Gift '+i,title:'番組 '+i,overallScore:i+100,visitors:50,comments:20,gift,startedAt:iso(now-60000),publicProfile:{id:String(123400+i),followers:100,checkedAt:now}});
const rows=[nico(1,100),nico(2,300),nico(3,null),nico(4,200),nico(5,0),nico(6,10)];const frame={status:'ok',home:true,stale:false,fetchedAt:iso(now),entries:rows};
(async()=>{const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:850}});
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='fixture.test')return route.abort();if(u.pathname.startsWith('/rankings/next'))return route.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return route.fulfill({json:{status:'ok',frames:{nico:frame,kick:{...frame,entries:[]}}}});return route.fulfill({json:{status:'unavailable'}})});
 await page.goto('https://fixture.test/rankings/next/niconico');await page.locator('#rows>li').first().waitFor();
 await page.locator('button[data-metric="gift"]').click();const host=page.locator('#giftTop640'),list=host.locator('li');await host.waitFor();
 assert.equal(await list.count(),3);assert.deepEqual(await list.locator('.gift-top-rank640').allTextContents(),['1位','2位','3位']);assert.deepEqual(await list.locator('.gift-top-points640').allTextContents(),['300 pt','200 pt','100 pt']);assert.deepEqual(await list.locator('a').allTextContents(),['Gift 2','Gift 4','Gift 1']);assert.match(await host.innerText(),/保存累計ではありません/);
 assert.equal(await page.locator('#rows>li[data-position="1"] .podium-badge').evaluate(n=>getComputedStyle(n).color),'rgb(87, 64, 24)');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator('#discoveryQuery').fill('Gift 6');assert.equal(await list.count(),0);assert.match(await host.innerText(),/絞り込み/);assert.match(await host.innerText(),/比較可能データなし/);await page.locator('#discoveryClear').click();
 await page.locator('#rankingPeriodControls button[data-ranking-period="1"]').click();assert.equal(await host.isVisible(),false);await page.locator('#rankingPeriodControls button[data-ranking-period="0"]').click();assert.equal(await host.isVisible(),true);
 await page.locator('button[data-metric="momentum"]').click();assert.equal(await host.isVisible(),false);
 await page.close();
 }}finally{await browser.close();}console.log('Current Nico gift TOP3, known pt only, contrast, filtering, other periods/metrics and 1480/390/320 PASS');})().catch(e=>{console.error(e);process.exit(1)});
