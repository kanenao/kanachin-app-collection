'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function(browser){
 const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),stamp=new Date(now).toISOString(),start=new Date(now-600000).toISOString(),base='https://fixture.local',userId='123',id='lv123456';
 const row={home:true,id,userId,startedAt:start,name:'テスト配信者',title:'テスト番組',overallScore:100,visitors:20,comments:10,gift:500,advertising:100};
 const frame={home:true,status:'ok',stale:false,fetchedAt:stamp,entries:[row]},kick={...frame,entries:[{...row,id:'kickfixture',userId:'456',name:'Kick配信者',viewers:20}]};
 const events=Array.from({length:40},(_,i)=>({key:String(i).padStart(24,'0'),id,userId,program:'配信者',name:'花束',point:100,at:now-1000-i*1000,status:'observed'}));
 const ads=Array.from({length:40},(_,i)=>({id,userId,name:'配信者',at:now-1000-i*1000,delta:100,points:1000+i*100,source:'公式一覧'}));
 const moves=['gift','advertising'].flatMap(metric=>Array.from({length:40},(_,i)=>({key:'202612-'+(metric==='gift'?'giftevent':'nicoadevent')+'-fixture',metric,period:'active',scope:'event',userId:String(1000+i),name:'参加者'+i,rank:i+1,previousRank:i+2,points:500-i,priorPoints:450-i,deltaPoints:50,at:now-1000-i*1000,title:'イベント'})));
 const usage={status:'ok',platform:'nico',checkedAt:now,totalCount:40,totalPoints:4000,types:2,firstAt:now-600000,rows:[{name:'花束',count:30,points:3000},{name:'星',count:10,points:1000}],recent:events.map(e=>({name:e.name,id:e.id,program:e.program,points:e.point,count:30,at:e.at,creator:'u123',rank:2,previousRank:3,move:'UP'}))};
 const ku={status:'ok',platform:'kick',checkedAt:now,totalCount:6,types:2,rows:[{name:'Kicksギフト',kind:'kicks',count:5,amount:800,unit:'Kicks'},{name:'ギフトサブスク',kind:'giftSubs',count:1,amount:7,unit:'件'}],recent:[{name:'Kicksギフト',id:'kickfixture',program:'Kick配信者',count:5,amount:50,unit:'Kicks',at:now-200}]};
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url()),p=u.pathname;if(p==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(p==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico:frame,kick}}});if(p==='/api/nico-gift-news')return r.fulfill({json:{status:'ok',checkedAt:now,events,rows:[],revenueNews:events,adNews:{status:'ok',events:ads},eventNews:{changes:moves},revenueRankings:Array.from({length:12},(_,i)=>({owner:'user:'+String(123+i),name:'累計配信者'+i,rank:i+1,points:5000-i}))}});if(p==='/api/gift-usage-detail')return r.fulfill({json:{status:'ok',platform:'nico',name:'花束',totalCount:30,totalPoints:3000,creatorCount:1,programCount:1,creators:[{id:'u123',name:'テスト配信者',count:30,points:3000,programs:1,rank:1}],programs:[{id,creator:'u123',name:'テスト配信者',title:'実測番組',count:30,points:3000}]}});if(p==='/api/gift-usage')return r.fulfill({json:u.searchParams.get('platform')==='kick'?ku:usage});if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  await page.goto(base+'/rankings/next');await page.locator('#giftUsageRecent338 li').filter({hasText:'30回'}).first().waitFor();
  await page.locator('button[data-metric="giftUsage"]').click();assert.match(await page.locator('#giftUsageTotal338').innerText(),/40回/);assert.match(await page.locator('#giftUsageRanks338 li').first().innerText(),/花束/);
  await page.locator('#giftUsageRanks338 button').first().click();await page.locator('#giftDetailPrograms339').getByText('実測番組').waitFor();assert.match(await page.locator('#giftDetailCreators339').innerText(),/30回/);assert.equal(await page.locator('#giftDetailPrograms339 a').getAttribute('href'),'https://live.nicovideo.jp/watch/'+id);await page.locator('#giftDetailClose339').click();assert.match(await page.locator('#giftUsageRecent338 li').first().innerText(),/2位.*UP/);
  await page.locator('#bulletinLanes [data-bulletin-type="gift"] .gift-rank-change339').first().waitFor();assert.match(await page.locator('#bulletinLanes [data-bulletin-type="gift"] .gift-rank-change339').first().innerText(),/2位.*UP/);
  for(const type of ['gift','nicoAd','ad','event']){
   const lane=page.locator('#bulletinLanes [data-bulletin-type="'+type+'"] .bulletin-scroll');await lane.locator('.bulletin-entry').first().waitFor();
   assert.ok(await lane.evaluate(x=>x.scrollHeight>x.clientHeight),type+' scroll');
   await lane.evaluate(x=>{x.scrollTop=x.scrollHeight;x.dispatchEvent(new Event('scroll'));});
   await page.waitForFunction(t=>document.querySelectorAll('[data-bulletin-type="'+t+'"] .bulletin-entry').length===40,type);
  }
  const saved=page.locator('#bulletinLanes [data-bulletin-type="savedGift339"] .bulletin-scroll');assert.equal(await saved.locator('.gift-usage-item338').count(),12);assert.ok(await saved.evaluate(x=>x.scrollHeight>x.clientHeight));await page.locator('button[data-platform="kick"]').click();await page.locator('#giftUsageRanks338 li').filter({hasText:'Kicksギフト'}).waitFor();assert.match(await page.locator('#giftUsageTotal338').innerText(),/6回/);assert.ok(await page.locator('#giftUsageNews338').isVisible());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Gift usage browser: 1480/390/320, all four independent lazy-scroll lanes (40 each), service separation and totals PASS');
};
