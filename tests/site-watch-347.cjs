'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function(browser){
 const html=fs.readFileSync('rankings/v23.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
 assert.match(worker,/frame-src https:\/\/player\.kick\.com https:\/\/ext\.live\.nicovideo\.jp/);assert.ok(!html.includes('kanachin-watch://'));
 const now=Date.now(),f={status:'ok',home:true,fetchedAt:new Date(now).toISOString()},nico={...f,entries:[{id:'lv123456',userId:'123',name:'ニコ試験配信者',title:'ニコ試験配信',startedAt:new Date(now-600000).toISOString(),overallScore:100}]},kick={...f,entries:[{id:'kickfixture',channelId:'456',name:'Kick試験配信者',title:'Kick試験配信',startedAt:new Date(now-600000).toISOString(),overallScore:100},{id:'kickfixture2',channelId:'457',name:'Kick試験2',title:'別の配信',startedAt:new Date(now-600000).toISOString(),overallScore:90}]};
 for(const width of [1480,390,320]){
  const context=await browser.newContext({viewport:{width,height:900}}),errors=[],embeds=[];
  await context.route('**/*',r=>{const u=new URL(r.request().url()),p=u.pathname;if(['player.kick.com','ext.live.nicovideo.jp'].includes(u.hostname)){embeds.push(u.href);return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body>プレイヤー接続のテスト（映像なし）</body></html>'});}if(p==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});if(p==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico,kick}}});if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});if(r.request().resourceType()==='media'||p.endsWith('.mp3'))return r.abort();return r.fulfill({json:{status:'unavailable',rows:[]}});});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('https://fixture.local/rankings/next');
   const n=page.locator('#rows button[data-watch-id347="lv123456"]');await n.waitFor();assert.equal(embeds.length,0);
   await n.click();const panel=page.locator('#siteWatchPanel347');await panel.waitFor();assert.match(await panel.innerText(),/公式外部プレイヤー/);await panel.locator('iframe').waitFor();assert.equal(await panel.locator('iframe').getAttribute('src'),'https://ext.live.nicovideo.jp/watch/lv123456');assert.equal(await panel.getByText('公式サイトで見る').getAttribute('href'),'https://live.nicovideo.jp/watch/lv123456');assert.equal(await panel.getByText('PCプレイヤーで視聴').count(),0);
   await page.evaluate(()=>window.nicoFrame351=document.getElementById('siteWatchFrame347'));await page.locator('#refresh').click();await page.waitForTimeout(200);assert.ok(await page.evaluate(()=>window.nicoFrame351===document.getElementById('siteWatchFrame347')),'nico refresh keeps the provider frame');
   await panel.getByRole('button',{name:'サイト内視聴を閉じる'}).click();assert.equal(await panel.locator('iframe').count(),0);await page.locator('button[data-platform="kick"]').click();
   const k=page.locator('#rows button[data-watch-id347="kickfixture"]');await k.waitFor();await k.click();
   let iframe=panel.locator('iframe');await iframe.waitFor();assert.equal(await iframe.getAttribute('src'),'https://player.kick.com/kickfixture?autoplay=false&muted=false&allowfullscreen=true');assert.equal(await panel.getByText('PCプレイヤーで視聴').count(),0);
   await page.evaluate(()=>window.iframe347=document.getElementById('siteWatchFrame347'));await page.locator('#refresh').click();await page.waitForTimeout(300);assert.ok(await page.evaluate(()=>window.iframe347===document.getElementById('siteWatchFrame347')),'ranking refresh keeps the player running');
   await page.locator('#rows button[data-watch-id347="kickfixture2"]').click();assert.match(await panel.locator('iframe').getAttribute('src'),/kickfixture2\?/);assert.equal(await panel.locator('iframe').count(),1);
   const [popup]=await Promise.all([page.waitForEvent('popup'),panel.getByText('プレイヤー別窓').click()]);popup.on('pageerror',e=>errors.push(e.message));await popup.locator('#siteWatchPanel347').waitFor();assert.equal(await popup.locator('body').getAttribute('data-site-watch-popout347'),'true');assert.equal(await panel.locator('iframe').count(),0);assert.equal(await popup.locator('iframe').count(),0);
   await popup.getByRole('button',{name:'公式プレイヤーを開く'}).click();assert.match(await popup.locator('#siteWatchFrame347').getAttribute('src'),/kickfixture2\?/);assert.ok(await popup.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await popup.close();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await page.locator('#siteWatchPanel347 iframe').count(),0);assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
 console.log('Site watch: both official URL modes, lazy start, refresh stability, single player, popout, fallback, desktop/mobile PASS');
};
