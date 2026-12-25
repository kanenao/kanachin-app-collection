'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),{chromium}=require('playwright');
(async()=>{
 const now=Date.now(),started=now-60000,stamp=new Date(now).toISOString(),entry={id:'lv123456',name:'ニコ試験配信者',title:'試験番組',startedAt:new Date(started).toISOString(),overallScore:42,rankChange:1,nicoConcurrentEstimate:{value:35,at:now},activeEstimate:12,activeEstimateAt:now,gift:10,advertising:20};
 const frame={status:'ok',home:true,stale:false,fetchedAt:stamp,entries:[entry]},kick={...frame,entries:[{id:'testkick',name:'Kick試験配信者',title:'Kick試験番組',startedAt:entry.startedAt,overallScore:30,viewers:100,activeUsers:10,activeWindowSeconds:600,rankChange:1}]};
 const ai={schema:1,status:'ok',publication:'human-reviewed',generatedAt:now,expiresAt:now+90000,rows:[{platform:'nico',id:entry.id,key:'nico|'+entry.id+'|'+started,startedAt:started,observedAt:now,generatedAt:now,approvedAt:now,expiresAt:now+300000,model:'test',scope:'metadata-only',title:entry.title,summary:'確認済みのAI要約',reason:'コメント観測',scores:{content:null,comments:12,interaction:null,viewers:null,change:null,support:null},coverage:['comments'],points:12,maxPoints:20}]};
 const html=fs.readFileSync('rankings/next.html','utf8'),hits=[];let allowAI=true;
 const server=http.createServer((req,res)=>{hits.push(req.url);res.setHeader('cache-control','no-store');if(req.url==='/rankings/next'){res.setHeader('content-type','text/html; charset=utf-8');return res.end(html);}const routes={'/api/home-ranking-data':{status:'ok',frames:{nico:frame,kick}},'/api/live-ai-reviewed':allowAI?ai:{status:'unavailable',rows:[]},'/api/nico-gift-news':{status:'ok',checkedAt:now,revenueRankings:[{owner:'user:123',rank:1,name:'保存累計テスト',points:1000}],adRankings:[{owner:'user:123',rank:1,name:'広告テスト',points:400,since:started}]},'/api/kick-events':{live:{status:'ok',checkedAt:now,rows:[{phase:'live',japanDomestic:true,title:'国内テストイベント',url:'https://kick.com/events/test'}]}}};if(!Object.hasOwn(routes,req.url)){res.statusCode=404;return res.end();}res.setHeader('content-type','application/json');res.end(JSON.stringify(routes[req.url]));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;try{browser=await chromium.launch({headless:true});
 const base='http://127.0.0.1:'+server.address().port,context=await browser.newContext({viewport:{width:1280,height:900}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/rankings/next');
 await page.locator('#rows li').first().waitFor();
 for(const layout of ['vertical','vertical-compact','horizontal-compact','horizontal']){
  await page.locator('#layout').selectOption(layout);
  assert.equal(await page.locator('body').getAttribute('data-layout'),layout);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 await page.getByRole('button',{name:'AI総合',exact:true}).click();
 await page.getByText('確認済みのAI要約',{exact:true}).waitFor();assert.ok(await page.locator('#aiRows').isVisible());assert.ok(!(await page.locator('#rows').isVisible()));assert.match(await page.locator('#notice').innerText(),/管理者確認済み/);
 await page.getByRole('button',{name:'AIおすすめ配信',exact:true}).click();await page.locator('#editorialRows').getByText('確認済みのAI要約',{exact:true}).waitFor();assert.ok(await page.locator('#aiEditorial').isVisible());assert.match(await page.locator('#editorialRows').innerText(),/12\/20 点/);
 await page.getByRole('button',{name:'AIニュース',exact:true}).click();await page.locator('#editorialRows').getByText('番組分析｜試験番組',{exact:true}).waitFor();assert.match(await page.locator('#editorialNote').innerText(),/AI要約/);assert.equal(await page.locator('#editorialRows a').first().getAttribute('href'),'https://live.nicovideo.jp/watch/lv123456');
 await page.getByRole('button',{name:'累計ギフト・収益',exact:true}).click();await page.getByText('保存累計テスト',{exact:true}).waitFor();assert.ok(await page.locator('#extraPanel').isVisible());assert.ok(!(await page.locator('#aiLocal').isVisible()));assert.match(await page.locator('#extraRows').innerText(),/400 円/);
 // A cumulative tab must continue refreshing the live AI sidebar.
 allowAI=false;await page.waitForTimeout(16000);await page.locator('#aiHeadlines').getByText('確認済みニュースはまだありません。',{exact:true}).waitFor();assert.ok(await page.locator('#extraPanel').isVisible());allowAI=true;
 await page.getByRole('button',{name:'Kick',exact:true}).click();await page.getByRole('button',{name:'公式イベント',exact:true}).click();await page.getByText('国内テストイベント',{exact:true}).waitFor();
 await page.getByRole('button',{name:'同時視聴',exact:true}).click();await page.locator('#rows').getByText('Kick試験配信者',{exact:true}).waitFor();assert.ok(await page.locator('#rows').isVisible());assert.ok(!(await page.locator('#extraPanel').isVisible()));
 assert.equal(await page.getByRole('button',{name:'累計ニコニ広告',exact:true}).isVisible(),false);
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'mobile horizontal overflow');
 assert.deepEqual(errors,[]);assert.ok(hits.includes('/api/live-ai-reviewed'));assert.ok(hits.includes('/api/nico-gift-news'));assert.ok(hits.includes('/api/kick-events'));
 const phone=await context.newPage(),phoneRequests=[];
 phone.setDefaultTimeout(6000);
 phone.on('pageerror',e=>errors.push(e.message));
 await phone.setViewportSize({width:390,height:844});
 const sample=Array.from({length:50},(_,i)=>({...entry,home:true,id:'lv'+(123456+i),userId:String(50+i),name:'配信者'+i,title:'番組'+i,overallScore:100-i}));
 const roster={...frame,entries:sample};
 phone.on('request',req=>{const u=new URL(req.url());phoneRequests.push(u.pathname+u.search);});
 await phone.route('**/*',route=>{
  const u=new URL(route.request().url()),path=u.pathname;

  if(path==='/rankings/next')return route.fulfill({contentType:'text/html',body:html});
  if(path==='/api/home-ranking-data')return route.fulfill({json:{status:'ok',frames:u.searchParams.get('lite')==='nico'?{nico:roster}:{kick}}});
  if(path==='/api/ranking-brief')return route.fulfill({json:{news:{status:'ok',eventNews:{standings:[{key:'202612-giftevent-test',userId:'50',period:'active',rank:2,points:100,at:now}]}}}});
  if(path==='/api/nico-gift-events')return route.fulfill({json:{status:'ok',events:[...[1,2].map(i=>({status:'pending',title:'未取得'+i,url:'https://koken.nicovideo.jp/campaign/event/pending'+i,rows:[]})),{status:'ok',title:'大会',url:'https://koken.nicovideo.jp/campaign/event/test',period:'active',fetchedAt:now,rows:sample.map((r,i)=>({userId:r.userId,name:r.name,rank:i+1,points:100-i}))}]}});
  if(path==='/api/nico-gift-news')return route.fulfill({json:{status:'ok',checkedAt:now}});
  if(path.startsWith('/assets/event-badges-335/'))return route.fulfill({path:'.'+path});
  return route.abort();
 });
 await phone.goto(base+'/rankings/next');
 await phone.locator('#rows .public-event-badge342').first().waitFor();
 assert.equal(await phone.locator('#rows>li').count(),10);
 assert.equal(await phone.locator('#rows .thumb img').count(),0);
 assert.deepEqual(phoneRequests.filter(u=>u.startsWith('/api/')).map(u=>u.split('?')[0]),['/api/home-ranking-data','/api/ranking-brief']);
 await Promise.all([phone.waitForRequest(r=>r.url().includes('/api/home-ranking-thumbnail?')),phone.locator('#rows summary').first().click()]);
 assert.deepEqual(phoneRequests.filter(u=>u.includes('/api/home-ranking-thumbnail')),['/api/home-ranking-thumbnail?service=nico&id=lv123456']);
 await phone.locator('#moreRows').click();assert.equal(await phone.locator('#rows>li').count(),20);
 await phone.locator('#search').fill('配信者43');
 assert.equal(await phone.locator('#rows .rank').getAttribute('data-pos'),'44');
 await phone.locator('#rows .star').click();await phone.locator('#search').fill('');await phone.locator('#fav').click();
 assert.equal(await phone.locator('#rows>li').count(),1);
 await phone.reload();await phone.locator('#fav').click();await phone.getByText('配信者43',{exact:true}).waitFor();
 await phone.locator('#fav').click();
 await phone.locator('[data-quick=events]').click();await phone.locator('#extraRows button').waitFor();
 assert.equal(await phone.locator('#extraRows li').count(),10);
 assert.match(await phone.locator('#extraRows summary').first().innerText(),/大会/);
 assert.equal(await phone.locator('#extraRows details[open]').count(),1);
 assert.equal(await phone.locator('#shown').innerText(),'10');
 await phone.locator('#extraRows button').click();assert.equal(await phone.locator('#extraRows li').count(),20);
 await phone.locator('[data-quick=momentum]').click();
 await phone.getByRole('button',{name:'Kick',exact:true}).click();
 await phone.getByText('Kick試験配信者',{exact:true}).waitFor();
 for(const width of [320,375,430]){
  await phone.setViewportSize({width,height:800});
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow at '+width);
 }
 assert.deepEqual(errors,[]);console.log('v23: mobile request budget, 10/50 pagination, original position, saved favorite, badges, event pages, Kick and 320-430px passed');
 await phone.route('**/api/home-ranking-data*',route=>route.fulfill({json:{status:'unavailable'}}));
 await phone.route('**/api/ranking-fallback*',route=>route.fulfill({json:{nico:{...roster,fromSnapshot:true,home:false,entries:[{id:'lv123457',name:'未集計の配信者'}]}}}));
 await phone.reload();
 await phone.locator('#rows').getByText('未集計の配信者',{exact:true}).waitFor();
 assert.equal(await phone.locator('#rows .rank').textContent(),'—');
 assert.match(await phone.locator('#notice').innerText(),/集計待ち/);
 assert.equal(await phone.locator('#rows [data-live]').count(),0);
 assert.deepEqual(errors,[]);
 await phone.close();
 allowAI=false;const fallback=await context.newPage();await fallback.goto(base+'/rankings/next');await fallback.getByRole('button',{name:'AI総合',exact:true}).click();await fallback.locator('#aiHeadlines p').first().waitFor();await fallback.locator('#rows').getByText('ニコ試験配信者',{exact:true}).waitFor();assert.match(await fallback.locator('#notice').innerText(),/従来の総合勢い/);assert.ok(!(await fallback.locator('#aiLocal').isVisible()));await fallback.getByRole('button',{name:'AIニュース',exact:true}).click();assert.match(await fallback.locator('#editorialRows').innerText(),/確認済みAI分析を取得できていません/);await context.close();
 console.log('Next ranking browser: approved AI, fallback, separate cumulative and event tabs, mobile overflow, and no JS errors passed');
 // Run the longer independent suites after the time-limited lite-page fixtures.
 await require('./gift-usage-browser-338.cjs')(browser);
 await require('./nico-award-369.cjs')(browser);
 await require('./nico-program-type-362.cjs')(browser);
 await require('./right-rail-354.cjs')(browser);
 await require('./site-watch-347.cjs')(browser);
 await require('./live-reporter-auto-browser-330.cjs')(browser);
 await require('./v23-ui-check.cjs')(browser);
 await require('./thumb-history-browser-324.cjs')(browser);
 await require('./v23-seasonal.cjs')(browser);
 await require('./ranking-admin-browser-313.cjs')(browser);
 await require('./admin-unification-browser-322.cjs')(browser);
 await require('./emergency-browser-316.cjs')(browser);
 await require('./nico-event-banners-browser-317.cjs')(browser);
 await require('./kick-command-browser-319.cjs')(browser);
 await require('./admin-budget-browser-314.cjs')(browser);
 await require('./creator-page-292.cjs')(browser);
 await require('./creator-reference-294.cjs')(browser);
 await require('./nico-achievements-browser-321.cjs')(browser);
 await require('./v23-summon.cjs')(browser);
 await require('./ranking-badges-192.cjs')(browser);
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
