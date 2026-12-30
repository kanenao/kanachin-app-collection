import {createRequire} from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {wire,frames} from './auto-news-729.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({headless:true});
try{
 const html=createRequire(import.meta.url)('./editorial-enabled-fixture-803.cjs')(fs.readFileSync('rankings/v23.html','utf8'));
 for(const width of [1360,390,320]){
  const errors=[],page=await browser.newPage({viewport:{width,height:900}});
  page.on('pageerror',e=>errors.push(e.message));
  const frame={...frames.nico,entries:frames.nico.entries.slice(0,3)};
  await page.route('**/*',route=>{
   const path=new URL(route.request().url()).pathname;
   if(path==='/rankings/next')return route.fulfill({contentType:'text/html',body:html});
   if(path==='/api/home-ranking-data')return route.fulfill({json:{status:'ok',frames:{nico:frame,kick:{...frame,entries:[]}}}});
   if(path==='/api/live-ai-desk')return route.fulfill({json:{status:'ok',autoNews729:wire,reports:[]}});
   return route.fulfill({json:{status:'unavailable'}});
  });
  await page.goto('https://fixture.local/rankings/next');
  for(const [metric,item,count] of [['aiArticle','.observation-detail549',3],['aiPaper','.paper-article',3],['aiNews','.news-report',1]]){
   const b=page.locator('button[data-metric="'+metric+'"]');
   if(!await b.isVisible()&&await page.locator('#navExpand380').isVisible())await page.locator('#navExpand380').click();
   await b.click();
   const list=page.locator('#editorialRows '+item);
   await list.first().locator('.edition-source600').waitFor({timeout:12000});
   assert.equal(await list.count(),count);
   assert.match(await page.locator('#aiTopNews .paper-open').first().innerText(),/調理器具/);
   assert.match(await page.locator('#aiTopPaper .paper-open').first().innerText(),/調理器具/);
   const text=await list.first().innerText();
   assert.match(text,/調理器具/);assert.match(await page.locator('#editorialNote').innerText(),/公式サムネイル履歴あり.*画像AI観測.*公開コメント集計.*数値・番組名中心/);assert.doesNotMatch(text,/管理者確認済み|private message/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  assert.deepEqual(errors,[]);await page.close();
  console.log('Automatic newsroom 3 views, no reviewed article needed PASS',width);
 }
}finally{await browser.close()}
