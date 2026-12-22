'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
function testQueue(){
 const html=fs.readFileSync('rankings/v23.html','utf8');
 const start=html.indexOf('function summonKind328('),end=html.indexOf('function summonSetup328(',start);
 const {summonKind328,createSummonQueue328}=new Function(html.slice(start,end)+';return {summonKind328,createSummonQueue328}')();
 const now=Date.now(),receipt=(name,key='a'.repeat(24),at=now-1000)=>({id:'lv123456',key,name,point:100,at,status:'observed',program:'テスト配信者'});
 for(const [name,kind] of [['召喚獣','normal'],['召喚獣・改','kai'],['召喚獣・神（ゴッド）','god'],['5色召喚獣','rainbow'],['赤色召喚獣','red'],['召喚獣ちびミラー',null]])assert.equal(summonKind328({name}),kind);
 let q=createSummonQueue328();
 const doc=(events=[],rows=[],status='ok',checkedAt=now)=>({status,checkedAt,events,rows});
 q.ingest(doc([receipt('召喚獣','b'.repeat(24),now-30000)]),now);assert.equal(q.next(now),null,'do not replay older receipt on first load');
 q.ingest(doc([receipt('召喚獣・改')],[{id:'lv123456',name:'テスト',status:'observed',recent:[receipt('召喚獣・改')]}]),now);assert.equal(q.next(now).kind,'kai');assert.equal(q.next(now),null);
 q.ingest(doc([receipt('召喚獣・改')]),now);assert.equal(q.next(now),null,'duplicate poll');
 q.ingest(doc([receipt('召喚獣','c'.repeat(24))],[],'stale'),now);assert.equal(q.next(now),null);
 q.ingest(doc([receipt('召喚獣','c'.repeat(24))],[],'ok',now-61000),now);assert.equal(q.next(now),null);
 q.ingest(doc([],[{id:'lv123456',name:'テスト',status:'observed',recent:[receipt('赤召喚獣','d'.repeat(24),now-65000)]}]),now);assert.equal(q.next(now).kind,'red','mobile poll jitter / recent history');
 return {html,now,receipt};
}
module.exports=async function testSummon(browser){
 const {html,now,receipt}=testQueue();
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000);
  let events=[],rows=[],status='ok',hits=0;
  const frame={status:'ok',home:true,fetchedAt:new Date().toISOString(),entries:[{id:'lv123456',userId:'123',name:'テスト配信者',title:'テスト',startedAt:new Date(now-600000).toISOString(),overallScore:10}]};
  await page.route('**/*',r=>{const path=new URL(r.request().url()).pathname;if(path==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(path==='/api/nico-gift-news'){hits++;return r.fulfill({json:{status,checkedAt:Date.now(),events,rows}});}if(path==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico:frame,kick:{...frame,entries:[]}}}});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  try{
   await page.goto('https://fixture.local/rankings/next');
   await page.locator('#summon-controls328').waitFor();
   await page.waitForFunction(()=>document.querySelector('#bulletinStatus')?.textContent!=='取得中');
   const overlay=page.locator('#summon-overlay328'),check=page.locator('#summon-controls328 input');
   const refresh=async()=>{const prev=hits;await page.locator('#refresh').click();await page.waitForFunction(()=>!document.querySelector('#refresh').disabled);await page.waitForTimeout(150);assert.ok(hits>prev);};
   await page.locator('.summon-select334').selectOption('god');
   await page.locator('.summon-preview332').click();await overlay.waitFor();assert.match(await overlay.innerText(),/テスト再生/);assert.equal(await page.locator('#rows .summon-card-mark275').count(),0,'demo must not mark real cards');assert.equal(await overlay.getAttribute('data-summon-entry334'),'descend');
   assert.equal(await overlay.locator('svg').count(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await overlay.getByRole('button',{name:'召喚獣演出を閉じる'}).click();
   events=[receipt('召喚獣・改','e'.repeat(24),Date.now()-100)];await refresh();await overlay.waitFor();const marker=page.locator('#rows .summon-card-mark275');await marker.waitFor();assert.match(await marker.innerText(),/召喚獣 改 受信/);assert.match(await overlay.innerText(),/テスト配信者.*100 pt/s);assert.equal(await overlay.getAttribute('data-summon-entry334'),'dash');
   await overlay.locator('button').click();await refresh();assert.equal(await overlay.count(),0);assert.equal(await marker.count(),1,'marker persists after animation');
   await check.uncheck();events=[receipt('召喚獣','f'.repeat(24),Date.now()-100)];await refresh();assert.equal(await overlay.count(),0);assert.equal(await page.locator('.summon-preview332').isDisabled(),true);await check.check();
   // A receipt received while disabled remains seen, so re-enabling is not a replay.
   await refresh();assert.equal(await overlay.count(),0);
   status='stale';events=[receipt('召喚獣','1'.repeat(24),Date.now()-100)];await refresh();assert.equal(await overlay.count(),0);
   status='ok';events=[receipt('5色召喚獣','2'.repeat(24),Date.now()-100)];await refresh();await overlay.waitFor();assert.equal(await overlay.getAttribute('data-summon-entry334'),'spiral');
   await page.locator('button[data-platform="kick"]').click();assert.equal(await overlay.count(),0);assert.equal(await page.locator('#rows .summon-card-mark275:visible').count(),0);assert.equal(await page.locator('#summon-controls328').isVisible(),false);
   assert.deepEqual(errors,[]);
  }finally{await page.close();}
 }
 console.log('V23 summon: real receipt, variants, recent fallback, dedupe, stale, toggle, platform, desktop and mobile passed');
};
if(require.main===module&&process.argv.includes('--unit')){testQueue();console.log('V23 summon queue tests passed');}
else if(require.main===module)(async()=>{const {chromium}=require('playwright');const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});try{await module.exports(browser);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
