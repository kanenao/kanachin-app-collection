'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const html=fs.readFileSync('/tmp/safe-gift-home184.html','utf8');
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const now=Date.now(),at=new Date(now).toISOString(),startedAt=new Date(now-3600000).toISOString();
  const n={id:'lv123456789',rank:1,title:'Nico fixture',name:'Nico fixture',startedAt,visitors:1000,comments:2000,active10m:50,activeEstimate:60,advertising:100,gift:1000,momentumScore:3000,programKind:'user',userId:'123',nicoGiftIncomeEstimate:{points:1000,jpy:400},nicoConcurrentEstimate:{low:20,value:30,high:50,at:now,seconds:180,model:'arrival-cohort-survival-v3',initial:false},recentRankHistory:[]};
  const k={id:'kickfixture',rank:1,title:'Kick fixture',name:'Kick fixture',startedAt,viewers:100,receivedComments:20,activeUsers:10,momentumScore:3000,recentRankHistory:[]};
  const snapshot={server:'LIVE Ranking Server',mode:'hybrid-v0.5.100',status:'OK',updatedAt:at,niconico:[n],kick:[k],niconicoFetchedAt:at,kickFetchedAt:at,niconicoStale:false,kickStale:false,niconicoScoreMetrics:['visitors','comments','active10m','advertising','gift'],kickScoreMetrics:['viewers','receivedComments','activeUsers'],jobs:{},errors:{}};
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.pathname==='/dashboard')return route.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/rankings/compact')return route.fulfill({contentType:'application/json',body:JSON.stringify(snapshot)});if(u.pathname==='/api/nico-gift-news')return route.fulfill({contentType:'application/json',body:JSON.stringify({status:'ok',observed:0,rows:[],events:[],rankings:[],types:{},coverage:{},complete:false})});return route.fulfill({contentType:'application/json',body:'{}'});});
  await page.goto('https://ranking.test/dashboard');
  await page.evaluate(s=>{render(s);},snapshot);
  assert.equal(await page.locator('li[data-rank-id="lv123456789"]').count(),1);
  assert.equal(await page.locator('li[data-rank-id="kickfixture"]').count(),1);
  const row=page.locator('li[data-rank-id="lv123456789"]'),main=row.locator('.rank-metrics'),detail=row.locator('.nico-detail210');
  for(const [label,value] of [['同時視聴者（推定）','約30人'],['アクティブ（独自推定）','約60人'],['ギフト収益（試算）','約400円']]){const actual=await main.textContent();assert.ok(actual.includes(label),`Missing Nico metric label ${label}; actual: ${actual}`);assert.ok(actual.includes(value),`Missing Nico metric value ${value} for ${label}; actual: ${actual}`);}
  assert.ok(!(await main.textContent()).includes('アクティブ（10分）'));
  assert.equal(await detail.evaluate(d=>d.open),false);await detail.locator('summary').click();assert.equal(await detail.evaluate(d=>d.open),true);assert.match(await detail.textContent(),/50人/);
  assert.equal(await row.locator('.nico-extra-metrics203').count(),0);assert.equal(await page.locator('li[data-rank-id="kickfixture"] .nico-detail210').count(),0);
  const opts=await page.locator('[aria-label="ニコニコ生放送の並び順"] option').allTextContents();for(const expected of ['同時視聴者（推定）順','アクティブ（独自推定）順','ギフト収益（試算）順']){assert.ok(opts.includes(expected),`Missing Nico sort option ${expected}; actual options: ${JSON.stringify(opts)}`);}
  await page.evaluate(n=>{if(sorted([{...n,id:'missing',nicoConcurrentEstimate:null},{...n,id:'low',nicoConcurrentEstimate:{...n.nicoConcurrentEstimate,low:1,value:2,high:3}},{...n,id:'high',nicoConcurrentEstimate:{...n.nicoConcurrentEstimate,low:5,value:8,high:10}}],'nicoConcurrentEstimate').map(r=>r.id).join()!=='high,low,missing')throw Error('estimated sorting');},n);
  // Validity rules shared by card display and sorting: never display old or malformed observations as live.
  const cases=[['fresh',n.nicoConcurrentEstimate,'約30人'],['missing',null,'集計待ち'],['no timestamp',{low:20,value:30,high:50},'集計待ち'],['expired',{...n.nicoConcurrentEstimate,at:now-180001},'集計待ち'],['future',{...n.nicoConcurrentEstimate,at:now+120000},'集計待ち'],['inverted',{...n.nicoConcurrentEstimate,low:40},'集計待ち'],['zero',{...n.nicoConcurrentEstimate,low:0,value:0,high:0},'約0人'],['initial',{...n.nicoConcurrentEstimate,initial:true},'約30人']];
  for(const [label,cv,expected] of cases){
   const v=await page.evaluate(({n,cv})=>{const r={...n,nicoConcurrentEstimate:cv};return {display:metric(r,'nicoConcurrentEstimate').textContent,sort:sortValue(r,'nicoConcurrentEstimate')};},{n,cv});
   assert.ok(v.display.includes(expected),label+': '+v.display);
   assert.equal(v.sort,expected==='集計待ち'?null:cv.value,label+' sort validity');
   if(label==='initial')assert.match(v.display,/暫定/);
  }
  await page.evaluate(s=>render(s),{...snapshot,niconico:[{...n,nicoConcurrentEstimate:{...n.nicoConcurrentEstimate,at:now-180001}}]});
  assert.match(await main.locator('.nico-viewers210').textContent(),/集計待ち/);
  await page.evaluate(s=>render(s),snapshot);
  assert.match(await main.locator('.nico-viewers210').textContent(),/約30人/);
  const metric=await page.evaluate(r=>metric(r,'active10m').textContent,n);
  assert.match(metric,/50人/);assert.match(metric,/アクティブ（10分）/);const partial=await page.evaluate(r=>metric({...r,active10m:null,activeRecent:12,activityRecentSeconds:90},'active10m').textContent,n);assert.match(partial,/12人\/90秒/);
  await page.evaluate(s=>render(s),{...snapshot,niconico:[{...n,active10m:null,activeEstimate:70}]});
  assert.equal(await page.locator('li[data-rank-id="lv123456789"]').count(),1);
  assert.equal(await detail.evaluate(d=>d.open),true);assert.match(await main.textContent(),/約70人/);assert.match(await detail.textContent(),/取得中/);await detail.locator('summary').click();assert.equal(await detail.evaluate(d=>d.open),false);
  await page.evaluate(s=>render(s),{...snapshot,niconico:[{...n,nicoGiftEnabled:false,nicoAdvertisingEnabled:false,activeEstimateInitial:true,nicoConcurrentEstimate:{...n.nicoConcurrentEstimate,initial:true}}]});
  const labels=await page.evaluate(()=>['advertising','gift','nicoGiftIncomeEstimate'].map(k=>labels[k]));for(const label of labels){const node=main.locator(':scope > div').filter({has:page.getByText(label,{exact:true})});assert.equal(await node.count(),1,label);assert.equal(await node.locator('dd').textContent(),'－');}
  assert.match(await main.textContent(),/暫定/);
  const gift=row.locator('.nico-gift-details215');assert.equal(await gift.count(),0,'Gift OFF must not show details');
  const received={...n,nicoGiftEnabled:true,nicoGiftDetails:{observedCount:3,observedPoints:1200,recent10mPoints:200,source:'official-history',status:'observed',types:[{name:'テストギフト',itemId:'x',count:3,points:1200}],recent:[{name:'テストギフト',point:200,at:now}]},nicoGiftOfficialTotal:{point:1500,status:'observed'},nicoGiftSoldCounts:{totalCount:4,typeCount:1,items:[{name:'テストギフト',count:4,catalogPoint:300}]}};
  await page.evaluate(s=>render(s),{...snapshot,niconico:[received]});const master=row.locator('.gn-gift-master228');assert.equal(await master.evaluate(d=>d.open),false);await master.locator(':scope > summary').click();assert.equal(await master.evaluate(d=>d.open),true);assert.equal(await gift.evaluate(d=>d.open),true);assert.match(await gift.textContent(),/1,500 pt/);assert.match(await gift.textContent(),/1,200 pt/);const group=gift.locator('.nico-inventory223');assert.ok(await group.isVisible());assert.match(await group.textContent(),/テストギフト/);assert.match(await group.textContent(),/×4個/);assert.equal(await gift.locator('.nico-panel-content215 > .nico-mini-grid215').count(),0);
  await page.evaluate(s=>render(s),{...snapshot,niconico:[received]});assert.equal(await master.evaluate(d=>d.open),true);assert.equal(await gift.evaluate(d=>d.open),true);assert.ok(await group.isVisible());await master.locator(':scope > summary').click();assert.equal(await master.evaluate(d=>d.open),false);assert.equal(await group.isVisible(),false);await page.evaluate(s=>render(s),{...snapshot,niconico:[received]});assert.equal(await master.evaluate(d=>d.open),false);await master.locator(':scope > summary').click();assert.ok(await group.isVisible());
  await detail.locator('summary').click();assert.ok(await detail.getByText('視聴・アクティブ',{exact:true}).isVisible());assert.ok(await detail.getByText('広告・ギフト設定と収益',{exact:true}).isVisible());
  for(const width of [1280,390]){await page.setViewportSize({width,height:800});assert.ok(await gift.evaluate(d=>d.scrollWidth<=d.clientWidth+2));}
  const manyItems=Array.from({length:8},(_,i)=>({itemId:'type'+i,name:'ギフト '+i+' 長い名称テスト',count:i+1,catalogPoint:100}));
  const many={...received,nicoGiftSoldCounts:{totalCount:36,typeCount:8,items:manyItems},nicoGiftDetails:{...received.nicoGiftDetails,types:[],megaphones:[]}};
  await page.evaluate(s=>render(s),{...snapshot,niconico:[many]});
  assert.equal(await group.locator('[role=listitem]').count(),8);
  assert.match(await gift.locator('.nico-inventory-label223').textContent(),/8種類.*36個/);
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:800});
   const geometry=await group.evaluate(e=>({height:e.clientHeight,width:e.clientWidth,scrollWidth:e.scrollWidth,scrollHeight:e.scrollHeight,rows:[...e.children].map(n=>({height:n.getBoundingClientRect().height,top:n.getBoundingClientRect().top,left:n.getBoundingClientRect().left})),columns:getComputedStyle(e).gridTemplateColumns.split(' ').length}));
   assert.ok(geometry.height>0,JSON.stringify(geometry));assert.ok(geometry.scrollWidth<=geometry.width+2,JSON.stringify(geometry));assert.ok(geometry.rows.every(r=>r.height>=50));
   assert.equal(geometry.rows.length,8);
   if(width===390){assert.equal(geometry.columns,1);assert.ok(geometry.height<=322,JSON.stringify(geometry));assert.ok(geometry.scrollHeight>geometry.height,JSON.stringify(geometry));}
   else if(html.includes('rank-density284')){assert.ok(geometry.height<=180,JSON.stringify(geometry));assert.ok(geometry.scrollHeight>=geometry.height,JSON.stringify(geometry));}else{assert.ok(geometry.columns>=2,JSON.stringify(geometry));assert.ok(geometry.height<200,JSON.stringify(geometry));assert.ok(geometry.scrollHeight<=geometry.height+2,JSON.stringify(geometry));}
   const reachable=await group.evaluate(e=>{e.scrollTop=e.scrollHeight;const last=e.lastElementChild.getBoundingClientRect(),box=e.getBoundingClientRect();const visible=last.bottom<=box.bottom+2&&last.top>=box.top-2;e.scrollTop=0;return visible;});
   assert.ok(reachable,'Last gift must be reachable at '+width+'px');
  }
  await page.setViewportSize({width:1440,height:800});
  await page.evaluate(()=>document.querySelector('[data-layout222=list]').click());
  assert.ok(await group.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length>=2),'wide list inventory should be multi-column');
  await page.evaluate(()=>document.querySelector('[data-layout222=card]').click());
  const liveRow={...received,nicoRealtimeState:{visitors:{status:'live',ageSeconds:2,source:'公式リアルタイム統計'},comments:{status:'fresh',ageSeconds:10,source:'公式一覧'},gift:{status:'cached',ageSeconds:80,source:'公式ギフト累計API'},advertising:{status:'missing',ageSeconds:null,source:'未取得'}}};await page.evaluate(s=>render(s),{...snapshot,niconico:[liveRow]});assert.match(await main.locator('.nico-fresh216[data-status="live"]').textContent(),/LIVE・2秒前/);assert.match(await main.locator('.nico-fresh216[data-status="cached"]').textContent(),/更新待ち・80秒前/);
  const kr=page.locator('li[data-rank-id="kickfixture"]');assert.equal(await kr.locator('.kick-metric-group217').count(),3);assert.equal(await kr.locator('.kick-detail217').count(),1);
  const liveKick={...k,kickRevenueEstimate:{totalJpy:822,subJpy:null,kicksJpy:822,partial:true,rate:159.44,rateDate:'2026-11-29'},kickKppEstimate:{status:'estimated',jpy:1200,observedSeconds:600},kickRealtime217:{metrics:{viewers:{value:100,status:'fresh',ageSeconds:2,source:'Kick公式API'},receivedComments:{value:12,status:'fresh',ageSeconds:1,seconds:30,source:'公式Webhook受信分',receivedOnly:true},activeUsers:{value:30,status:'partial',ageSeconds:1,seconds:50,partial:true,source:'公式Webhook受信分',receivedOnly:true},revenue:{value:1500,status:'fresh',ageSeconds:1,source:'受信分',seconds:86400}}}};
  await page.evaluate(s=>render(s),{...snapshot,niconico:[liveRow],kick:[liveKick]});assert.match(await kr.locator('.kick-metric-group217').first().textContent(),/12件/);assert.match(await kr.locator('.kick-metric-group217').first().textContent(),/50秒分/);assert.match(await kr.locator('.kick-metric-group217').last().textContent(),/1,500円/);const kd=kr.locator('.kick-detail217'),rv=kr.locator('.kick-revenue-162');assert.equal(await kd.evaluate(d=>d.open),false);assert.equal(await rv.count(),1);assert.ok(await rv.isVisible());assert.match(await rv.textContent(),/¥822/);assert.match(await rv.textContent(),/¥1,200/);assert.match(await rv.textContent(),/未取得/);assert.equal(await kd.locator('.kick-revenue-162').count(),0);await kd.locator('summary').click();assert.equal(await kd.evaluate(d=>d.open),true);await page.evaluate(s=>render(s),{...snapshot,niconico:[liveRow],kick:[liveKick]});assert.equal(await kd.evaluate(d=>d.open),true);assert.equal(await rv.count(),1);await kd.locator('summary').click();assert.ok(await rv.isVisible());
  for(const width of [1280,390]){await page.setViewportSize({width,height:800});assert.ok(await kr.locator('.kick-metrics217').evaluate(d=>d.scrollWidth<=d.clientWidth+2));}
  const controls=page.locator('#rank-layout222');assert.equal(await controls.count(),1);
  const fourModes=await controls.locator('[data-layout290]').count();
  const list=controls.locator(fourModes?'[data-layout290="list:full"]':'[data-layout222=list]'),card=controls.locator(fourModes?'[data-layout290="card:full"]':'[data-layout222=card]');
  if(fourModes){assert.equal(fourModes,4);assert.ok(await list.isVisible());assert.ok(await card.isVisible());}
  await page.setViewportSize({width:1440,height:800});await list.click();assert.equal(await list.getAttribute('aria-pressed'),'true');assert.equal(await page.evaluate(()=>document.documentElement.dataset.rankLayout222),'list');assert.equal(await row.count(),1);assert.equal(await kr.count(),1);assert.ok(await rv.isVisible());
  await page.reload();await list.waitFor();assert.equal(await list.getAttribute('aria-pressed'),'true','remember selected layout');if(fourModes)assert.equal(await page.evaluate(()=>document.documentElement.dataset.rankDensity290),'full');
  await card.click();assert.equal(await card.getAttribute('aria-pressed'),'true');assert.equal(await page.evaluate(()=>document.documentElement.dataset.rankLayout222),'card');
  assert.equal(await page.locator('#gift-news-global180').count(),1);assert.equal(await page.locator('#nico-gift-details-168').count(),1);
  assert.deepEqual(errors,[]);
  console.log('Populated dashboard: both platform rows, measured and missing activity, repeated rendering passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
