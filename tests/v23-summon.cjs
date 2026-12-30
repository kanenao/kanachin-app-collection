'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
function testQueue(){
 const html=fs.readFileSync('rankings/v23.html','utf8');
 const start=html.indexOf('function summonKind328('),end=html.indexOf('function summonSetup328(',start);
 const {summonKind328,createSummonQueue328}=new Function(html.slice(start,end)+';return {summonKind328,createSummonQueue328}')();
 const now=Date.now(),receipt=(name,key='a'.repeat(24),at=now-1000)=>({id:'lv123456',key,name,point:100,at,status:'observed',program:'テスト配信者'});
 for(const [name,kind] of [['召喚獣','normal'],['召喚獣・改','kai'],['召喚獣・神（ゴッド）','god'],['5色召喚獣','rainbow'],['赤色召喚獣','red'],['クリスマス召喚獣','christmas'],['クリスマス召喚獣改','christmasKai'],['クリスマス召喚獣 神（ゴッド）','christmasGod'],['召喚獣パール','pearl'],['召喚獣ローズ','rose'],['召喚獣サンダー','thunder'],['召喚獣ちびミラー',null]])assert.equal(summonKind328({name}),kind);
 let q=createSummonQueue328();
 const doc=(events=[],rows=[],status='ok',checkedAt=now)=>({status,checkedAt,events,rows});
 q.ingest(doc([receipt('召喚獣','b'.repeat(24),now-30000)]),now);assert.equal(q.next(now),null,'do not replay older receipt on first load');
 q.ingest(doc([receipt('召喚獣・改')],[{id:'lv123456',name:'テスト',status:'observed',recent:[receipt('召喚獣・改')]}]),now);assert.equal(q.next(now).kind,'kai');assert.equal(q.next(now),null);
 q.ingest(doc([receipt('召喚獣・改')]),now);assert.equal(q.next(now),null,'duplicate poll');
 q.ingest(doc([receipt('召喚獣','c'.repeat(24))],[],'stale'),now);assert.equal(q.next(now),null);
 q.ingest(doc([receipt('召喚獣','c'.repeat(24))],[],'ok',now-61000),now);assert.equal(q.next(now),null);
 const delayed=createSummonQueue328();delayed.ingest(doc(),now);
 const later=now+180000,delayedReceipt=receipt('赤召喚獣','d'.repeat(24),now+1000);
 delayed.ingest(doc([],[{id:'lv123456',name:'テスト',status:'observed',recent:[delayedReceipt]}],'ok',later),later);
 delayed.ingest(doc([],[],'stale',later),later);assert.equal(delayed.next(later).kind,'red','179-second delayed real receipt survives stale second source');
 delayed.ingest({...doc([],[],'ok',later),summons342:[{...delayedReceipt,key:delayedReceipt.id+':'+delayedReceipt.key}]},later);assert.equal(delayed.next(later),null,'saved and direct duplicate');
 const delayedFirst=createSummonQueue328(new Map(),now);delayedFirst.ingest(doc([delayedReceipt],[],'ok',later),later);assert.equal(delayedFirst.next(later).kind,'red','first successful poll delayed after page opened');
 const old=receipt('召喚獣','b'.repeat(24),now-30000);q.ingest(doc([old]),now);assert.equal(q.next(now),null,'previous baseline receipt never replays');
 const lateOld=createSummonQueue328();lateOld.ingest(doc(),now);lateOld.ingest(doc([receipt('召喚獣','9'.repeat(24),now-120000)],[],'ok',later),later);assert.equal(lateOld.next(later),null,'old pre-session archive never animates');
 const k='e'.repeat(24),x=receipt('クリスマス召喚獣',k);q.ingest(doc([x]),now);assert.equal(q.next(now).kind,'christmas');q.ingest({...doc(),summons342:[{...x,key:x.id+':'+k}]},now);assert.equal(q.next(now),null,'overlap across actual gift/archived receipt sources');
 assert.equal(summonKind328({name:'召喚獣新種',thumbnail:'https://ir.cdn.nimg.jp/res/nage/thumbnail/bahamut_new.png'}),'officialVariant');assert.equal(summonKind328({name:'召喚獣ちびミラー',thumbnail:'https://ir.cdn.nimg.jp/res/nage/thumbnail/bahamut_new.png'}),null);
 return {html,now,receipt};
}
module.exports=async function testSummon(browser){
 const {html,now,receipt}=testQueue();
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000);
  let events=[],rows=[],summons342=[],status='ok',hits=0,savedHits=0;
  const icon=(kind,updated=1)=>'https://ir.cdn.nimg.jp/res/nage/thumbnail/summon_'+kind+'_fixture.png?updatedAt='+updated;
  const giftWithIcon=(name,key,kind,updated=1)=>({...receipt(name,key,Date.now()-100),thumbnail:icon(kind,updated)});
  const frame={status:'ok',home:true,fetchedAt:new Date().toISOString(),entries:[{id:'lv123456',userId:'123',name:'テスト配信者',title:'テスト',startedAt:new Date(now-600000).toISOString(),overallScore:10},{id:'lv654321',userId:'456',name:'別の配信者',title:'別番組',startedAt:new Date(now-600000).toISOString(),overallScore:5}]};
  await page.route('**/*',r=>{const u=new URL(r.request().url()),path=u.pathname;if(u.hostname==='ir.cdn.nimg.jp'&&path.endsWith('_fixture.png'))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#946bff"/></svg>'});if(path==='/rankings/next')return r.fulfill({contentType:'text/html',body:require('./legacy-inline-watch-fixture.cjs')(html)});if(path==='/api/nico-gift-news'){hits++;return r.fulfill({json:{status,checkedAt:Date.now(),events,rows}});}if(path==='/api/gift-usage'){savedHits++;return r.fulfill({json:{status:'ok',platform:'nico',checkedAt:Date.now(),rows:[],recent:[],totalCount:0,summons342}});}if(path==='/api/viewer-embed-status')return r.fulfill({json:{id:u.searchParams.get('id'),status:'offered',httpStatus:200,start:now-600000,checkedAt:Date.now()}});if(u.hostname==='ext.live.nicovideo.jp')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body>公式許可済みプレイヤーのテスト</body></html>'});if(path==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico:frame,kick:{...frame,entries:[]}}}});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  try{
   await page.goto('https://fixture.local/rankings/next');
   await page.locator('#summon-controls328').waitFor();
   await page.waitForFunction(()=>document.querySelector('#bulletinStatus')?.textContent!=='取得中');
   const overlay=page.locator('#summon-overlay328'),check=page.locator('#summon-controls328 input');
   const refresh=async()=>{const prev=hits;await page.locator('#refresh').click();await page.waitForFunction(()=>!document.querySelector('#refresh').disabled);await page.waitForTimeout(150);assert.ok(hits>prev);};
   await page.locator('.summon-select334').selectOption('god');
   await page.locator('.summon-preview332').click();await overlay.waitFor();assert.match(await overlay.innerText(),/テスト再生/);assert.equal(await page.locator('#rows .summon-card-mark275').count(),0,'demo must not mark real cards');assert.equal(await page.locator('#summonNewsRows403 .summon-news-row403').count(),0,'demo must not add a receipt');assert.ok(await page.locator('#summonGiftNews403').isVisible());assert.equal(await overlay.getAttribute('data-summon-entry334'),'descend');
   assert.equal(await overlay.locator('svg').count(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await overlay.getByRole('button',{name:'召喚獣演出を閉じる'}).click();
   events=[giftWithIcon('召喚獣・改','e'.repeat(24),'kai')];await refresh();await overlay.waitFor();const marker=page.locator('#rows .summon-card-mark275');await marker.waitFor();assert.equal(await marker.locator('img').count(),1);assert.equal(await marker.locator('img').getAttribute('alt'),'召喚獣・改');assert.equal(await marker.locator('img').getAttribute('src'),icon('kai'));assert.doesNotMatch(await marker.innerText(),/🐉/);assert.match(await overlay.innerText(),/テスト配信者.*100 pt/s);assert.equal(await overlay.getAttribute('data-summon-entry334'),'dash');const firstNews=page.locator('#summonNewsRows403 .summon-news-row403').first();await firstNews.waitFor();assert.match(await firstNews.innerText(),/JST.*召喚獣・改.*100 pt.*受取：テスト配信者/s);assert.equal(await firstNews.locator('img').getAttribute('src'),icon('kai'));assert.equal(await firstNews.locator('a').getAttribute('href'),'https://live.nicovideo.jp/watch/lv123456');
   await overlay.locator('button').click();await refresh();assert.equal(await overlay.count(),0);assert.equal(await marker.count(),1,'marker persists after animation');assert.match(await page.locator('#summonLatest352').innerText(),/召喚獣・改.*100 pt/);
   await page.locator('#summonReplay352').click();await overlay.waitFor();assert.match(await overlay.innerText(),/再表示.*新規受信ではありません/s);assert.equal(await marker.locator('img').count(),1);await overlay.locator('button').click();
   await page.evaluate(id=>window.__legacyWatchFixture.open(id),'lv123456');const watch=page.locator('#siteWatchPanel347');await watch.waitFor();await watch.locator('#siteWatchFrame347').waitFor();assert.equal(await watch.locator('#siteWatchFrame347').getAttribute('src'),'https://ext.live.nicovideo.jp/watch/lv123456');
   events=[giftWithIcon('召喚獣・改','8'.repeat(24),'kai')];await refresh();await overlay.waitFor();assert.equal(await watch.locator('#summon-overlay328.summon-inline352').count(),1);assert.ok(await page.evaluate(()=>{const s=document.querySelector('#siteWatchFrame347').getBoundingClientRect(),v=document.querySelector('#summon-overlay328').getBoundingClientRect();return v.top>=s.bottom-1;}),'summon does not cover active player');
   await overlay.locator('button').click();await watch.getByRole('button',{name:'サイト内視聴を閉じる'}).click();assert.equal(await marker.locator('[data-kind="kai"] .summon-count344').innerText(),'×2');
   await check.uncheck();events=[giftWithIcon('召喚獣','f'.repeat(24),'normal')];await refresh();assert.equal(await overlay.count(),0);assert.equal(await marker.locator('img').count(),2,'different actual icons remain together');assert.equal(await page.locator('.summon-preview332').isDisabled(),true);await check.check();
   // A receipt received while disabled remains seen, so re-enabling is not a replay.
   await refresh();assert.equal(await overlay.count(),0);assert.equal(await marker.locator('img').count(),2);
   // Duplicate distinct receipts of the same gift graphic update one icon, not a duplicate.
   await check.uncheck();events=[giftWithIcon('召喚獣','a'.repeat(24),'normal',2)];await refresh();assert.equal(await marker.locator('img').count(),2);assert.equal(await marker.locator('img[alt="召喚獣"]').getAttribute('src'),icon('normal',2));assert.equal(await marker.locator('[data-kind="normal"] .summon-count344').innerText(),'×2');await refresh();assert.equal(await marker.locator('[data-kind="normal"] .summon-count344').innerText(),'×2','duplicate receipt is not counted twice');assert.equal(await page.locator('#summonNewsRows403 .summon-news-meta403 strong').filter({hasText:/^召喚獣$/}).count(),2,'same gift separate measured receipts; repeated poll does not add rows');await check.check();
   status='stale';events=[receipt('召喚獣','1'.repeat(24),Date.now()-100)];await refresh();assert.equal(await overlay.count(),0);
   status='ok';events=[giftWithIcon('5色召喚獣','2'.repeat(24),'rainbow')];await refresh();await overlay.waitFor();assert.equal(await overlay.getAttribute('data-summon-entry334'),'spiral');assert.equal(await marker.locator('img').count(),3);assert.equal(await marker.locator('img[alt="5色召喚獣"]').getAttribute('src'),icon('rainbow'));
   await overlay.locator('button').click();await page.reload();await marker.waitFor();assert.equal(await marker.locator('img').count(),3,'icons persist while same live program remains');assert.equal(await marker.locator('[data-kind="normal"] .summon-count344').innerText(),'×2','receipt count persists on reload');
   await check.uncheck();events=[{...receipt('赤召喚獣','3'.repeat(24),Date.now()-100),thumbnail:'https://untrusted.example/fake.png'}];await refresh();assert.equal(await marker.locator('img').count(),3);assert.match(await marker.locator('.summon-gift-missing278').innerText(),/赤召喚獣.*画像未取得/);assert.doesNotMatch(await marker.innerText(),/🐉/);await check.check();
   await check.uncheck();events=[{...giftWithIcon('白召喚獣','4'.repeat(24),'white'),id:'lv654321',program:'別の配信者'}];await refresh();
   const second=page.locator('#rows>li').filter({hasText:'別の配信者'}).locator('.summon-card-mark275');await second.waitFor();assert.equal(await second.locator('img').count(),1);assert.equal(await second.locator('img').getAttribute('alt'),'白召喚獣');
   const firstCard=page.locator('#rows>li').filter({hasText:'テスト配信者'}).locator('.summon-card-mark275');assert.equal(await firstCard.locator('img').count(),3);assert.equal(await firstCard.locator('img[alt="白召喚獣"]').count(),0);await check.check();
   // Seasonal names were previously ignored even though the official gift was received.
   events=[giftWithIcon('クリスマス召喚獣 神（ゴッド）','5'.repeat(24),'xmasgod')];await refresh();await overlay.waitFor();assert.match(await overlay.innerText(),/クリスマス召喚獣 神（ゴッド） 出現/);assert.equal(await overlay.getAttribute('data-summon-entry334'),'descend');assert.equal(await firstCard.locator('img[alt="クリスマス召喚獣 神（ゴッド）"]').count(),1);await overlay.locator('button').click();
   await page.locator('button[data-metric="giftUsage"]').click();const beforeSaved=savedHits;const archiveGift=giftWithIcon('召喚獣ローズ','6'.repeat(24),'rose');summons342=[{...archiveGift,key:archiveGift.id+':'+archiveGift.key},{...events[0],key:events[0].id+':'+events[0].key},{...giftWithIcon('クリスマス召喚獣','7'.repeat(24),'xmas'),key:'lv123456:'+'7'.repeat(24),at:Date.now()-120000}];
   await page.locator('#giftUsagePoints338').click();await page.waitForFunction(()=>!!document.querySelector('#summon-overlay328'));assert.ok(savedHits>beforeSaved);assert.match(await overlay.innerText(),/召喚獣ローズ/);await overlay.locator('button').click();await page.locator('button[data-metric="ai"]').click();await firstCard.locator('img[alt="召喚獣ローズ"]').waitFor();assert.equal(await firstCard.locator('img[alt="クリスマス召喚獣"]').count(),1);assert.equal(await firstCard.locator('[data-kind="christmasGod"] .summon-count344').innerText(),'×1','same receipt in live and saved sources counts once');assert.equal(await firstCard.locator('[data-kind="normal"] .summon-count344').innerText(),'×2');assert.equal(await overlay.count(),0,'historic or duplicate saved receipt must not replay');
   const archivedRows=Array.from({length:8},(_,i)=>({...giftWithIcon('召喚獣パール',(10+i).toString(16).repeat(12),'pearl'),key:'lv777777:'+(10+i).toString(16).padStart(2,'0').repeat(12),id:'lv777777',program:'過去の配信者',at:Date.now()-360000-i*1000}));
   archivedRows[0].thumbnail='https://untrusted.example/fake.png';summons342=[...summons342,...archivedRows,{...archivedRows[0]},{...receipt('花束','0'.repeat(24),Date.now()-360000),key:'lv123456:'+'0'.repeat(24)},{...receipt('召喚獣ちびミラー','1'.repeat(24),Date.now()-360000),key:'lv123456:'+'1'.repeat(24),thumbnail:'https://ir.cdn.nimg.jp/res/nage/thumbnail/bahamut_fake.png'}];
   await page.locator('button[data-metric="giftUsage"]').click();await page.locator('#giftUsageCount338').click();
   const news=page.locator('#summonNewsRows403');await news.locator('.summon-news-row403').filter({hasText:'過去の配信者'}).first().waitFor();assert.equal(await news.locator('.summon-news-row403').filter({hasText:'過去の配信者'}).count(),8,'saved distinct receipt identities counted, duplicate excluded');
   assert.doesNotMatch(await news.innerText(),/花束|ちびミラー/);assert.equal(await news.locator('.summon-news-row403').filter({hasText:'クリスマス召喚獣 神（ゴッド）'}).count(),1,'live and saved event shown once');
   assert.equal(await news.locator('img[src*="untrusted.example"]').count(),0);assert.match(await news.innerText(),/画像未取得/);assert.ok(await news.evaluate(n=>n.scrollHeight>n.clientHeight&&getComputedStyle(n).overflowY==='auto'));assert.ok(await page.locator('#giftUsageRecent338').isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await news.evaluate(n=>n.scrollTop=160);const priorScroll=await news.evaluate(n=>n.scrollTop);await page.locator('#giftUsageCount338').click();await page.waitForTimeout(150);assert.equal(await news.evaluate(n=>n.scrollTop),priorScroll,'independent ticker scroll survives same receipt refresh');
   assert.equal(await overlay.count(),0,'saved historical ticker never triggers animation');

   await page.locator('button[data-platform="kick"]').click();assert.equal(await overlay.count(),0);assert.equal(await page.locator('#rows .summon-card-mark275:visible').count(),0);assert.equal(await page.locator('#summon-controls328').isVisible(),false);assert.equal(await page.locator('#summonGiftNews403').isVisible(),false);
   assert.deepEqual(errors,[]);
  }finally{await page.close();}
 }
 console.log('V23 summon: real receipt, variants, recent fallback, dedupe, stale, toggle, platform, desktop and mobile passed');
};
if(require.main===module&&process.argv.includes('--unit')){testQueue();console.log('V23 summon queue tests passed');}
else if(require.main===module)(async()=>{const {chromium}=require('playwright');const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});try{await module.exports(browser);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
