'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async browser=>{
 const search=fs.readFileSync('rankings/creator-search.html','utf8'),creator=fs.readFileSync('rankings/creator.html','utf8'),now=Date.now();
 const pair={nicoId:'129675752',kickId:'80422679',kickSlug:'persiagg',checkedAt:now,proof:'both-official-profile-shared-social-links',nicoUrl:'https://www.nicovideo.jp/user/129675752',kickUrl:'https://kick.com/persiagg',socialUrl:'https://x.com/persiagg',youtubeUrl:'https://www.youtube.com/@persiagg',instagramUrl:'https://www.instagram.com/persiaggx'};
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:950}}),errors=[];page.on('pageerror',e=>errors.push(e.message));let calls=0,confirmed=true;
  const n={platform:'nico',id:'u'+pair.nicoId,name:'ぺるしあ',lastSeen:now,lastStream:true},k={platform:'kick',id:'u'+pair.kickId,slug:pair.kickSlug,name:'ぺるしあ',lastSeen:now,lastStream:true};
  await page.route('**/*',route=>{const u=new URL(route.request().url());switch(u.pathname){
   case '/rankings/creator-search':return route.fulfill({contentType:'text/html',body:search});
   case '/rankings/creator':return route.fulfill({contentType:'text/html',body:creator});
   case '/api/creator-search':{const p=u.searchParams.get('platform');return route.fulfill({json:{status:'ok',platform:p,indexComplete:true,rows:p==='nico'?[n,{...n,id:'u999'}]:[k,{...k,id:'u888'},{...k,id:'spersia',slug:'persiagg'}]}});}
   case '/api/creator-cross-links':calls++;return route.fulfill({json:confirmed&&['u'+pair.nicoId,'u'+pair.kickId].includes(u.searchParams.get('id'))?{status:'ok',pair}:{status:'unconfirmed'}});
   case '/api/creator-records':return route.fulfill({json:{status:'ok',profile:{name:'ぺるしあ',slug:pair.kickSlug},rows:[],nextCursor:null}});
   case '/api/creator-daily':return route.fulfill({json:{status:'ok',rows:[],nextCursor:null}});
   case '/api/creator-official-history':return route.fulfill({json:{status:'ok',rows:[],hasNext:false}});
   case '/api/home-ranking-data':return route.fulfill({json:{status:'ok',frames:{nico:{home:true,status:'ok',stale:false,fetchedAt:new Date(now).toISOString(),entries:[]},kick:{home:true,status:'ok',stale:false,fetchedAt:new Date(now).toISOString(),entries:[]}}}});
   default:return route.fulfill({json:{status:'unavailable',rows:[]}});}});
  try{await page.clock.install({time:new Date(now)});await page.goto('https://fixture.local/rankings/creator-search?q=ぺるしあ');await page.locator('.cross-confirmed738:visible').nth(1).waitFor();assert.equal(await page.locator('.cross-confirmed738:visible').count(),2);assert.equal(calls,1);assert.equal(await page.locator('[data-creator-id="u999"] .cross-confirmed738').count(),0);assert.equal(await page.locator('[data-creator-id="u888"] .cross-confirmed738').count(),0);assert.equal(await page.locator('[data-creator-id="spersia"] .cross-confirmed738').count(),0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.locator('[data-creator-id="u'+pair.nicoId+'"]').click();let panel=page.locator('#creatorCross552[data-confirmed=true]');await panel.waitFor();assert.equal(await panel.locator('.cross-card552').count(),2);assert.match(await panel.locator('#crossProof552').innerText(),/共通SNS.*X・YouTube・Instagram/);assert.equal(await panel.locator('#crossProof552 a[href*="asukkers"]').count(),0);for(const u of [pair.nicoUrl,pair.kickUrl,pair.socialUrl,pair.youtubeUrl,pair.instagramUrl])assert.equal(await panel.locator('#crossProof552 a[href="'+u+'"]').count(),1);
   await panel.locator('.cross-card552[data-service=kick] .cross-page552').click();await panel.waitFor();assert.equal(await panel.locator('.cross-card552[data-service=kick] .cross-page552').getAttribute('aria-current'),'page');assert.match(page.url(),/id=u80422679&slug=persiagg/);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   confirmed=false;await page.goto('https://fixture.local/rankings/creator?platform=nico&id=u999');await page.locator('#crossUnconfirmed552').filter({hasText:'連携未確認'}).waitFor();assert.equal(await page.locator('#crossCards552 a').count(),0);assert.deepEqual(errors,[]);
   console.log('Direct profile links and exact search badge, wrong ID rejected, '+width+' PASS');
  }finally{await page.close();}
 }
};