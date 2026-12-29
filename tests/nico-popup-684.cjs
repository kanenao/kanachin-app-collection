'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async browser=>{
 const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),id='lv352117158',other='lv352117159',base='https://live.nicovideo.jp/watch/';
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],embeds=[],chat=[];
  page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.open=(...args)=>{(window.__popup684??=[]).push(args);return null;};});
  await page.route('**/*',r=>{const u=new URL(r.request().url()),p=u.pathname;
   if(['ext.live.nicovideo.jp','player.kick.com'].includes(u.hostname)){embeds.push(u.href);return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Official player fixture, no media</title>'});}
   if(u.hostname!=='fixture.test')return r.abort();
   if(p==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});
   if(p==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico:{status:'ok',home:true,stale:false,fetchedAt:new Date().toISOString(),entries:[]},kick:{status:'ok',home:true,stale:false,fetchedAt:new Date().toISOString(),entries:[]}}}});
   if(p==='/api/viewer-embed-status')return r.fulfill({json:{id:u.searchParams.get('id'),status:'offered',httpStatus:200,start:now-600000,title:'テスト番組',providerKind:'user',checkedAt:Date.now()}});
   if(p==='/api/viewer-comments'){const selected=u.searchParams.get('id');chat.push(selected);return r.fulfill({json:{status:'ok',p:u.searchParams.get('platform'),id:selected,start:now-600000,checkedAt:Date.now(),refreshMs:8000,rows:[{at:Date.now()-1000,body:'選局コメントテスト '+selected}]}});}
   if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
   return r.fulfill({json:{status:'unavailable',rows:[]}});
  });
  try{
   await page.goto('https://fixture.test/rankings/next?watchPlatform=nico&watchId='+id+'&watchOnly=1');const panel=page.locator('#siteWatchPanel347');await panel.waitFor();await panel.locator('#watchChatList353').getByText('選局コメントテスト '+id).waitFor();assert.equal(embeds.length,0);assert.equal(await page.evaluate(()=>window.__popup684?.length||0),0);
   await panel.locator('#siteWatchOfficialPopup451').click();assert.equal(await page.evaluate(()=>window.__popup684.at(-1)[0]),base+id+'?popup=on&screenmode=2');assert.match(await page.evaluate(()=>window.__popup684.at(-1)[2]),/popup,noopener,noreferrer/);assert.equal(await panel.locator('#nicoOfficialPopupFallback684').getAttribute('href'),base+id+'?popup=on&screenmode=2');assert.equal(await panel.locator('iframe').count(),0);assert.equal(await panel.locator('#watchChatList353').getByText('選局コメントテスト '+id).count(),1);
   await panel.getByRole('button',{name:'サイト内公式プレイヤーを再確認'}).click();await panel.locator('#siteWatchFrame347').waitFor();assert.equal(await panel.locator('#siteWatchFrame347').getAttribute('src'),'https://ext.live.nicovideo.jp/watch/'+id);assert.equal(await panel.locator('a').filter({hasText:'公式サイトで見る'}).getAttribute('href'),base+id);
   await panel.locator('#siteWatchOfficialPopup451').click();assert.equal(await panel.locator('iframe').count(),0);assert.equal(await panel.locator('#watchChatList353').getByText('選局コメントテスト '+id).count(),1);
   await panel.locator('#watchAddress355').fill(base+other+'?popup=on&screenmode=2');await panel.getByRole('button',{name:'▶ 視聴開始'}).click();assert.equal(await page.evaluate(()=>window.__popup684.at(-1)[0]),base+other+'?popup=on&screenmode=2');await panel.locator('#watchChatList353').getByText('選局コメントテスト '+other).waitFor();assert.equal(await panel.locator('iframe').count(),0);assert.equal(await panel.locator('#watchChatList353').getByText('選局コメントテスト '+id).count(),0);
   const {siteWatchAddress355,siteWatchUrls347}=new Function(html.match(/const validId=.*?;\n/)[0]+html.slice(html.indexOf('function siteWatchUrls347('),html.indexOf('function siteWatchClosePlayer611('))+html.slice(html.indexOf('function siteWatchAddress355('),html.indexOf('function siteWatchKind451('))+';return {siteWatchAddress355,siteWatchUrls347}')();const guards={wrong:siteWatchAddress355('https://live.nicovideo.jp.evil.test/watch/lv352117158?popup=on&screenmode=2'),bad:siteWatchUrls347('nico','lv352117158/evil'),duplicate:siteWatchAddress355('https://live.nicovideo.jp/watch/lv352117158?popup=on&popup=off&screenmode=2')?.popup,kick:siteWatchUrls347('kick','fixture')};assert.equal(guards.wrong,null);assert.equal(guards.bad,null);assert.equal(guards.duplicate,undefined);assert.equal(guards.kick.officialPopup,null);assert.match(guards.kick.embed,/player.kick.com\/fixture/);assert.ok(chat.includes(other));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
  }finally{await page.close();}
 }
 console.log('Nico official popup: explicit selection, exact query, safe ID, normal embed, selected comments, 1480/390/320 PASS');
};
