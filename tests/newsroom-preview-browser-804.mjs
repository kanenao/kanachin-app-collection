import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {preview} from './newsroom-quality-804.mjs';
import {renderQualityPreview804} from '../rankings/newsroom-preview-804.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const width=Number(process.env.PREVIEW_WIDTH||0);
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process']}: {})});
try{
 for(const w of width?[width]:[1480,390,320]){
  const page=await browser.newPage({viewport:{width:w,height:900}});
  let calls=0,errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>{calls++;return route.abort();});
  await page.setContent(renderQualityPreview804(preview));
  assert.equal(await page.locator('section:has(#article) article').count(),2);
  assert.equal(await page.locator('section:has(#paper) article').count(),1);
  assert.equal(await page.locator('section:has(#flash) article').count(),2);
  assert.match(await page.locator('main').innerText(),/非公開開発プレビュー/);
  assert.match(await page.locator('main').innerText(),/匿名集計 12件/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(calls,0);assert.deepEqual(errors,[]);
  console.log('PASS offline preview '+w+'px: source cards, 2/1/2 editions, no overflow, no requests');
  await page.close();
 }
}finally{await browser.close();}
