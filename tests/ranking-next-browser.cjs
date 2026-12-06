'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),{chromium}=require('playwright');
(async()=>{
 const now=Date.now(),started=now-60000,stamp=new Date(now).toISOString(),entry={id:'lv123456',name:'ニコ試験配信者',title:'試験番組',startedAt:new Date(started).toISOString(),overallScore:42,rank:1,previousRank:2,rankChange:1,nicoConcurrentEstimate:{value:35,at:now},activeEstimate:12,activeEstimateAt:now,gift:10,advertising:20};
 const frame={status:'ok',home:true,stale:false,fetchedAt:stamp,entries:[entry,{...entry,id:'lv123457',name:'第二試験配信者',title:'第二試験番組',overallScore:21,rank:2,previousRank:1,rankChange:-1}]},kick={...frame,entries:[{id:'testkick',name:'Kick試験配信者',title:'Kick試験番組',startedAt:entry.startedAt,overallScore:30,rank:1,previousRank:2,viewers:100,activeUsers:10,activeWindowSeconds:600,rankChange:1}]};
 const ai={schema:1,status:'ok',publication:'human-reviewed',generatedAt:now,expiresAt:now+90000,rows:[{platform:'nico',id:entry.id,key:'nico|'+entry.id+'|'+started,startedAt:started,observedAt:now,generatedAt:now,approvedAt:now,expiresAt:now+300000,model:'test',scope:'metadata-only',title:entry.title,summary:'確認済みのAI要約',reason:'コメント観測',scores:{content:null,comments:12,interaction:null,viewers:null,change:null,support:null},coverage:['comments'],points:12,maxPoints:20},{platform:'nico',id:'lv123457',key:'nico|lv123457|'+started,startedAt:started,observedAt:now,generatedAt:now,approvedAt:now,expiresAt:now+300000,model:'test',scope:'metadata-only',title:'第二試験番組',summary:'第二試験のAI要約',reason:'コメント観測',scores:{content:null,comments:8,interaction:null,viewers:null,change:null,support:null},coverage:['comments'],points:8,maxPoints:20}]};
 const html=fs.readFileSync('rankings/next.html','utf8'),hits=[];let allowAI=true;
 const server=http.createServer((req,res)=>{hits.push(req.url);res.setHeader('cache-control','no-store');if(req.url==='/rankings/next'){res.setHeader('content-type','text/html; charset=utf-8');return res.end(html);}const routes={'/api/home-ranking-data':{status:'ok',frames:{nico:frame,kick}},'/api/live-ai-reviewed':allowAI?ai:{status:'unavailable',rows:[]},'/api/nico-gift-news':{status:'ok',checkedAt:now,rows:[{id:entry.id,name:'ニコ速報配信者'}],events:[{id:entry.id,key:'gift-fixture',point:50,at:now,name:'ギフト',status:'observed'}],revenueRankings:[{owner:'user:123',rank:1,name:'保存累計テスト',points:1000}],adRankings:[{owner:'user:123',rank:1,name:'広告テスト',points:400,since:started}]},'/api/kick-gift-news':{status:'ok',events:[{id:'kick-fixture',slug:'testkick',channelId:'123',at:now,amount:1,kind:'kicks',yen:2}]},'/api/kick-events':{live:{status:'ok',checkedAt:now,rows:[{phase:'live',japanDomestic:true,title:'国内テストイベント',url:'https://kick.com/events/test'}]}}};if(!Object.hasOwn(routes,req.url)){res.statusCode=404;return res.end();}res.setHeader('content-type','application/json');res.end(JSON.stringify(routes[req.url]));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;try{browser=await chromium.launch({headless:true});const base='http://127.0.0.1:'+server.address().port,context=await browser.newContext({viewport:{width:1280,height:900}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/rankings/next');
 await page.getByText('確認済みのAI要約',{exact:true}).waitFor();assert.ok(await page.locator('#aiRows').isVisible());assert.ok(!(await page.locator('#rows').isVisible()));assert.match(await page.locator('#notice').innerText(),/管理者確認済み/);
 assert.equal(await page.locator('#news .movement-card').count(),2);assert.equal(await page.locator('#news .movement-rank').first().innerText(),'2位 → 1位');assert.equal(await page.locator('#news .movement-value').first().innerText(),'42 pt');assert.equal(await page.locator('#news .movement-value').last().innerText(),'21 pt');
 // Search must preserve the original AI rank, and favorites survive a reload.
 await page.locator('#discoveryQuery').fill('第二試験');
 assert.equal(await page.locator('#aiRows li').count(),1);
 assert.equal(await page.locator('#aiRows .rank').innerText(),'2');
 await page.locator('#aiRows button.favorite').click();
 assert.equal(await page.locator('#aiRows button.favorite').getAttribute('aria-pressed'),'true');
 await page.locator('#discoveryClear').click();
 await page.locator('#favoritesOnly').check();
 assert.equal(await page.locator('#aiRows li').count(),1);
 assert.equal(await page.locator('#aiRows .rank').innerText(),'2');
 await page.reload();await page.locator('#aiRows').getByText('第二試験のAI要約',{exact:true}).waitFor();
 await page.locator('#favoritesOnly').check();
 assert.equal(await page.locator('#aiRows li').count(),1);
 assert.equal(await page.locator('#aiRows .rank').innerText(),'2');
 await page.locator('#aiRows button.favorite').click();
 assert.equal(await page.locator('#aiRows li').count(),0);
 await page.locator('#discoveryClear').click();
 await page.getByRole('button',{name:'AIおすすめ配信',exact:true}).click();await page.locator('#editorialRows').getByText('確認済みのAI要約',{exact:true}).waitFor();assert.ok(await page.locator('#aiEditorial').isVisible());assert.match(await page.locator('#editorialRows').innerText(),/12\/20 点/);
 await page.getByRole('button',{name:'AIニュース',exact:true}).click();await page.locator('#editorialRows').getByText('番組分析｜試験番組',{exact:true}).waitFor();assert.match(await page.locator('#editorialNote').innerText(),/AI要約/);assert.equal(await page.locator('#editorialRows a').first().getAttribute('href'),'https://live.nicovideo.jp/watch/lv123456');
 await page.getByRole('button',{name:'累計ギフト・収益',exact:true}).click();await page.getByText('保存累計テスト',{exact:true}).waitFor();assert.ok(await page.locator('#extraPanel').isVisible());assert.ok(!(await page.locator('#aiLocal').isVisible()));assert.match(await page.locator('#extraRows').innerText(),/400 円/);assert.equal(await page.locator('#extraRows .tv-value').first().innerText(),'1,000 pt');await page.locator('#bulletinLanes').getByText('ニコ速報配信者',{exact:true}).waitFor();await page.locator('#bulletinPause').click();assert.equal(await page.locator('#bulletinPause').innerText(),'再開');await page.locator('#bulletinPause').click();
 // A cumulative tab must continue refreshing the live AI sidebar.
 allowAI=false;await page.waitForTimeout(16000);await page.locator('#aiHeadlines').getByText('確認済みニュースはまだありません。',{exact:true}).waitFor();assert.ok(await page.locator('#extraPanel').isVisible());allowAI=true;
 await page.getByRole('button',{name:'Kick',exact:true}).click();await page.getByRole('button',{name:'公式イベント',exact:true}).click();await page.locator('#extraRows').getByText('国内テストイベント',{exact:true}).waitFor();assert.ok(await page.locator('#extraRows .event-list').isVisible());await page.locator('#bulletinLanes').getByText('testkick',{exact:true}).waitFor();
 await page.getByRole('button',{name:'同時視聴',exact:true}).click();await page.locator('#rows').getByText('Kick試験配信者',{exact:true}).waitFor();assert.ok(await page.locator('#rows').isVisible());assert.ok(!(await page.locator('#extraPanel').isVisible()));
 assert.equal(await page.getByRole('button',{name:'累計ニコニ広告',exact:true}).isVisible(),false);assert.equal(await page.locator('#news .movement-value').innerText(),'30 pt');
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'mobile horizontal overflow');
 assert.deepEqual(errors,[]);assert.ok(hits.includes('/api/live-ai-reviewed'));assert.ok(hits.includes('/api/nico-gift-news'));assert.ok(hits.includes('/api/kick-events'));
 allowAI=false;const fallback=await context.newPage();await fallback.goto(base+'/rankings/next');await fallback.locator('#rows').getByText('ニコ試験配信者',{exact:true}).waitFor();assert.match(await fallback.locator('#notice').innerText(),/従来の総合勢い/);assert.ok(!(await fallback.locator('#aiLocal').isVisible()));await fallback.getByRole('button',{name:'AIニュース',exact:true}).click();assert.match(await fallback.locator('#editorialRows').innerText(),/確認済みAI分析を取得できていません/);await context.close();
 console.log('Next ranking browser: approved AI, fallback, separate cumulative and event tabs, mobile overflow, and no JS errors passed');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
