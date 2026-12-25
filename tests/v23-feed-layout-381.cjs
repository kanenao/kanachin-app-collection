'use strict';
const fs=require('fs'),assert=require('assert/strict');
module.exports=async browser=>{
 const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.UTC(2026,11,25,14,39),stamp=new Date(now).toISOString(),img='https://ir.cdn.nimg.jp/res/nage/thumbnail/flower.png';
 const nico={status:'ok',home:true,stale:false,fetchedAt:stamp,entries:Array.from({length:12},(_,i)=>({id:'lv'+(123456+i),userId:String(100+i),name:'配信者 '+i,title:'長い番組タイトルを見やすく表示 '+i,startedAt:new Date(now-60000*(i+1)).toISOString(),visitors:300-i,comments:100-i,overallScore:100-i,gift:500}))};const kick={...nico,entries:Array.from({length:12},(_,i)=>({id:i===0?'kickfixture':'kickfixture'+i,name:i===0?'Kick配信者':'Kick配信者 '+i,channelId:String(321+i),title:'番組 '+i,viewers:15+i,startedAt:new Date(now-60000*(i+1)).toISOString(),overallScore:10,kickRevenueEstimate:{totalJpy:1000}}))};
 let current=now;
 const giftDoc=()=>({status:'ok',checkedAt:current,rows:nico.entries,revenueRankings:[{owner:'user:100',rank:1,name:'配信者 0',points:210840},{owner:'user:999',rank:2,name:'配信終了者',points:20000}],revenueNews:Array.from({length:8},(_,i)=>({key:'receipt-'+i,id:i===7?'lv888888':nico.entries[i].id,userId:i===7?'999':nico.entries[i].userId,program:i===7?'配信終了者':nico.entries[i].name,name:'長いオリジナルギフト名 '+i,point:500,totalPoints:210840,thumbnail:img,at:current-i*1000,status:'observed'})),events:[],adNews:{status:'ok',events:[]}});
 for(const width of [1480,1100,390,320]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));current=now;
  await page.clock.install({time:new Date(now)});await page.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().resourceType()==='media')return r.abort();if(u.pathname==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico,kick}}});if(u.pathname==='/api/nico-gift-news')return r.fulfill({json:giftDoc()});if(u.pathname==='/api/kick-gift-news')return r.fulfill({json:{status:'ok',events:[{id:'gift1',kind:'kicks',amount:100,slug:'kickfixture',channelId:321,at:now,yen:100},{id:'gift2',kind:'kicks',amount:10,slug:'offline',channelId:999,at:now-1000,yen:10}]}});if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return r.fulfill({json:{status:'unavailable',rows:[]}});});
  try{
   await page.goto('https://feed.test/rankings/next');await page.locator('#nicoStartLeft .ns-row').first().waitFor();const feed=page.locator('#nicoStartLeft .ns-feed');
   assert.equal(await feed.locator('.ns-row').count(),12);
   assert.ok(await feed.evaluate(n=>n.scrollHeight>n.clientHeight&&getComputedStyle(n).overflowY==='scroll'&&getComputedStyle(n).overscrollBehaviorY==='contain'));
   await feed.evaluate(n=>n.scrollTop=n.scrollHeight);assert.ok(await feed.evaluate(n=>n.scrollTop>0));
   await page.locator('#nicoStartLeft .ns-latest381').click();assert.equal(await feed.evaluate(n=>n.scrollTop),0);
   if(width===1480){assert.equal(await page.locator('.wrap>aside.panel').evaluate(n=>getComputedStyle(n).overflowY),'hidden');assert.equal(await page.locator('#rankingNav380').evaluate(n=>getComputedStyle(n).overflowY),'auto');}
   await page.locator('#bulletinLanes [data-bulletin-type=gift] .bulletin-entry').first().waitFor();
   const side=page.locator('#bulletinLanes [data-bulletin-type=gift] .bulletin-entry');assert.ok(await side.first().locator('.side-identity[data-current-live381=true]').count());assert.equal(await side.last().locator('[data-current-live381=true]').count(),0);
   const rail=page.locator('#rankingRightRail384');
   if(width>=901){assert.ok(await rail.evaluate(n=>n.scrollHeight>n.clientHeight&&getComputedStyle(n).overflowY==='auto'&&getComputedStyle(n).position==='sticky'&&getComputedStyle(n).overscrollBehaviorY==='contain'));const global=await page.evaluate(()=>scrollY);await rail.evaluate(n=>n.scrollTop=300);assert.ok(await rail.evaluate(n=>n.scrollTop>0));assert.equal(await page.evaluate(()=>scrollY),global);await page.locator('#rightRailTop384').click();assert.equal(await rail.evaluate(n=>n.scrollTop),0);}else assert.equal(await rail.evaluate(n=>getComputedStyle(n).position),'static');

   await page.locator('button[data-metric=gift]').click();
   const mirror=page.locator('#supportRankingCenter [data-bulletin-type=gift] .bulletin-scroll'),row=mirror.locator('.bulletin-entry').first();await row.waitFor();
   const geometry=await row.evaluate(n=>{const b=n.querySelector('.bulletin-line').getBoundingClientRect(),a=n.querySelector('.bulletin-name').getBoundingClientRect(),value=n.querySelector('.bulletin-amount352').getBoundingClientRect();return {row:b.width,name:a.width,value:value.width,height:b.height,icon:n.querySelector('.bulletin-gift-icon346').getBoundingClientRect().width}});assert.ok(geometry.name>geometry.row*.39,JSON.stringify(geometry));assert.ok(geometry.height<(width<=650?190:165),JSON.stringify(geometry));assert.ok(geometry.icon>=40);
   assert.match(await row.innerText(),/210,840 pt/);assert.match(await row.innerText(),/\+500 pt/);assert.ok(await mirror.evaluate(n=>n.scrollHeight>n.clientHeight&&getComputedStyle(n).overflowY==='auto'));
   const right=page.locator('#bulletinLanes [data-bulletin-type=gift] .bulletin-scroll'),prior=await right.evaluate(n=>n.scrollTop);await mirror.evaluate(n=>n.scrollTop=160);assert.ok(await mirror.evaluate(n=>n.scrollTop>0));assert.equal(await right.evaluate(n=>n.scrollTop),prior);
   await page.locator('button[data-platform=kick]').click();await page.locator('#kickGiftFeed354 .kick-receipt-who366').first().waitFor();await page.locator('#kickGiftFeed354 .kick-receipt-who366[data-current-live381=true]').first().waitFor();assert.equal(await page.locator('#kickGiftFeed354 .kick-receipt-who366').last().getAttribute('data-current-live381'),null);
   await page.locator('#kickProgramGiftMovement .krm-name[data-current-live381=true]').first().waitFor();
   const kickFeed=page.locator('#kickStartLeft .ns-feed');await kickFeed.locator('.ns-row').first().waitFor();assert.equal(await kickFeed.locator('.ns-row').count(),12);assert.ok(await kickFeed.evaluate(n=>n.scrollHeight>n.clientHeight&&getComputedStyle(n).overflowY==='scroll'&&getComputedStyle(n).overscrollBehaviorY==='contain'));await kickFeed.evaluate(n=>n.scrollTop=n.scrollHeight);assert.ok(await kickFeed.evaluate(n=>n.scrollTop>0));await page.locator('#kickStartLeft .ns-latest381').click();assert.equal(await kickFeed.evaluate(n=>n.scrollTop),0);assert.equal(await page.locator('#nicoStartLeft').isVisible(),false);
   if(width===1480){assert.equal(await page.locator('.wrap>aside.panel').evaluate(n=>getComputedStyle(n).overflowY),'hidden');assert.equal(await page.locator('#rankingNav380').evaluate(n=>getComputedStyle(n).overflowY),'auto');}
   if(width>=901){assert.ok(await rail.evaluate(n=>getComputedStyle(n).position==='sticky'&&getComputedStyle(n).overflowY==='auto'&&n.scrollHeight>n.clientHeight));await rail.evaluate(n=>n.scrollTop=200);assert.ok(await rail.evaluate(n=>n.scrollTop>0));await page.locator('#rightRailTop384').click();assert.equal(await rail.evaluate(n=>n.scrollTop),0);}

   if(width===1480){await page.clock.fastForward(181000);await page.waitForFunction(()=>!document.querySelector('.wrap>.side [data-current-live381=true]'));}
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
   console.log('Feed scroll, mirror geometry, live identities (Nico/Kick), no overflow:',width,'PASS');
  }finally{await page.close()}
 }
};
