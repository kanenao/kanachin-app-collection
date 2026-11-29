'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const html=fs.readFileSync('/tmp/safe-gift-home184.html','utf8');
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const now=Date.now(),at=new Date(now).toISOString(),startedAt=new Date(now-3600000).toISOString();
  const n={id:'lv123456789',rank:1,title:'Nico fixture',name:'Nico fixture',startedAt,visitors:1000,comments:2000,active10m:50,activeEstimate:60,advertising:100,gift:1000,momentumScore:3000,programKind:'user',userId:'123',nicoGiftIncomeEstimate:{points:1000,jpy:400},nicoConcurrentEstimate:{low:20,value:30,high:50},recentRankHistory:[]};
  const k={id:'kickfixture',rank:1,title:'Kick fixture',name:'Kick fixture',startedAt,viewers:100,receivedComments:20,activeUsers:10,momentumScore:3000,recentRankHistory:[]};
  const snapshot={server:'LIVE Ranking Server',mode:'hybrid-v0.5.94',status:'OK',updatedAt:at,niconico:[n],kick:[k],niconicoFetchedAt:at,kickFetchedAt:at,niconicoStale:false,kickStale:false,niconicoScoreMetrics:['visitors','comments','active10m','advertising','gift'],kickScoreMetrics:['viewers','receivedComments','activeUsers'],jobs:{},errors:{}};
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.pathname==='/dashboard')return route.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/rankings/compact')return route.fulfill({contentType:'application/json',body:JSON.stringify(snapshot)});if(u.pathname==='/api/nico-gift-news')return route.fulfill({contentType:'application/json',body:JSON.stringify({status:'ok',observed:0,rows:[],events:[],rankings:[],types:{},coverage:{},complete:false})});return route.fulfill({contentType:'application/json',body:'{}'});});
  await page.goto('https://ranking.test/dashboard');
  await page.evaluate(s=>{render(s);},snapshot);
  assert.equal(await page.locator('li[data-rank-id="lv123456789"]').count(),1);
  assert.equal(await page.locator('li[data-rank-id="kickfixture"]').count(),1);
  const row=page.locator('li[data-rank-id="lv123456789"]'),main=row.locator('.rank-metrics'),detail=row.locator('.nico-detail210');
  for(const [label,value] of [['同時視聴者（推定）','約30人'],['アクティブ（独自推定）','約60人'],['ギフト収益（試算）','約400円']]){assert.ok((await main.textContent()).includes(label));assert.ok((await main.textContent()).includes(value));}
  assert.ok(!(await main.textContent()).includes('アクティブ（10分）'));
  assert.equal(await detail.evaluate(d=>d.open),false);await detail.locator('summary').click();assert.equal(await detail.evaluate(d=>d.open),true);assert.match(await detail.textContent(),/50人/);
  assert.equal(await row.locator('.nico-extra-metrics203').count(),0);assert.equal(await page.locator('li[data-rank-id="kickfixture"] .nico-detail210').count(),0);
  const opts=await page.locator('[aria-label="ニコニコ生放送の並び順"] option').allTextContents();assert.ok(opts.includes('同時視聴者（推定）順'));assert.ok(opts.includes('アクティブ（独自推定）順'));assert.ok(opts.includes('ギフト収益（試算）順'));
  await page.evaluate(n=>{if(sorted([{...n,id:'missing',nicoConcurrentEstimate:null},{...n,id:'low',nicoConcurrentEstimate:{value:2}},{...n,id:'high',nicoConcurrentEstimate:{value:8}}],'nicoConcurrentEstimate').map(r=>r.id).join()!=='high,low,missing')throw Error('estimated sorting');},n);
  const metric=await page.evaluate(r=>metric(r,'active10m').textContent,n);
  assert.match(metric,/50人/);assert.match(metric,/アクティブ（10分）/);const partial=await page.evaluate(r=>metric({...r,active10m:null,activeRecent:12,activityRecentSeconds:90},'active10m').textContent,n);assert.match(partial,/12人\/90秒/);
  await page.evaluate(s=>render(s),{...snapshot,niconico:[{...n,active10m:null,activeEstimate:70}]});
  assert.equal(await page.locator('li[data-rank-id="lv123456789"]').count(),1);
  assert.equal(await detail.evaluate(d=>d.open),true);assert.match(await main.textContent(),/約70人/);assert.match(await detail.textContent(),/取得中/);await detail.locator('summary').click();assert.equal(await detail.evaluate(d=>d.open),false);
  await page.evaluate(s=>render(s),{...snapshot,niconico:[{...n,nicoGiftEnabled:false,nicoAdvertisingEnabled:false,activeEstimateInitial:true,nicoConcurrentEstimate:{...n.nicoConcurrentEstimate,initial:true}}]});
  const labels=await page.evaluate(()=>['advertising','gift','nicoGiftIncomeEstimate'].map(k=>labels[k]));for(const label of labels){const node=main.locator(':scope > div').filter({has:page.getByText(label,{exact:true})});assert.equal(await node.count(),1,label);assert.equal(await node.locator('dd').textContent(),'－');}
  assert.match(await main.textContent(),/暫定/);
  const gift=row.locator('.nico-gift-details215');assert.match(await gift.locator('summary').first().textContent(),/－（ギフトOFF）/);await gift.locator('summary').first().click();assert.match(await gift.textContent(),/ギフト収益（試算）：－/);
  const received={...n,nicoGiftEnabled:true,nicoGiftDetails:{observedCount:3,observedPoints:1200,recent10mPoints:200,source:'official-history',status:'observed',types:[{name:'テストギフト',itemId:'x',count:3,points:1200}],recent:[{name:'テストギフト',point:200,at:now}]},nicoGiftOfficialTotal:{point:1500,status:'observed'},nicoGiftSoldCounts:{totalCount:4,typeCount:1,items:[{name:'テストギフト',count:4,catalogPoint:300}]}};
  await page.evaluate(s=>render(s),{...snapshot,niconico:[received]});assert.equal(await gift.evaluate(d=>d.open),true);assert.match(await gift.textContent(),/1,500 pt/);assert.match(await gift.textContent(),/1,200 pt/);const group=gift.locator('.nico-gift-group215').filter({has:page.getByText('種類別・取得ギフト（1件）',{exact:true})});await group.locator('summary').click();assert.equal(await group.evaluate(d=>d.open),true);
  await page.evaluate(s=>render(s),{...snapshot,niconico:[received]});assert.equal(await gift.evaluate(d=>d.open),true);assert.equal(await group.evaluate(d=>d.open),true);
  await detail.locator('summary').click();assert.ok(await detail.getByText('視聴・アクティブ',{exact:true}).isVisible());assert.ok(await detail.getByText('広告・ギフト設定と収益',{exact:true}).isVisible());
  for(const width of [1280,390]){await page.setViewportSize({width,height:800});assert.ok(await gift.evaluate(d=>d.scrollWidth<=d.clientWidth+2));}
  const liveRow={...received,nicoRealtimeState:{visitors:{status:'live',ageSeconds:2,source:'公式リアルタイム統計'},comments:{status:'fresh',ageSeconds:10,source:'公式一覧'},gift:{status:'cached',ageSeconds:80,source:'公式ギフト累計API'},advertising:{status:'missing',ageSeconds:null,source:'未取得'}}};await page.evaluate(s=>render(s),{...snapshot,niconico:[liveRow]});assert.match(await main.locator('.nico-fresh216[data-status="live"]').textContent(),/LIVE・2秒前/);assert.match(await main.locator('.nico-fresh216[data-status="cached"]').textContent(),/更新待ち・80秒前/);
  const kr=page.locator('li[data-rank-id="kickfixture"]');assert.equal(await kr.locator('.kick-metric-group217').count(),0);assert.equal(await kr.locator('.rank-metrics.kick-compact218').count(),1);assert.equal(await kr.locator('.kick-detail217').count(),1);
  const liveKick={...k,kickRealtime217:{metrics:{viewers:{value:100,status:'fresh',ageSeconds:2,source:'Kick公式API'},receivedComments:{value:12,status:'fresh',ageSeconds:1,seconds:30,source:'公式Webhook受信分',receivedOnly:true},activeUsers:{value:30,status:'partial',ageSeconds:1,seconds:50,partial:true,source:'公式Webhook受信分',receivedOnly:true},revenue:{value:1500,status:'fresh',ageSeconds:1,source:'受信分',seconds:86400}}}};
  await page.evaluate(s=>render(s),{...snapshot,niconico:[liveRow],kick:[liveKick]});assert.match(await kr.locator('.rank-metrics').textContent(),/12件/);assert.match(await kr.locator('.rank-metrics').textContent(),/50秒分/);assert.match(await kr.locator('.rank-metrics').textContent(),/1,500円/);assert.equal(await kr.locator('.rank-metrics > [data-metric="receivedComments"]').count(),1);
  const check=await page.evaluate(()=>{const now=Date.now(),m={value:1,status:'fresh',at:now-4000,maxAgeSeconds:15,source:'Kick公式API'};return [kickFreshText218(m,now),kickFreshText218({...m,source:'公式Webhook受信分',receivedOnly:true,lastEventAt:now-2000},now),kickFreshText218(m,now+20000),kickFreshText218({...m,status:'partial',partial:true},now)];});assert.deepEqual(check,[{label:'最新',status:'fresh',age:4},{label:'LIVE',status:'live',age:2},{label:'更新待ち',status:'cached',age:24},{label:'一部・参考',status:'partial',age:4}]);
  const tick=await page.evaluate(()=>{const now=Date.now(),node=document.querySelector('li[data-rank-id="kickfixture"] [data-metric="viewers"] .kick-fresh218');node.kickSample218={value:100,status:'fresh',at:now-4000,maxAgeSeconds:15,source:'Kick公式API'};kickFreshPaint218(node,now);const a=node.textContent;kickFreshPaint218(node,now+1000);return [a,node.textContent];});assert.deepEqual(tick,['最新・4秒前','最新・5秒前']);
  const kd=kr.locator('.kick-detail217');await kd.locator('summary').click();assert.equal(await kd.evaluate(d=>d.open),true);await page.evaluate(s=>render(s),{...snapshot,niconico:[liveRow],kick:[liveKick]});assert.equal(await kd.evaluate(d=>d.open),true);
  for(const width of [1280,390]){await page.setViewportSize({width,height:800});assert.ok(await kr.locator('.kick-compact218').evaluate(d=>d.scrollWidth<=d.clientWidth+2));}
  assert.deepEqual(errors,[]);
  console.log('Populated dashboard: both platform rows, measured and missing activity, repeated rendering passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
