'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
 const html=fs.readFileSync(process.argv[2],'utf8'),page=await browser.newPage({viewport:{width:1280,height:800}}),now=Date.now(),at=new Date(now).toISOString(),startedAt=new Date(now-3600000).toISOString();
 const n={id:'lv123456789',rank:1,title:'Nico fixture',name:'Nico fixture',startedAt,visitors:1000,comments:2000,activeEstimate:60,advertising:100,gift:1000,momentumScore:3000,programKind:'user',userId:'123',nicoGiftIncomeEstimate:{points:1000,jpy:400},nicoConcurrentEstimate:{low:20,value:30,high:50,at:now},recentRankHistory:[]};
 const k={id:'kickfixture',rank:1,title:'Kick fixture',name:'Kick fixture',startedAt,viewers:100,activeUsers:10,momentumScore:3000,recentRankHistory:[]};
 const snap={server:'LIVE Ranking Server',mode:'hybrid-v0.5.173',status:'OK',updatedAt:at,niconico:[n],kick:[k],niconicoFetchedAt:at,kickFetchedAt:at,niconicoStale:false,kickStale:false,niconicoScoreMetrics:['visitors','comments','gift'],kickScoreMetrics:['viewers','activeUsers'],jobs:{},errors:{}};
 await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.pathname==='/dashboard')return route.fulfill({contentType:'text/html',body:html});if(u.pathname.startsWith('/api/rankings'))return route.fulfill({json:snap});return route.fulfill({json:{status:'ok',rows:[],events:[],rankings:[],types:{},coverage:{}}});});
 await page.goto('https://ranking.test/dashboard');await page.evaluate(s=>render(s),snap);await page.waitForSelector('#rank-tv-launch173');
 const root=page.locator('html'),row=page.locator('li[data-rank-id="lv123456789"]');
 assert.equal(await root.getAttribute('data-rank-layout222'),'list');assert.equal(await root.getAttribute('data-rank-density290'),'compact');assert.equal(await page.locator('[data-layout290]').count(),4);
 assert.match(await row.locator('.rank-metrics').textContent(),/同時視聴者/);assert.match(await row.locator('.rank-metrics').textContent(),/ギフト収益/);
 for(const mode of ['card:full','card:compact','list:full','list:compact']){await page.locator('[data-layout290="'+mode+'"]').click();const [layout,density]=mode.split(':');assert.equal(await root.getAttribute('data-rank-layout222'),layout);assert.equal(await root.getAttribute('data-rank-density290'),density);}
 await page.locator('[data-layout290="card:full"]').click();await page.reload();await page.waitForSelector('#rank-tv-launch173');assert.equal(await root.getAttribute('data-rank-layout222'),'card');assert.equal(await root.getAttribute('data-rank-density290'),'full');
 await page.locator('[data-layout290="list:compact"]').click();
 for(const width of [1280,390]){await page.setViewportSize({width,height:800});assert.ok(await page.locator('#rank-layout222').evaluate(e=>e.scrollWidth<=e.clientWidth+2));}
 assert.match(await page.locator('#rank-tv-launch173').getAttribute('href'),/^\/broadcast\?kind=/);
 console.log('Normal ranking redesign: compact default, four modes, persisted preference, metrics retained and TV navigation passed');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
