'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function(browser){
 const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),start=new Date(now-600000).toISOString(),base='https://fixture.local';
 const core=html.match(/<script id="ranking-next-core">([^]*?)<\/script>/)[1],{kickProfileSocials366}=new Function(core+';return {kickProfileSocials366}')();
 const official={id:'kick0',publicProfile:{socialsOfficial366:true,socialsSlug366:'kick0',socialsCheckedAt366:now,socials366:{twitter:'https://x.com/official0',youtube:'https://www.youtube.com/@official0',facebook:'https://evil.invalid/official0'}}};
 assert.equal(kickProfileSocials366(official,'kick',now).length,2);assert.equal(kickProfileSocials366({...official,id:'kick1'},'kick',now).length,0);assert.equal(kickProfileSocials366(official,'kick',now+86400000).length,0);assert.equal(kickProfileSocials366(official,'nico',now).length,0);
 for(const width of [1480,390,320]){
  let tick=0;const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
  const stamp=()=>now+tick*16000,avatar=i=>'https://img.nicoprofile.nimg.jp/usericon/0/'+(10000+i)+'.jpg';
  const source=()=>{const f={status:'ok',home:true,fetchedAt:new Date(stamp()).toISOString(),stale:false};return {status:'ok',frames:{nico:{...f,entries:Array.from({length:8},(_,i)=>({id:'lv'+(123450+i),userId:String(10000+i),name:'ニコ配信者'+i,title:'番組'+i,overallScore:80-i,startedAt:start,followers:800-i,publicProfile:{id:String(10000+i),followers:800-i+(i===0?tick:0),checkedAt:stamp(),avatar:avatar(i)}}))},kick:{...f,entries:Array.from({length:8},(_,i)=>({id:'kick'+i,channelId:String(20000+i),name:'Kick配信者'+i,title:'番組'+i,overallScore:80-i+(i===0?tick:0),viewers:80-i,startedAt:start,publicProfile:{followers:800-i+(i===0?tick:0),followersCheckedAt:stamp(),followersOfficial:true,followersSlug:'kick'+i},kickRevenueEstimate:{totalJpy:900-i+(i===0?tick:0)}}))}}};};
  const rows=()=>Array.from({length:8},(_,i)=>({owner:'user:'+String(10000+i),name:'ニコ配信者'+i,rank:i+1,points:10000-i*100+(i===0?tick*50:0),since:now-86400000}));
  const events=()=>[{key:'202612-giftevent-fixture',period:'active',status:'ok',metric:'gift',title:'公式イベントテスト',url:'https://audition.nicovideo.jp/embedded/ranking?key=202612-giftevent-fixture',fetchedAt:new Date(stamp()).toISOString(),rows:Array.from({length:8},(_,i)=>({userId:String(10000+i),name:'ニコ配信者'+i,rank:i+1,points:100-i+(i===0?tick*10:0)}))}];
  await page.route('**/*',r=>{const u=new URL(r.request().url()),p=u.pathname;if(p==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(p==='/api/home-ranking-data')return r.fulfill({json:source()});if(p==='/api/nico-gift-events')return r.fulfill({json:{status:'ok',events:events()}});if(p==='/api/nico-gift-news')return r.fulfill({json:{status:'ok',checkedAt:stamp(),events:[],rows:[],eventNews:{standings:[],changes:[]},revenueRankings:rows(),adRankings:rows()}});if(p==='/api/kick-followers')return r.fulfill({json:{status:'ok',profiles:Array.from({length:8},(_,i)=>({slug:'kick'+i,count:800-i+(i===0?tick:0),checkedAt:stamp(),source:'Kick公式チャンネルページ',socials:i===0?{twitter:'https://x.com/official0',youtube:'https://www.youtube.com/@official0',instagram:'https://www.instagram.com/official0',tiktok:'https://www.tiktok.com/@official0',facebook:'https://www.facebook.com/official0',discord:'https://discord.gg/official0'}:i===1?{twitter:'https://evil.invalid/official1'}:{}}))}});if(p==='/api/kick-gift-news')return r.fulfill({json:{status:'ok',events:[{id:'gift-1',slug:'kick0',channelId:'20000',kind:'kicks',amount:100,yen:153,at:stamp()}]}});if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"/>'});if(r.request().resourceType()==='media'||p.endsWith('.mp3'))return r.abort();return r.fulfill({json:{status:'unavailable',rows:[]}});});
  try{
   await page.goto(base+'/rankings/next');
   const gift=page.locator('#giftMovementRows'),event=page.locator('#extraRows details[data-active-support] [data-board]').first();
   await gift.locator('li').nth(7).waitFor();await event.locator('li').nth(7).waitFor();const ids=['#giftMovementRows','#followerMovementRows','#extraRows details[data-active-support] [data-board]','#ledgerRows [data-board]','#savedLedgerRows [data-saved-ledger]'];
   await page.evaluate(ids=>{window.right354=ids.flatMap(q=>[...document.querySelectorAll(q)]).filter(n=>n.children.length>3&&n.clientHeight>0&&n.scrollHeight>n.clientHeight).map(n=>{n.scrollTop=100;return{n,row:n.children[4],scroll:n.scrollTop}})},ids);
   tick=1;await page.clock.fastForward(16000);await page.locator('#refresh').click();await page.waitForFunction(()=>document.querySelector('#giftMovementRows')?.textContent.includes('10,050'));
   const stable=await page.evaluate(()=>window.right354.map(x=>({id:x.n.id||x.n.dataset.board||x.n.dataset.savedLedger,connected:x.n.isConnected,row:x.row.isConnected,scroll:x.n.scrollTop,prior:x.scroll})));assert.ok(stable.length>=5&&stable.every(x=>x.connected&&x.row&&x.scroll>0),JSON.stringify(stable));
   await page.locator('button[data-platform="kick"]').click();const k=page.locator('#kickProgramGiftMovement .krm-list354');await k.locator('.krm-line').nth(7).waitFor();
   const card=page.locator('#rows>li').filter({has:page.locator('a[href="https://kick.com/kick0"]')}).first();await card.locator('.kick-social-link366').first().waitFor();
   assert.deepEqual(await card.locator('.kick-social-link366').evaluateAll(ns=>ns.map(n=>n.dataset.socialKind)),['twitter','youtube','instagram','tiktok','facebook','discord']);
   assert.equal(await card.locator('[data-social-kind="twitter"]').getAttribute('href'),'https://x.com/official0');assert.equal(await card.locator('[data-social-kind="discord"]').getAttribute('href'),'https://discord.gg/official0');
   assert.equal(await page.locator('#rows>li').filter({has:page.locator('a[href="https://kick.com/kick1"]')}).locator('.kick-social-link366').count(),0);
   assert.ok(await page.locator('#sideJump365').evaluate(n=>n.nextElementSibling?.id==='kiSide'));
   assert.equal(await page.locator('.kick-right-nav366 button').count(),6);await page.locator('[data-kick-jump366="kickProgramGiftMovement"]').click();
   assert.ok(await page.locator('#kickProgramGiftMovement').evaluate(n=>n.getBoundingClientRect().top<innerHeight&&n.getBoundingClientRect().bottom>0));
   assert.equal(await k.locator('.krm-position366').first().innerText(),'1位');
   assert.equal(await page.locator('#kickLiveMovement').count(),0);
   await page.locator('#independentFollowerPanel .krm-line').nth(7).waitFor({timeout:20000});assert.match(await page.locator('#independentFollowerPanel').innerText(),/取得済み 8 \/ 8人/);
   const cache=await page.evaluate(()=>JSON.parse(localStorage.getItem('kanachin-kick-official-profiles367')));assert.equal(cache.profiles.length,8);

   await page.locator('#kickGiftFeed354 .kick-receipt366').first().waitFor();assert.match(await page.locator('#kickGiftFeed354 .kick-receipt366').first().innerText(),/100 KICKs/);assert.match(await page.locator('#kickGiftFeed354 .kick-receipt366').first().innerText(),/153 円（試算）/);

   const dims=await k.evaluate(n=>({height:n.clientHeight,scroll:n.scrollHeight,three:n.children[2].offsetTop-n.children[0].offsetTop+n.children[2].offsetHeight}));assert.ok(dims.scroll>dims.height&&Math.abs(dims.height-dims.three)<3,JSON.stringify(dims));
   await k.evaluate(n=>{n.scrollTop=60;window.krm354={n,row:n.children[4],scroll:n.scrollTop}});
   tick=2;await page.clock.fastForward(16000);await page.locator('#refresh').click();await page.waitForFunction(()=>document.querySelector('#kickProgramGiftMovement .krm-line .krm-number')?.textContent.includes('902'));
   assert.ok(await page.evaluate(()=>window.krm354.n.isConnected&&window.krm354.row.isConnected&&window.krm354.n.scrollTop>0));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
  }finally{await page.close();}
 }
 console.log('Right rail: 8-row independent scrolling, stable Nico/Kick lists and rows on changed snapshots, 1480/390/320 PASS');
};
