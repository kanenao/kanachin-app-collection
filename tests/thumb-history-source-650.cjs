'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/thumb-history-page-324.html','utf8'),now=Date.now(),start=now-600000;
const frames=[{id:'1'.repeat(32),at:start+60000,sourceKind:'official-live-thumbnail'},{id:'2'.repeat(32),at:start+120000},{id:'3'.repeat(32),at:start+300000,sourceKind:'official-storyboard'},{id:'4'.repeat(32),at:start+420000,sourceKind:'official-channel-thumbnail'}].map(f=>({...f,elapsed:(f.at-start)/1000}));
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+fkhsAAAAASUVORK5CYII=','base64');
(async()=>{const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:850}});await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='fixture.test')return route.abort();if(u.pathname==='/rankings/thumb-history')return route.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/thumb-history')return route.fulfill({json:{schema:1,startedAt:start,frames,total:4,firstAt:frames[0].at,lastAt:frames.at(-1).at}});if(u.pathname==='/api/thumb-history-image')return route.fulfill({contentType:'image/png',body:png});return route.abort()});
 await page.goto('https://fixture.test/rankings/thumb-history?platform=niconico&id=lv123456&start='+start);await page.locator('#grid324 button').first().waitFor();assert.equal(await page.locator('#grid324 button').count(),4);
 assert.match(await page.locator('#interval650').innerText(),/中央値 2分00秒（3間隔）/);assert.match(await page.locator('#interval650').innerText(),/一覧確認10秒は画像の保存周期とは別/);
 assert.match(await page.locator('#sourceCoverage650').innerText(),/公式確認 3枚・出典未確認 1枚/);assert.match(await page.locator('#grid324 button').nth(1).innerText(),/出典未確認/);assert.match(await page.locator('#grid324 button').nth(2).innerText(),/前の保存から 3分00秒/);assert.match(await page.locator('#selected324').innerText(),/公式番組サムネイル/);
 await page.locator('#grid324 button').nth(1).click();assert.match(await page.locator('#selected324').innerText(),/出典未確認の保存画像/);assert.equal(await page.locator('#follow481').getAttribute('aria-pressed'),'false');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.close();
 }}finally{await browser.close();}console.log('thumbnail actual interval, source labels, selected image and 1480/390/320 PASS');})().catch(e=>{console.error(e);process.exit(1)});
