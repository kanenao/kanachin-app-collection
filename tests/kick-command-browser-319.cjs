'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function(browser){
 const now=Date.now(),start=now-600000,cmd={id:'a'.repeat(64),at:now-30000,from:'caster',to:'target',kind:'raid',targetVerified:true,confirmed:false},noTarget={id:'b'.repeat(64),at:now-31000,from:'caster',to:'',kind:'host',targetVerified:false,confirmed:false},older={...cmd,id:'c'.repeat(64),at:now-86400000,from:'older'};
 const surge={kind:'viewer-surge',id:'target',name:'target',start,at:now-20000,beforeAt:now-40000,before:100,after:150,delta:50,confirmed:false,sourceStatus:'unknown'};
 const smallCommand={...cmd,id:'d'.repeat(64),to:'smalltarget'},conflicting={...cmd,id:'e'.repeat(64),to:'other'},competing={...cmd,id:'f'.repeat(64),to:'other',from:'another'};
 const smallGrowth={...surge,kind:'viewer-growth',id:'smalltarget',name:'smalltarget',before:200,after:208,delta:8},other={...surge,id:'other',name:'other',sourceStatus:'correlated',senderCandidate:{id:'different',name:'different',before:100,after:50,drop:50}};
 const commands={status:'ok',rows:[cmd,noTarget,smallCommand,conflicting,competing],nextCursor:'fixture-old',retention:'no-expiry'};
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];let growthCalls=0;page.on('pageerror',e=>errors.push(e.message));
  const live={status:'ok',home:true,fetchedAt:new Date(now).toISOString(),stale:false,entries:[{id:'caster',name:'caster',title:'live',kickOfficialId:101,viewers:42,chatSubscriptionVerified:true,startedAt:new Date(start).toISOString()}]};
  const creator={platform:'kick',creator:'u101',program:'caster',slug:'caster',name:'caster',title:'live',startedAt:start,firstSeen:now-60000,lastSeen:now-1000,samples:2,bestRank:2,lastRank:3,metrics:{viewers:{last:42,peak:50}}};
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.pathname==='/rankings/next'||u.pathname==='/rankings/creator')return route.fulfill({contentType:'text/html',body:fs.readFileSync(u.pathname.endsWith('next')?'rankings/v23.html':'rankings/creator.html','utf8')});
   if(u.pathname==='/api/home-ranking-data'){if(width===390)await new Promise(resolve=>setTimeout(resolve,250));return route.fulfill({json:{status:'ok',frames:{nico:{...live,entries:[]},kick:live}}});}
   if(u.pathname==='/api/kick-raid-archive')return route.fulfill({json:{status:'ok',rows:[surge,other],retention:'no-expiry',commands319:width===1480?null:commands,nextCursor:null}});
   if(u.pathname==='/api/kick-growth-archive'){growthCalls++;return route.fulfill({json:{status:'ok',rows:[smallGrowth],retention:'no-expiry',nextCursor:null}});}
   if(u.pathname==='/api/kick-raid-commands')return route.fulfill({json:u.searchParams.has('before')?{status:'ok',rows:[older],nextCursor:null,retention:'no-expiry'}:{...commands,checkedAt:now}});
   if(u.pathname==='/api/creator-records')return route.fulfill({json:{status:'ok',profile:{name:'caster',slug:'caster'},rows:[creator],nextCursor:null}});
   if(u.pathname==='/api/creator-insights')return route.fulfill({json:{status:'ok',slug:'caster',session:null,raids:[surge],commands319:commands,nextCursor:null}});
   return route.fulfill({json:{status:'unavailable'}});
  });
  try{
   await page.goto('https://fixture.local/rankings/next');await page.locator('button[data-platform="kick"]').click();
   const side=page.locator('#kiSide .ki-command-section319');await side.getByText('caster → target',{exact:true}).waitFor({timeout:10000});assert.match(await side.innerText(),/公式レイドコマンド観測.*実行未確認/s);assert.match(await side.innerText(),/宛先不明/);await side.getByText('チャット購読確認 1/1番組',{exact:true}).waitFor({timeout:10000});assert.match(await side.innerText(),/チャット購読確認 1\/1番組/);assert.ok(await side.locator('[data-command-refresh367]').isVisible());assert.match(await side.innerText(),/同じ観測区間の宛先視聴者増加 \+50人/);
   const rail=page.locator('#kiSide');
   await rail.locator('.ki-growth287').getByText('smalltarget',{exact:true}).waitFor();assert.equal(growthCalls,1,'standalone home growth archive is loaded');
   await side.getByText('同じ観測区間の宛先視聴者増加 +8人（移動人数ではありません）',{exact:true}).waitFor();
   assert.equal(await side.locator('.command-row367').filter({hasText:'other'}).locator('.ki-gain366').count(),0,'competing commands must not attribute the same increase');
   await rail.locator('.ki-raid-feed284 [data-raid-evidence398="command"]').waitFor();
   await rail.getByRole('button',{name:'送信元照合',exact:true}).click();assert.equal(await rail.locator('.ki-raid-feed284 [data-raid-evidence398="unknown"]').count(),0);
   await rail.getByRole('button',{name:'送信元未確定',exact:true}).click();assert.equal(await rail.locator('.ki-raid-feed284 [data-raid-evidence398="command"]').count(),0);
   await rail.getByRole('button',{name:'すべて',exact:true}).click();assert.equal(await rail.locator('.ki-raid-feed284 [data-raid-evidence398="command"]').count(),1);
   await rail.getByRole('button',{name:'速報を更新',exact:true}).click();await page.waitForTimeout(250);assert.equal(growthCalls,1,'manual raid refresh does not repeatedly fetch the growth archive');
   await side.getByRole('button',{name:'過去のコマンド観測'}).click();await side.getByText('older → target',{exact:true}).waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.goto('https://fixture.local/rankings/creator?platform=kick&id=u101&slug=caster');await page.locator('#tab-raid').click();
   const host=page.locator('#raidRows');await host.getByText('caster → target',{exact:true}).waitFor();assert.match(await host.innerText(),/実行未確認/);await host.getByRole('button',{name:'過去のコマンド観測'}).click();await host.getByText('older → target',{exact:true}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
   console.log('Kick command global and creator page',width,'PASS');
  }finally{await page.close();}
 }
};
