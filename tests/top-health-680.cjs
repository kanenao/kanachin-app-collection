'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync('index.html','utf8'),now=Date.parse('2026-12-29T22:15:00+09:00');
const iso=t=>new Date(t).toISOString();
(async()=>{
 const {publicHomeHealth680:project}=await import('../rankings/home-status-public-680.mjs');
 const good={server:'LIVE Ranking Server',mode:'hybrid-v1.4.1',status:'OK',updatedAt:iso(now-5000),niconico:52,kick:50,niconicoFetchedAt:iso(now-20000),kickFetchedAt:iso(now-30000),niconicoStale:false,kickStale:false,niconicoSource:'ニコニコ生放送・公式直接取得',private:'SECRET'};
 const g=project(good,now);assert.equal(g.state,'healthy');assert.equal(g.nico.state,'healthy');assert.equal(g.kick.state,'healthy');assert.deepEqual(Object.keys(g),['state','updatedAt','nico','kick']);assert(!JSON.stringify(g).includes('SECRET'));assert(!JSON.stringify(g).includes('hybrid'));
 assert.equal(project({...good,niconicoStale:true},now).nico.state,'stale');assert.equal(project({...good,niconicoFetchedAt:iso(now-241000)},now).nico.state,'stale');assert.equal(project({...good,updatedAt:iso(now-46000)},now).state,'stale');
 assert.equal(project({...good,niconicoSource:'fallback'},now).nico.state,'degraded');assert.equal(project({...good,kick:0},now).kick.state,'degraded');assert.equal(project({...good,status:'partial'},now).state,'degraded');assert.equal(project({...good,kickFetchedAt:iso(now+6000)},now).kick.state,'unknown');assert.equal(project({...good,kickStale:null},now).kick.state,'unknown');assert.equal(project({...good,status:'pending'},now).state,'pending');assert.equal(project({...good,status:'maintenance'},now).state,'maintenance');assert.equal(project({},now).state,'unknown');
 const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}: {})});try{for(const width of [1480,390,320]){
 const p=await b.newPage({viewport:{width,height:900}});let calls=0,mode='healthy';await p.clock.install({time:new Date(now)});
 await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.hostname!=='fixture.test')return r.abort();if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:html});
 if(u.pathname==='/assets/ranking-failover-907.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync('assets/ranking-failover-907.js','utf8')});
 if(u.pathname==='/api/home-ranking-status'){calls++;const at=await p.evaluate(()=>Date.now());const latest={...good,updatedAt:iso(at-2000),niconicoFetchedAt:iso(at-3000),kickFetchedAt:iso(at-4000)},data=mode==='healthy'?latest:mode==='degraded'?{...latest,status:'partial',niconicoStale:true,kick:50}:mode==='maintenance'?{...latest,status:'maintenance'}:mode==='pending'?{...latest,status:'pending'}:null;if(mode==='fail')return r.fulfill({status:503,json:{status:'error'}});return r.fulfill({json:{status:mode==='maintenance'?'offline':'online',checkedAt:at,rankingReady:mode==='healthy',publicHealth680:project(data,at)}});}
 return r.fulfill({json:{status:'unavailable'}});});
 await p.goto('https://fixture.test/');const card=p.locator('#portalHealth680'),row=key=>card.locator('[data-platform="'+key+'"]');
 await p.waitForFunction(()=>document.querySelector('#portalHealth680 [data-platform=home]').dataset.state==='healthy');assert.equal(calls,1);assert.equal(await row('nico').getAttribute('data-state'),'healthy');assert.equal(await row('kick').getAttribute('data-state'),'healthy');assert.match(await card.locator('#portalHealthChecked680').innerText(),/JST/);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await card.locator('img').count(),0);
 for(const [next,home,nico,kick] of [['degraded','degraded','stale','healthy'],['pending','pending','pending','pending'],['maintenance','maintenance','unknown','unknown'],['fail','unknown','unknown','unknown'],['healthy','healthy','healthy','healthy']]){
  mode=next;const prior=calls;const recovering=next==='healthy';
  if(recovering){await p.clock.fastForward(31000);assert.equal(calls,prior,'no early retry after outage');await p.clock.fastForward(31000);}else await p.clock.fastForward(31000);
  await p.waitForFunction(([h,n,k])=>['home','nico','kick'].map(x=>document.querySelector('#portalHealth680 [data-platform="'+x+'"]').dataset.state).join(',')===[h,n,k].join(','),[home,nico,kick]);assert.equal(calls,prior+1);
  if(next==='fail'){assert.match(await card.locator('#portalHealthChecked680').innerText(),/前回確認.*現在未確認/);assert.match(await row('home').innerText(),/接続未確認/);}
 }
 console.log(width+' top status: one shared 30s poll, partial/stale/pending/maintenance/unknown, recovery, JST, no overflow PASS');await p.close();
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
