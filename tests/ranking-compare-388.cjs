'use strict';
const fs=require('fs'),assert=require('assert/strict');
module.exports=async browser=>{
 const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),stamp=new Date(now).toISOString(),start=new Date(now-600000).toISOString(),nico={status:'ok',home:true,stale:false,fetchedAt:stamp,entries:Array.from({length:15},(_,i)=>({id:'lv'+(123456+i),userId:String(101+i),name:'長い配信者名 テスト '+i,title:'長い番組タイトル・比較表示テスト '+i,startedAt:start,visitors:2000-i,comments:100-i,overallScore:100-i,gift:500-i,advertising:10*i,nicoConcurrentEstimate:{value:100-i,at:now}}))},kick={...nico,entries:Array.from({length:15},(_,i)=>({id:'kickfixture'+i,name:'Kick配信者 '+i,title:'番組 '+i,channelId:String(321+i),startedAt:start,viewers:200-i,overallScore:100-i}))};
 for(const width of [1480,1100,768,390,320]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));let hits=0;
  await page.clock.install({time:new Date(now)});await page.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().resourceType()==='media')return r.abort();if(u.pathname==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data'){hits++;return r.fulfill({json:{status:'ok',frames:{nico,kick}}});}if(u.pathname==='/api/listener-gifts'){return r.fulfill({json:{status:'ok',platform:'nico',rows:[{rank:1,name:'観測テスト',points:100,count:1}],observedReceipts:1,observedListeners:1}});}if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  try{
   await page.goto('https://compare.test/rankings/next');await page.locator('#rows li').first().waitFor();assert.ok(await page.locator('#rows .metric-caption388').count());assert.ok(await page.locator('#rows .rank-chip364').count());assert.equal(await page.locator('#rows .card-metrics').first().evaluate(n=>getComputedStyle(n).display),'grid');
   await page.locator('[data-metric="gift"]').click();await page.locator('#rows li').first().waitFor();const n=await page.locator('#rows>li').count(),value=(await page.locator('#rows .score').first().innerText()).split('\n').find(s=>/\d/.test(s));
   const before=hits;await page.locator('#rankingCompareToggle388').click();await page.locator('#rankingCompare388 tbody tr').first().waitFor();assert.equal(await page.locator('#rows').isVisible(),false);assert.equal(await page.locator('#rankingCompare388 tbody tr').count(),n);assert.ok((await page.locator('.compare-value388').first().innerText()).includes('500'));assert.match(await page.locator('#rankingCompare388').innerText(),/番組ギフト/);assert.match(await page.locator('.compare-who388').first().innerText(),/長い配信者名 テスト 0/);assert.equal(hits,before,'comparison does not request more ranking data');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const initial=await page.locator('#rankingCompare388 tbody tr').first().elementHandle();
   const initialRank=await page.locator('.compare-rank388').first().innerText(),initialValue=await page.locator('.compare-value388').first().innerText();
   const clicksBefore=hits;
   for(const layout of ['vertical-full','vertical-compact','horizontal-compact','horizontal-full']){
    await page.locator('button[data-card-layout="'+layout+'"]').click();
    assert.equal(await page.locator('#rankingCompare388').isVisible(),true,layout+' comparison still open');
    assert.equal(await page.locator('#rows').isVisible(),false);
    assert.equal(await page.locator('#rankingCompare388 tbody tr').count(),n);
    assert.equal(await page.locator('button[data-card-layout="'+layout+'"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.compare-rank388').first().innerText(),initialRank);
    assert.equal(await page.locator('.compare-value388').first().innerText(),initialValue);
    assert.ok(await initial.evaluate(n=>n.isConnected),'orientation must not rebuild rows');
    const layoutInfo=await page.locator('#rankingCompare388 tbody').evaluate(n=>({display:getComputedStyle(n).display,who:getComputedStyle(n.querySelector('.compare-who388')).gridTemplateColumns,thumb:n.querySelector('.compare-thumb408').getBoundingClientRect().width,whoWidth:n.querySelector('.compare-who388').getBoundingClientRect().width}));
    assert.equal(layoutInfo.display,layout.startsWith('vertical')?'grid':width<=650?'block':'table-row-group');
    if(layout.startsWith('vertical'))assert.ok(layoutInfo.thumb>=layoutInfo.whoWidth-2,'vertical thumbnail spans card');
    else assert.ok(layoutInfo.thumb<layoutInfo.whoWidth,'horizontal thumbnail beside title');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow in '+layout+' at '+width);
   }
   assert.equal(hits,clicksBefore,'layout switching does not request rankings');
   await page.locator('button[data-card-layout="vertical-compact"]').click();
   await page.reload();await page.locator('#rankingCompare388 tbody tr').first().waitFor();
   assert.equal(await page.locator('body').getAttribute('data-card-layout'),'vertical-compact');assert.equal(await page.locator('#rankingCompare388').isVisible(),true);
   await page.locator('button[data-card-layout="horizontal-full"]').click();
   await page.locator('.compare-detail388').first().click();await page.locator('#rows li').first().waitFor();assert.equal(await page.locator('#rankingCompare388').isVisible(),false);
   await page.locator('#rankingCompareToggle388').click();await page.locator('#rankingCompare388 tbody tr').first().waitFor();await page.locator('[data-metric="listenerGift"]').click();await page.locator('#listenerGiftCenter377').waitFor();assert.equal(await page.locator('#rankingCompare388').isVisible(),false);
   await page.locator('[data-metric="ai"]').click();await page.locator('#rankingCompare388 tbody tr').first().waitFor();await page.locator('button[data-platform=kick]').click();await page.locator('#rankingCompare388 .compare-who388').getByText('Kick配信者 0',{exact:true}).waitFor();assert.ok(await page.locator('#rankingCompare388 .compare-ref388').count());await page.locator('#rankingCompareToggle388').click();await page.locator('#rows li').first().waitFor();assert.ok(await page.locator('#rows .ki-card-counts').count());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
   console.log('Comparison/card rank and metric labels, no extra requests, special view and service switching:',width,'PASS',value);
  }finally{await page.close()}
 }
};
