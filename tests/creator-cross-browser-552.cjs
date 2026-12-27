'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/creator.html','utf8'),now=Date.now(),pair={nicoId:'126140623',kickId:'61097831',kickSlug:'komako2525',checkedAt:now,proof:'official-member-card-and-both-profile-social-link',rosterUrl:'https://asukkers.vercel.app/members',nicoUrl:'https://www.nicovideo.jp/user/126140623',kickUrl:'https://kick.com/komako2525',socialUrl:'https://x.com/mogmogsinaikoma'};
(async()=>{const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320])for(const p of ['nico','kick']){
 const page=await browser.newPage({viewport:{width,height:950}}),errors=[];page.on('pageerror',e=>errors.push(e.message));let crossCalls=0;
 const frame={home:true,status:'ok',stale:false,fetchedAt:new Date(now).toISOString()},n={id:'lv123456',name:'Nico同名',userId:pair.nicoId,profileUrl:pair.nicoUrl,providerKind:'user',startedAt:new Date(now-60000).toISOString(),title:'Nico公式番組'},k={id:pair.kickSlug,name:'Kick別名',viewerBroadcasterId288:Number(pair.kickId),startedAt:new Date(now-60000).toISOString(),title:'Kick公式番組'};
 const id=p==='nico'?'u'+pair.nicoId:'u'+pair.kickId;
 await page.route('**/*',route=>{const u=new URL(route.request().url());switch(u.pathname){
 case '/rankings/creator':return route.fulfill({contentType:'text/html',body:html});
 case '/api/creator-cross-links':crossCalls++;return route.fulfill({json:u.searchParams.get('id')===id?{status:'ok',pair}:{status:'unconfirmed'}});
 case '/api/creator-records':return route.fulfill({json:{status:'ok',profile:{name:'配信者',slug:p==='kick'?pair.kickSlug:undefined},rows:[],nextCursor:null}});
 case '/api/creator-daily':return route.fulfill({json:{status:'ok',rows:[],nextCursor:null}});
 case '/api/creator-official-history':return route.fulfill({json:{status:'ok',rows:[],hasNext:false}});
 case '/api/home-ranking-data':return route.fulfill({json:{status:'ok',frames:{nico:{...frame,entries:[n]},kick:{...frame,entries:[k,{...k,id:'same-name-but-not-owner',viewerBroadcasterId288:555}]}}}});
 default:return route.fulfill({json:{status:'unavailable',rows:[]}});}});
 try{await page.clock.install({time:new Date(now)});await page.goto('https://fixture.local/rankings/creator?platform='+p+'&id='+id+(p==='kick'?'&slug='+pair.kickSlug:''));
 const panel=page.locator('#creatorCross552[data-confirmed=true]');await panel.waitFor();await panel.locator('.cross-live552[data-live=true]').nth(1).waitFor();assert.equal(await panel.locator('.cross-card552').count(),2);assert.equal(await panel.locator('.cross-card552[data-current=true] .cross-page552').getAttribute('aria-current'),'page');
 assert.equal(await panel.locator('.cross-card552[data-service=nico] .cross-page552').getAttribute('href'),'/rankings/creator?platform=nico&id=u'+pair.nicoId);
 assert.equal(await panel.locator('.cross-card552[data-service=kick] .cross-page552').getAttribute('href'),'/rankings/creator?platform=kick&id=u'+pair.kickId+'&slug='+pair.kickSlug);
 assert.equal(await panel.locator('.cross-card552[data-service=nico] .cross-watch552').getAttribute('href'),'https://live.nicovideo.jp/watch/lv123456');
 assert.equal(await panel.locator('.cross-card552[data-service=kick] .cross-watch552').getAttribute('href'),pair.kickUrl);
 assert.ok(await page.locator('#creatorCalendar550').count());assert.ok(await page.locator('#viewerArchive297').count());
 assert.ok(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(crossCalls,1);assert.deepEqual(errors,[]);
 await page.goto('https://fixture.local/rankings/creator?platform=nico&id=u999');await page.locator('#crossUnconfirmed552').filter({hasText:'連携未確認'}).waitFor();assert.equal(await page.locator('#crossCards552 a').count(),0);assert.deepEqual(errors,[]);console.log('Creator cross services',p,width,'PASS');
 }finally{await page.close();}
}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});