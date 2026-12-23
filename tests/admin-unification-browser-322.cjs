'use strict';
const assert=require('node:assert/strict'),http=require('node:http');
module.exports=async function(browser){
 const {adminFixture322}=await import('./admin-unification-322.mjs');
 const fixture=await adminFixture322(), now=Date.now();
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],calls={ranking:0,budget:0,kick:0,subs:0};
  let authorized=true;page.on('pageerror',e=>errors.push(e.message));
  const server=http.createServer(async(req,res)=>{
   const p=new URL(req.url,'http://fixture.local').pathname;
   const json=(body,status=200)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(body));};
   if(p==='/rankings/admin'){
    const r=await fixture.alias(fixture.request(p),fixture.env);
    res.writeHead(r.status,Object.fromEntries(r.headers));return res.end();
   }
   if(p==='/admin'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});return res.end(fixture.html);}
   if(p==='/api/ranking-admin'){calls.ranking++;return json(authorized?{status:'ok',metricsStatus:'ok',metrics:{active:4,visitors:10,history:[]},serverNow:now,source:[{platform:'nico',status:'ok',entries:88,ageSeconds:10,stale:false,home:true}],operations:{version:'0.5.200',archiveReady:true,archiveMigrationComplete:false,load:{at:now,cpu:17,memory:38},history:[{platform:'nico',at:now,fetchedAt:now,count:88,status:'ok',version:'0.5.200'}]}}:{status:'unauthorized'},authorized?200:401);}
   if(p==='/admin/budget'){calls.budget++;return json({status:'ok',homePrimary:true,home:{status:'ok',version:'hybrid-v0.5.200',updatedAt:now,nico:{count:88,stale:false,fetchedAt:now},kick:{count:50,stale:false,fetchedAt:now},load:{at:now,cpu:17,memory:38},rankingAcquisition325:{status:'ok',observedSince:now-600000,checkedAt:now,resetAt:now+600000,persistence:'saved',reservationMs:null,jobs:[{name:'niconico',started:10,completed:9,interrupted:1,workMs:5500,running:false,ongoingMs:0},{name:'kick',started:10,completed:9,interrupted:0,workMs:7500,running:true,ongoingMs:1200},{name:'bridge',started:6,completed:6,interrupted:0,workMs:200,running:false,ongoingMs:0}]},compression325:{status:'compressed',checkedAt:now,dbCompression:'active-db-not-changed',filesCompressed:2,filesChecked:3,bytesSaved:1048576,dbBytes:2097152,walBytes:0,walLimitBytes:16777216}},cloudflare:{status:'unavailable',reason:'not-recorded',cycleLimit:1440,workLimitMs:48000000,idleLimitMs:36000000}});}
   if(p==='/admin/status'){calls.kick++;return json({configured:true,clientIdConfigured:true,clientSecretConfigured:true,tokenStatus:'接続成功',livestreamStatus:'接続成功',checkedAt:now});}
   if(p==='/admin/subscriptions'){calls.subs++;return json({status:'ok',channels:[],checkedAt:now});}
   return json({},404);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  try{
   await page.goto(base+'/rankings/admin');await page.waitForURL('**/admin#ranking');
   await page.locator('#dashboard').waitFor({state:'visible'});
   assert.match(await page.locator('#operations313').innerText(),/17%/);
   assert.equal(await page.locator('#updates313 tr').count(),1);
   assert.match(await page.locator('#cards').innerText(),/4/);
   assert.equal(calls.budget,0);assert.equal(calls.subs,0);
   const nav=page.locator('#admin-nav322'),widthOk=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
   assert.ok(await widthOk(),'ranking overflow at '+width);
   await nav.locator('a[href="#budget"]').click();await page.waitForURL('**/admin#budget');
   await page.waitForFunction(()=>document.getElementById('budget-home-state').textContent.includes('hybrid-v0.5.200'));
   assert.equal(await page.locator('#dashboard').isVisible(),false);
   assert.equal(calls.budget,1);assert.match(await page.locator('#budget-home-kick').innerText(),/50番組/);
   assert.match(await page.locator('#budget-home-started325').innerText(),/26回.*24回/);
   assert.match(await page.locator('#budget-home-work325').innerText(),/13.2秒/);
   assert.equal(await page.locator('#budget-home-running325').innerText(),'1件');
   assert.equal(await page.locator('#budget-home-ongoing325').innerText(),'1.2秒');
   assert.equal(await page.locator('#budget-home-interrupted325').innerText(),'1回');
   assert.match(await page.locator('#budget-acquisition-state325').innerText(),/自宅台帳に保存済み/);
   assert.match(await page.locator('#budget-state').innerText(),/旧Cloudflare.*当日の実測記録なし/);
   assert.equal(await page.locator('#budget-compress-saved325').innerText(),'1 MiB');
   assert.equal(await page.locator('#budget-compress-db325').innerText(),'2 MiB');
   assert.equal(await page.locator('#budget-compress-wal325').innerText(),'0 MiB');
assert.ok(await widthOk(),'budget overflow at '+width);
   await nav.locator('a[href="#kick"]').click();await page.waitForURL('**/admin#kick');
   assert.equal(calls.subs,0,'home-managed read-only should not auto-load');
   await page.locator('#kick-api-check').click();await page.waitForFunction(()=>document.getElementById('kick-api-result').textContent.includes('接続確認成功'));
   assert.equal(calls.kick,1);assert.equal(calls.subs,0);assert.ok(await widthOk(),'kick overflow at '+width);
   await nav.locator('a[href="#tools"]').click();await page.waitForURL('**/admin#tools');
   await page.locator("#admin-pane-tools").waitFor({state:"visible"});
   assert.equal(await page.locator('#admin-pane-tools a[href="/admin/live-reporter"]').isVisible(),true);
   assert.equal(await page.locator('#admin-pane-tools a[href="/admin/ranking-health"]').isVisible(),true);
   assert.equal(await page.locator('#admin-pane-tools a[href="/admin/error-log"]').isVisible(),true);
   assert.equal(await page.locator('form[action="/admin/logout"]').isVisible(),true);assert.ok(await widthOk(),'tools overflow at '+width);
   // Switching tabs does not navigate away from the shared session or rerun both pollers.
   authorized=false;await nav.locator('a[href="#ranking"]').click();await page.locator('#admin-expired322').waitFor({state:'visible'});
   assert.equal(await nav.isVisible(),false);assert.equal(await page.locator('#dashboard').isVisible(),false);
   assert.equal(await page.locator('#operations313').innerText(),'');assert.deepEqual(errors,[]);
   console.log('Unified admin browser '+width+': legacy redirect, one nav, existing tools, active-tab-only fetches, logout/session expiry passed');
  }finally{await page.close();await new Promise(resolve=>server.close(resolve));}
 }
};
