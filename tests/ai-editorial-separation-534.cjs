'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),start=now-600000;
const rows=[{id:'lv123456',name:'取材配信者',title:'取材番組',startedAt:start,visitors:100,comments:35,gift:300,advertising:0},{id:'lv123457',name:'観測配信者',title:'観測番組',startedAt:start,visitors:400,comments:55,gift:0,advertising:0}];
const f={status:'ok',home:true,fetchedAt:new Date(now).toISOString(),stale:false,entries:rows};
const change={home:true,at:now,from:now-60000,rows:[{id:rows[0].id,start,V:25,comments:15,G:200,S:0},{id:rows[1].id,start,V:100,comments:0,G:0,S:0}]};
(async()=>{const {makeAuthorizedReport530}=await import('../rankings/authorized-local-material-530.mjs');
 const draft={schema:1,kind:'authorized-local-530',p:'nico',id:rows[0].id,start,from:now-25000,to:now-1000,materialKind:'video',claims:{video:'まな板の上に刻んだ野菜が並ぶ'},analysis:{model:'gemma3:4b',whisper:'none',frames:4,audioSeconds:0,speechSegments:0,doubleChecked:true}};
 const report=makeAuthorizedReport530(draft,now);assert.ok(report);
 const desk={status:'ok',reports:[report],changes:{nico:change}};
 const browser=await chromium.launch({headless:true});
 try{for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.pathname==='/rankings/next')return route.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return route.fulfill({json:{status:'ok',frames:{nico:f,kick:{...f,entries:[]}}}});if(u.pathname==='/api/live-ai-desk')return route.fulfill({json:desk});return route.fulfill({json:{status:'unavailable'}});});
  try{await page.goto('https://fixture.local/rankings/next');const host=page.locator('#editorialRows');
   const click=async key=>{const b=page.locator('button[data-metric="'+key+'"]');if(!await b.isVisible()){const nav=page.locator('#navExpand380');if(await nav.isVisible())await nav.click();}await b.click();};
   await click('aiArticle');await host.locator('.content-article534').waitFor();assert.equal(await host.locator('.content-article534').count(),1);assert.equal(await host.locator('.paper-article,.news-report,.observation-card520').count(),0);assert.match(await host.innerText(),/まな板の上に刻んだ野菜が並ぶ/);assert.doesNotMatch(await host.innerText(),/ギフト累計 \+200pt/);assert.equal(await page.locator('#known').innerText(),'1');
   const mainSearch=page.locator('#discoveryQuery');await mainSearch.fill('まな板');assert.equal(await host.locator('.content-article534').count(),1);
   await click('aiPaper');await host.locator('.paper-article').first().waitFor();assert.equal(await host.locator('.paper-article').count(),2);assert.equal(await host.locator('.content-article534,.news-report,.observation-card520').count(),0);assert.doesNotMatch(await host.innerText(),/まな板の上に刻んだ野菜が並ぶ/);assert.match(await host.innerText(),/ギフト累計 \+200pt/);assert.equal(await page.locator('#known').innerText(),'2');assert.equal(await page.locator('#discovery').isVisible(),false);
   const paperSearch=host.locator('#paperSearch528');assert.equal(await paperSearch.inputValue(),'');await paperSearch.fill('ギフト累計');await host.getByRole('button',{name:'検索',exact:true}).click();assert.equal(await host.locator('.paper-article').count(),1);
   await click('aiArticle');assert.equal(await mainSearch.inputValue(),'まな板');assert.equal(await host.locator('.content-article534').count(),1);await mainSearch.fill('ギフト累計');assert.equal(await host.locator('.content-article534').count(),0);assert.match(await host.innerText(),/条件に一致するAI記事はありません/);
   await click('aiPaper');assert.equal(await paperSearch.inputValue(),'ギフト累計');assert.equal(await host.locator('.paper-article').count(),1);
   await host.getByRole('button',{name:'AI記事（取材全文・別ページ）を見る',exact:true}).click();await host.locator('.content-article534').waitFor();assert.match(await host.innerText(),/まな板/);assert.equal(await host.locator('.paper-article').count(),0);
   await click('aiNews');await host.locator('.news-report').first().waitFor();assert.equal(await host.locator('.news-report').count(),2);assert.equal(await host.locator('.observation-card520').count(),2);assert.equal(await host.locator('.content-article534,.paper-article').count(),0);assert.match(await host.locator('.news-report').first().innerText(),/確認済みAI記事を公開/);assert.doesNotMatch(await host.locator('.news-report').first().innerText(),/まな板の上に刻んだ野菜が並ぶ/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
   console.log('Independent AI article, newspaper, news notice, counts, search and related navigation',width,'PASS');
  }finally{await page.close();}
 }}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
