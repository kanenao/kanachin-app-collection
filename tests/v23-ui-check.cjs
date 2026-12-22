'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function testV23(browser){
 const html=fs.readFileSync('rankings/v23.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
 assert.ok(worker.includes('rankingAudienceHtml(rankingV23Html,await rankingAnalyticsEnv(env),"next")'));
 assert.doesNotMatch(html,/KANACHIN TV|テレビ中継モード|window\.fetch\s*=|window\.previewRankingWatch|sample_streamer_|id="broadcast|id="independentTvPreviewCard/);
 for(const token of ['ranking-masthead','large-thumb-patch','v9-kick-appearance','NICO_HEADER_MARKS','officialEventCenterFactory','supportRankingCenterFactory','programGuideFactory','featuredLiveFactory','kickIntelligenceFactory','platformLegendFactory','nicoEventCarouselFactory','liveBulletins','savedLedgerPanel','discoveryQuery'])assert.ok(html.includes(token),token);
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
  page.setDefaultTimeout(6000);
  page.on('pageerror',err=>{errors.push(err.message);console.log('Stack',String(err.stack).slice(0,600));});
  const now=Date.now(),stamp=new Date(now).toISOString(),startedAt=new Date(now-600000).toISOString();
  const row={home:true,userId:'36867326',id:'lv123456',overallScore:980,name:'配信者A',title:'テスト番組',visitors:950,comments:641,advertising:300,gift:300,startedAt,followers:998,followersAt:now,nicoProfile157:{id:'36867326',legend159:true,achievement:'累計来場者 20,000,000 達成'}};
  const frame={home:true,fetchedAt:stamp,stale:false,status:'ok',entries:[row,...Array.from({length:19},(_,i)=>({...row,id:'lv'+(200000+i),name:'配信者B'+i,userId:String(2000+i),overallScore:900-i,nicoProfile157:null}))]};
  const kick={...frame,entries:[{id:'kicktest',title:'生配信テスト',name:'Kick配信者',overallScore:880,viewers:99,kickVerified:true,home:true,startedAt,followers:999,followersAt:now}]};
  const key='202612-giftevent-test',event={key,period:'active',metric:'gift',title:'確認イベント',url:'https://audition.nicovideo.jp/embedded/ranking?key='+key,rows:frame.entries.map((r,i)=>({name:r.name,userId:r.userId,rank:i+1,points:100-i})),status:'ok',fetchedAt:stamp};
  const large=Array.from({length:1180},(_,i)=>({rank:21+i,points:0,userId:String(80000+i),name:'参加者 '+(21+i)}));
  const events=Array.from({length:6},(_,i)=>({...event,key:key+i,url:event.url+i,title:event.title+i,rows:event.rows.concat(large)}));
  const data={'/api/home-ranking-data':{status:'ok',frames:{nico:frame,kick}},'/api/nico-gift-events':{status:'ok',events},'/api/nico-gift-news':{status:'ok',checkedAt:now,revenueRankings:[],adRankings:[],events:[],rows:[],eventNews:{standings:[],changes:[]}}};
  await page.route('**/*',route=>{
   const path=new URL(route.request().url()).pathname;
   if(path==='/rankings/next')return route.fulfill({contentType:'text/html',body:html});
   if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="68"><rect width="120" height="68" fill="teal"/></svg>'});
   return route.fulfill({json:data[path]||{status:'unavailable',rows:[]}});
  });
  try{
   await page.goto('https://fixture.local/rankings/next');
   await page.locator('#rows .account-identity a').first().waitFor();
   assert.equal(await page.locator('#rows>li').count(),width===1480?20:10);
   assert.ok(await page.locator('#rows .nico-legend-achievement').count());
   await page.locator('#rows .public-event-badge342').first().waitFor();
   assert.equal(await page.locator('#cardLayoutControls button[data-card-layout]').count(),4);
   const geometry=async()=>page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,...['.nav','main','.side'].map(c=>Math.round(document.querySelector(c).getBoundingClientRect().x))]);
   const bounds=await geometry();console.log('v23 bounds',bounds);
   if(width===1480)assert.ok(bounds[2]<bounds[3]&&bounds[3]<bounds[4]);
   assert.ok(bounds[0]<=bounds[1]+1,'Nico overflow');
   await page.locator('button[data-metric="events"]').click();
   await page.locator('#officialEventCenter ul li').first().waitFor();
   const batch=width===1480?20:10;
   const list=page.locator('#officialEventCenter ul');
   assert.equal(await list.locator('li').count(),batch);
   assert.equal(await page.locator('#extraRows ul li').count(),6*batch);
   await page.locator('#officialEventCenter').getByRole('button',{name:'さらに'+batch+'件表示',exact:true}).click();
   assert.equal(await list.locator('li').count(),2*batch);
   assert.equal(await page.locator('#extraRows ul li').count(),7*batch);
   assert.equal(await page.locator('[data-signature], [data-lane-sig]').count(),0);
   console.log('7200 event standings, matching profile and independent pagination passed',width);
   await page.locator('button[data-metric="programGuide"]').click();
   await page.locator('#programGuideCenter').waitFor();
   await page.locator('button[data-metric="momentum"]').click();
   await page.locator('button[data-platform="kick"]').click();
   await page.locator('#rows .kick-verified-badge').first().waitFor();
   await page.locator('#kickRankMovementPanels').waitFor();
   const k=await geometry();console.log('Kick bounds',k);assert.ok(k[0]<=k[1]+1,'Kick overflow');
   assert.doesNotMatch(await page.locator('body').innerText(),/KANACHIN TV|確認用サンプル|テレビ中継モード|架空の|見本/);
   await page.locator('button[data-platform="nico"]').click();
   await page.locator('#rows .nico-legend-achievement').waitFor();
   assert.deepEqual(errors,[]);console.log('Production v23 passed at',width);
  }catch(e){console.log((await page.locator('body').innerText()).slice(0,650),errors.slice(0,2));throw e;}
  finally{await page.close();}
 }
};
