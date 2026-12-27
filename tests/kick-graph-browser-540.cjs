'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const v23=fs.readFileSync('rankings/v23.html','utf8'),creatorPage=fs.readFileSync('rankings/creator.html','utf8');
(async()=>{const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320]){
 const now=Date.now(),start=now-3600000,creator='u42',slug='viewer',r=(dt,raw,real,power,model='persistence-531')=>({id:slug,creator,start,kind:'rank',at:now-dt,recordedAt:now-dt+1000,raw,real,power,model});
 const archive=[r(300000,90,88,81,'legacy'),r(240000,100,90,80),r(180000,110,null,null),r(120000,120,100,95),r(60000,130,115,105)];
 const entry={id:slug,name:'テスト配信者',title:'テスト番組',viewerBroadcasterId288:42,viewerObservationVerified287:true,viewers:130,viewerObservedAt287:now,startedAt:new Date(start).toISOString()},frame={status:'ok',home:true,fetchedAt:new Date(now).toISOString(),stale:false,entries:[entry]},record={platform:'kick',creator,program:slug,slug,name:entry.name,title:entry.title,startedAt:start,firstSeen:now-300000,lastSeen:now-1000,samples:4,bestRank:1,lastRank:1,metrics:{viewers:{last:130,peak:130,average:120,averageSamples:4}},avatar:''};
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const u=new URL(route.request().url());switch(u.pathname){
 case '/rankings/next':return route.fulfill({contentType:'text/html',body:v23});
 case '/rankings/creator':return route.fulfill({contentType:'text/html',body:creatorPage});
 case '/api/home-ranking-data':return route.fulfill({json:{status:'ok',frames:{nico:{...frame,entries:[]},kick:frame}}});
 case '/api/kick-viewer-observations':return route.fulfill({json:{status:'ok',observedAt:now,tracks:[{id:slug,start,points:archive.map(r=>[r.at,r.raw]),engagement:[]}],events:[],evidence:[]}});
 case '/api/kick-viewer-rank-archive':return route.fulfill({json:{status:'ok',retention:'no-expiry',rows:archive,nextCursor:null}});
 case '/api/kick-raid-commands':case '/api/kick-growth-archive':case '/api/kick-raid-archive':return route.fulfill({json:{status:'ok',rows:[],retention:'no-expiry',nextCursor:null,checkedAt:now}});
 case '/api/creator-records':return route.fulfill({json:{status:'ok',platform:'kick',id:creator,official:'https://kick.com/'+slug,profile:{name:record.name,slug,official:'https://kick.com/'+slug,lastSeen:record.lastSeen},rows:[record],nextCursor:null}});
 case '/api/creator-official-history':return route.fulfill({json:{status:'ok',source:'公式公開履歴',rankingStatus:'ok',rows:[{program:slug,title:record.title,startedAt:start,live:true,url:'https://kick.com/'+slug}],hasNext:false}});
 case '/api/creator-daily':return route.fulfill({json:{status:'ok',rows:[],nextCursor:null}});
 case '/api/creator-insights':return route.fulfill({json:{status:'ok',slug,session:{start,current:true,raw:130,real:115,power:105,model:'persistence-531',points:archive.map(r=>[r.at,r.raw]),engagement:[],average:110,peak:130,samples:5,quality:'観測からの推定'},raids:[],nextCursor:null}});
 default:return route.fulfill({json:{status:'unavailable'}});}});
 async function verify(root){
  await root.locator('[data-series540="power"] [data-point540]').first().waitFor();
  assert.equal(await root.locator('[data-series540]').count(),3);const vals=await root.locator('[data-series540="raw"] [data-value540]').evaluateAll(a=>a.map(n=>Number(n.dataset.value540)));assert.deepEqual(vals,[90,100,110,120,130]);assert.deepEqual(await root.locator('[data-series540="real"] [data-value540]').evaluateAll(a=>a.map(n=>Number(n.dataset.value540))),[90,100,115]);assert.deepEqual(await root.locator('[data-series540="power"] [data-value540]').evaluateAll(a=>a.map(n=>Number(n.dataset.value540))),[80,95,105]);
  assert.equal(await root.locator('[data-series540="raw"] [data-connection540]').count(),4);assert.equal(await root.locator('[data-series540="real"] [data-connection540]').count(),1);assert.equal(await root.locator('[data-series540="power"] [data-connection540]').count(),1);
  const axes=await root.locator('svg').evaluateAll(a=>a.map(n=>[n.dataset.axisFrom540,n.dataset.axisTo540,n.dataset.axisMin540,n.dataset.axisMax540]));assert.deepEqual(axes,[axes[0],axes[0],axes[0]]);
  await root.locator('[data-period540="10"]').click();const newAxes=await root.locator('svg').evaluateAll(a=>a.map(n=>[n.dataset.axisFrom540,n.dataset.axisTo540]));assert.ok(Number(newAxes[0][0])>Number(axes[0][0]));assert.deepEqual(newAxes,[newAxes[0],newAxes[0],newAxes[0]]);
  assert.match(await root.innerText(),/旧推定方式の実質・実力、未取得区間は描画しません/);assert.ok(await root.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
 }
 try{
  await page.goto('https://fixture.local/rankings/next');await page.locator('button[data-platform="kick"]').click();await page.locator('#kiNav [data-ki-metric="raw"]').click();await page.locator('#kiCenter').getByRole('button',{name:'視聴者推移・AI分析'}).first().click();const dialog=page.locator('.ki-dialog');await verify(dialog.locator('[data-kick-triple540]'));await dialog.locator('[data-chart-mode296="candle"]').click();assert.ok(await dialog.locator('[data-candle-minutes291="3"]').count());await dialog.getByRole('button',{name:'閉じる ×'}).click();
  await page.goto('https://fixture.local/rankings/creator?platform=kick&id=u42&slug=viewer');await page.locator('#records').getByText('テスト番組',{exact:true}).waitFor();await page.locator('#tab-current').click();await verify(page.locator('#currentTriple540 [data-kick-triple540]'));await page.locator('#chartModes297 [data-mode="candle"]').click();await page.locator('#chartOptions [data-min="3"]').click();assert.match(await page.locator('#currentChart svg').getAttribute('aria-label'),/3分足/);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log('Kick three saved graphs, modal & creator, same axes, gaps, old model exclusion, existing controls',width,'PASS');
 }finally{await page.close();}
}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
