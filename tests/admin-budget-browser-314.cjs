'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function testAdminBudget314(browser){
 const src=fs.readFileSync('worker.js','utf8'),html=JSON.parse(src.match(/const KICK_ADMIN_PAGE=("(?:\\.|[^"\\])*");/)[1]);
 const now=Date.now(),limits={cycleLimit:1440,workLimitMs:48000000,idleLimitMs:36000000,reserveMs:120000,activeIntervalMs:60000,idleIntervalMs:180000};
 let home={status:'ok',version:'hybrid-v0.5.196',updatedAt:now-2000,nico:{count:99,fetchedAt:now-1500,stale:false},kick:{count:50,fetchedAt:now-1000,stale:false},load:{at:now-500,cpu:0,memory:38},loadStatus:'ok'};
 if(process.env.ADMIN_BUDGET_ACTUAL){
  const r=JSON.parse(fs.readFileSync(process.env.ADMIN_BUDGET_ACTUAL,'utf8')),info=r.serverInfo;
  home={status:'ok',version:info.version,updatedAt:Date.parse(info.updatedAt),nico:{count:info.nico.count,fetchedAt:Date.parse(info.nico.fetchedAt),stale:info.nico.stale},kick:{count:info.kick.count,fetchedAt:Date.parse(info.kick.fetchedAt),stale:info.kick.stale},load:info.monitor.load,loadStatus:'ok'};
 }
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  let mode='home',calls=0;page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install();
  await page.route('**/*',route=>{
   const path=new URL(route.request().url()).pathname;
   if(path==='/admin')return route.fulfill({contentType:'text/html',body:html});
   if(path==='/admin/budget'){calls++;if(mode==='auth')return route.fulfill({status:401,body:'login'});
    const cf=mode==='home'?{status:'unavailable',reason:'not-recorded',...limits}:{status:'ok',checkedAt:now,resetAt:now+5000000,cycles:5,remainingCycles:1435,workMs:120000,remainingWorkMs:47880000,remainingIdleMs:35880000,allowed:true,idle:false,idleAllowed:true,running:true,...limits};
    return route.fulfill({json:{status:'ok',homePrimary:true,home:mode==='home'?home:{status:'unavailable'},cloudflare:cf}});
   }return route.fulfill({json:{status:'unavailable',channels:[]}});
  });
  try{
   await page.goto('https://fixture.local/admin');await page.locator('#budget-home-state').getByText('自宅サーバー '+home.version,{exact:false}).waitFor();
   assert.match(await page.locator('#budget-home-nico').innerText(),new RegExp(home.nico.count+'番組'));
   assert.match(await page.locator('#budget-home-kick').innerText(),new RegExp(home.kick.count+'番組'));
   assert.equal(await page.locator('#budget-home-cpu').innerText(),home.load.cpu+'%');assert.equal(await page.locator('#budget-home-memory').innerText(),home.load.memory+'%');
   assert.match(await page.locator('#budget-state').innerText(),/当日の実測記録なし/);assert.match(await page.locator('#budget-state').innerText(),/未取得は0回・0秒を意味しません/);assert.equal(await page.locator('#budget-cycle-bar').isVisible(),false);
   assert.match(await page.locator('#budget-cycle-value').innerText(),/未取得 ／ 設定上限 1,440回/);
   await page.clock.fastForward(6000);mode='cloud';await page.locator('#budget-refresh').click();await page.waitForFunction(()=>document.getElementById('budget-cycle-value').textContent.includes('5回'));
   assert.equal(await page.locator('#budget-cycle-bar').isVisible(),true);assert.match(await page.locator('#budget-work-value').innerText(),/120秒/);assert.match(await page.locator('#budget-state').innerText(),/取得中（予約分込み）/);assert.match(await page.locator('#budget-home-state').innerText(),/前回表示を保持/);
   await page.clock.fastForward(6000);mode='auth';await page.locator('#budget-refresh').click();await page.waitForFunction(()=>document.getElementById('budget-state').textContent.includes('管理者ログインの有効期限'));
   assert.equal(calls,3);assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'admin overflow at '+width);
   console.log('Admin budget browser '+width+': home measurements, independent failures, stale label, legacy reserved counters and auth passed');
  }finally{await page.close();}
 }
};
