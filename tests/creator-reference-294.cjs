'use strict';
const fs=require('fs'),assert=require('assert/strict');
module.exports=async function testCreatorTabs294(browser){
 await import('./creator-insights-294.mjs');
 const html=fs.readFileSync('rankings/creator.html','utf8'),now=Date.now(),start=now-360000;
 const day=at=>new Date(at+9*3600000).toISOString().slice(0,10);
 for(const width of [1480,390,320])for(const platform of ['kick','nico']){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));
  const kick=platform==='kick',id=kick?'u42':'u123',program=kick?'slug':'lv123456',slug=kick?'slug':'',official=kick?'https://kick.com/slug':'https://www.nicovideo.jp/user/123';
  const record={platform,creator:id,program,slug,name:kick?'Kick配信者':'ニコ配信者',title:'最近観測した番組',startedAt:start,firstSeen:now-60000,lastSeen:now-1000,samples:2,bestRank:2,lastRank:3,metrics:kick?{viewers:{last:130,peak:150,average:120,averageSamples:2}}:{visitors:{last:130,peak:150},comments:{last:0,peak:0}},avatar:''};
  const older={...record,program:kick?slug:'lv123455',title:'前日の番組',startedAt:start-86400000,firstSeen:now-86460000,lastSeen:now-86401000,samples:3,bestRank:1,lastRank:2,metrics:kick?{viewers:{last:200,peak:250,average:200,averageSamples:3}}:{visitors:{last:200,peak:250}}};
  const ra={id:slug,start,at:now-1600000,name:'Kick配信者',before:100,after:150,delta:50,sourceStatus:'correlated',senderCandidate:{id:'sender',name:'送信候補',before:80,after:30,drop:50},followups:{15:{at:now-700000,viewers:144}}};
  const earlier={...ra,id:'other',name:'受信先候補',at:now-86000000,senderCandidate:{id:slug,name:'Kick配信者',before:40,after:0,drop:40},followups:{}};
  await page.route('**/*',route=>{const u=new URL(route.request().url());requests.push(u.pathname+u.search);if(u.pathname==='/rankings/creator')return route.fulfill({contentType:'text/html',body:html});
   if(u.pathname==='/api/creator-records')return route.fulfill({json:{status:'ok',platform,id,official,profile:{name:record.name,slug,official,lastSeen:record.lastSeen},rows:[record,older],nextCursor:null}});
   if(u.pathname==='/api/creator-official-history')return route.fulfill({json:{status:'ok',source:'公式公開履歴',rows:[{program:'official',title:'公式で掲載中の番組',startedAt:start,live:true,url:kick?'https://kick.com/slug/videos/123':'https://live.nicovideo.jp/watch/lv123400'}],hasNext:false}});
   if(u.pathname==='/api/creator-daily')return route.fulfill({json:{status:'ok',rows:[{date:day(now),ranks:{followers:{lastValue:1200,bestRank:1,lastRank:2,lastAt:now-200}},events:{}},{date:day(now-86400000),ranks:{followers:{lastValue:1000,bestRank:2,lastRank:2,lastAt:now-86400000}},events:{}}],nextCursor:null}});
   if(u.pathname==='/api/creator-insights')return route.fulfill({json:{status:'ok',slug,session:{start,current:true,raw:130,real:119,power:105,realAverage:117,realPeak:140,powerAverage:101,powerPeak:125,points:[[now-260000,110],[now-250000,105],[now-130000,150],[now-1000,130]],engagement:[[now-500,130,0,12]],average:123.75,peak:150,samples:4,quality:'観測からの推定'},raids:u.searchParams.has('before')?[earlier]:[ra],nextCursor:u.searchParams.has('before')?null:'raid2'}});
   return route.fulfill({status:404});});
  try{
   await page.goto('https://fixture.local/rankings/creator?platform='+platform+'&id='+id+(slug?'&slug='+slug:''));
   await page.locator('#records').getByText('最近観測した番組',{exact:true}).waitFor();await page.locator('#officialRows').getByText('公式で掲載中の番組').waitFor();await page.locator('#dailyRows details').first().waitFor();assert.equal(await page.locator('#records .day-heading').count(),2);
   assert.equal(await page.locator('#tab-history').getAttribute('aria-selected'),'true');assert.equal(requests.filter(r=>r.startsWith('/api/creator-insights')).length,0);
   assert.equal(await page.locator('#tab-raid').isVisible(),kick);
   await page.locator('#tab-current').click();assert.ok(await page.locator('#pane-current').isVisible());assert.ok(!(await page.locator('#pane-history').isVisible()));assert.match(await page.locator('#currentRecord').innerText(),/公式掲載・配信中.*最近観測/s);
   if(kick){await page.locator('#currentChart svg').waitFor();assert.equal(await page.locator('#currentOHLC .metric').count(),4);assert.match(await page.locator('#currentMetrics').innerText(),/実質視聴者（推定）.*119/s);assert.match(await page.locator('#currentMetrics').innerText(),/実力視聴者（推定）.*105/s);assert.match(await page.locator('#currentMetrics').innerText(),/観測平均 117.*観測最大 140/s);assert.match(await page.locator('#currentMetrics').innerText(),/観測平均 101.*観測最大 125/s);assert.match(await page.locator('#currentMetrics').innerText(),/コメント受信／30秒.*0 件.*発言者受信／10分.*12 人/s);assert.doesNotMatch(await page.locator('#currentMetrics').innerText(),/前回観測/);for(const n of ['3','5','1']){await page.locator('#chartOptions [data-min="'+n+'"]').click();assert.match(await page.locator('#currentChart svg').getAttribute('aria-label'),new RegExp(n+'分足'));}
   await page.locator('#tab-raid').click();await page.locator('#raidRows').getByText('送信候補',{exact:true}).waitFor();assert.match(await page.locator('#raidRows').innerText(),/候補・未確認.*受信側の観測.*受信先 100 → 150 人.*15分後の実測：144人/s);await page.locator('#raidMore').click();await page.locator('#raidRows').getByText('受信先候補',{exact:true}).waitFor();assert.match(await page.locator('#raidRows').innerText(),/送信元候補の観測/);assert.equal(await page.locator('#raidRows article').count(),2);
   }else assert.equal(requests.filter(r=>r.startsWith('/api/creator-insights')).length,0);
   await page.locator('#tab-stats').click();assert.match(await page.locator('#channelMetrics').innerText(),/取得済み配信記録.*2件|取得済み配信記録.*2 件/s);assert.match(await page.locator('#channelMetrics').innerText(),/観測最大.*250/s);if(kick)assert.match(await page.locator('#channelMetrics').innerText(),/観測平均.*168/s);
   assert.equal(await page.locator('#startDistribution tbody td').count(),42);assert.equal(await page.locator('#sessionTrend .trend-item').count(),2);assert.equal(await page.locator('#followerTrend .trend-item').count(),2);assert.match(await page.locator('#followerTrend').innerText(),/1,000.*1,200/s);
   const tab=page.locator('#tab-stats');await tab.focus();await tab.press('Home');assert.equal(await page.locator('#tab-current').getAttribute('aria-selected'),'true');
   await page.locator('#tab-history').click();assert.ok(await page.locator('#dailyPanel').isVisible());assert.ok(await page.locator('#officialPanel').isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'history overflow');
   for(const key of ['current',...(kick?['raid']:[]),'stats']){await page.locator('#tab-'+key).click();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' overflow');}
   assert.deepEqual(errors,[]);console.log('creator reference',platform,width,'tabs, observed stats, records, history, no overflow/errors');
  }finally{await page.close();}
 }
};
