'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/v23.html','utf8'),base=Date.now(),iso=x=>new Date(x).toISOString();
const frame=(at,rows)=>({status:'ok',home:true,stale:false,fetchedAt:iso(at),entries:rows});
const nico=(id,userId,name,count,at,extra={})=>({id,userId,providerKind:'user',home:true,overallScore:300,name,title:name+'の放送',visitors:50,comments:20,startedAt:iso(base-60000),publicProfile:{id:userId,followers:count,checkedAt:at},...extra});
const kick=(id,name,count,at,extra={})=>({id,name,home:true,overallScore:300,title:name+'の放送',viewers:100,startedAt:iso(base-60000),publicProfile:{followersOfficial:true,followersSlug:id,followers:count,followersCheckedAt:at},...extra});
(async()=>{const browser=await chromium.launch(process.env.TEST_CHROMIUM?{headless:true,executablePath:process.env.TEST_CHROMIUM,args:['--no-sandbox']}:{headless:true});try{
 for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:850}});let now=base,changed=false,staleTest=false;
 await page.addInitScript(base=>{window.__testTime=base;Date.now=()=>window.__testTime;localStorage.setItem('kanachin-kick-official-profiles367',JSON.stringify({schema:1,profiles:[{slug:'alice',count:200,checkedAt:base,source:'Kick公式チャンネルページ'},{slug:'bob',count:55,checkedAt:base,source:'Kick公式チャンネルページ'}]}));},base);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='fixture.test')return route.abort();if(u.pathname.startsWith('/rankings/next'))return route.fulfill({contentType:'text/html',body:html});
 if(u.pathname==='/api/home-ranking-data')return route.fulfill({json:{status:'ok',frames:{
 nico:frame(now,[nico('lv123456','123456','例A',changed?110:100,now),nico('lv123457','123456','例A重複',changed?110:100,now),nico('lv123458','123458','例B',0,now),nico('lv123459','123459','未取得',null,now),nico('lv123460','123460','前回観測',1,base-3600000,{held:true})]),
 kick:{...frame(now,[kick('alice','配信A',200,now),kick('bob','配信B',55,now,{live:false}),kick('unknown','未確認',null,now)]),stale:staleTest}}}});
 return route.fulfill({json:{status:'unavailable'}});});
 await page.goto('https://fixture.test/rankings/next/niconico');await page.locator('#rows>li').first().waitFor();
 await page.locator('button[data-metric="followers"]').click();const list=page.locator('#rows .follower-center-row600');
 await list.first().waitFor();assert.equal(await list.count(),3);assert.equal(await page.locator('#rows [data-follower-account600="123456"]').count(),1);
 assert.match(await list.first().innerText(),/100人/);assert.match(await page.locator('#rows [data-follower-account600="123458"]').innerText(),/0人/);assert(!await page.locator('#rows').innerText().then(x=>x.includes('未取得')));
 assert.equal(await page.locator('#rows [data-follower-account600="123460"] .follower-live608').count(),0);assert.equal(await page.locator('#rows [data-follower-account600="123460"] .follower-watch608').count(),0);assert.equal(await page.locator('#rows [data-follower-live608=true]').count(),2);assert.equal(await list.first().locator('.follower-watch608').getAttribute('href'),'https://live.nicovideo.jp/watch/lv123456');assert.equal(await list.first().locator('.follower-live608').innerText(),'● LIVE 配信中');assert.equal(await list.first().locator('.follower-live608').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(181, 30, 50)');
 assert.match(await list.first().innerText(),/増減未確認/);assert.equal(await list.first().locator('.follower-actions600 .favorite').count(),1);
 now+=20000;changed=true;await page.evaluate(t=>window.__testTime=t,now);await page.locator('#refresh').click();await page.waitForFunction(()=>document.querySelector('#rows .follower-center-row600')?.textContent.includes('110人'));assert.match(await list.first().innerText(),/\+10人/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator('button[data-platform="kick"]').click();await list.first().waitFor();assert.equal(await list.count(),2);assert.match(await list.first().innerText(),/200人/);assert.equal(await page.locator('#rows [data-follower-account600="alice"]').count(),1);assert.equal(await page.locator('#rows [data-follower-account600="123456"]').count(),0);assert.equal(await page.locator('#rows .follower-center-row600 .ki-card-metrics').count(),0);assert.equal(await page.locator('#rows .follower-center-row600 .ki-card-counts').count(),0);assert.equal(await page.locator('#rows [data-follower-live608=true]').count(),1);assert.equal(await list.first().locator('.follower-watch608').getAttribute('href'),'https://kick.com/alice');assert.equal(await page.locator('#rows [data-follower-account600="bob"] .follower-watch608').count(),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 staleTest=true;now+=200000;await page.evaluate(t=>window.__testTime=t,now);await page.locator('#refresh').click();await page.waitForFunction(()=>document.querySelector('#rows .follower-center-row600')&&!document.querySelector('#rows [data-follower-live608=true]'));assert.equal(await page.locator('#rows .follower-watch608').count(),0);await page.locator('button[data-metric="momentum"]').click();assert.equal(await page.locator('#rows .follower-center-row600').count(),0);
 assert.equal(errors.length,0,errors.join('\n'));await page.close();
 }
 }finally{await browser.close();}console.log('Compact follower rankings: separate services, deduplication, verified zero and missing, delta, LIVE and 1480/390/320 PASS');
})().catch(e=>{console.error(e);process.exit(1)});