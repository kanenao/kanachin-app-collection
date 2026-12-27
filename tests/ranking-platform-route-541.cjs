'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),html=fs.readFileSync('rankings/v23.html','utf8'),worker=fs.readFileSync('worker.js','utf8'),now=Date.now(),start=now-3600000;
const frame=(p)=>({status:'ok',home:true,stale:false,fetchedAt:new Date(now).toISOString(),entries:[0,1].map(i=>({id:p==='nico'?'lv12345'+i:'kickroute'+i,name:p==='nico'?'ニコルート'+i:'Kickルート'+i,title:'テスト番組',startedAt:new Date(start).toISOString(),visitors:110-i*20,comments:55-i*10,viewers:110-i*20,gift:100-i*10,advertising:30-i*10}))});
const frames={nico:frame('nico'),kick:frame('kick')},core=html.split('<script id="ranking-next-core">')[1].split('</script>')[0],client=new Function(core+';return {platform:rankingRoutePlatform541,canonical:rankingCanonicalClient541};')();
(async()=>{const {rankingPathPlatform541,rankingRoutePlatform541,rankingCanonical541,rankingEntryHtml541}=await import('../rankings/ranking-platform-route-541.mjs');
 assert.match(worker,/rankingPathPlatform541\(url\)/);assert.match(worker,/rankingEntryHtml541\(rankingAudienceHtml\(festivalPage448/);
 const tests=[['/rankings/next/niconico','nico'],['/rankings/next/kick','kick'],['/rankings/next/nico/','nico'],['/rankings/next/kick/','kick'],['/rankings/next?platform=kick','kick'],['/rankings/next?platform=niconico','nico'],['/rankings/next/niconico?platform=kick','nico'],['/rankings/next/kick?platform=nico','kick'],['/rankings/next?platform=bad',null],['/rankings/next',null]];
 for(const [path,p] of tests){const u=new URL(path,'https://fixture.local');assert.equal(rankingRoutePlatform541(u),p);assert.equal(client.platform(u.href),p);assert.equal(client.canonical(u.href),rankingCanonical541(u));const source=rankingEntryHtml541(html,u);assert.match(source,new RegExp('<body data-platform="'+(p||'nico')+'"'));assert.match(source,new RegExp('<link rel="canonical" href="'+rankingCanonical541(u)+'"'));if(p==='kick')assert.match(source,/<title>Kick｜KANACHIN LIVE AI RANKING<\/title>/);}
 assert.equal(rankingPathPlatform541(new URL('https://fixture.local/rankings/next/kick/other')),null);
 const browser=await chromium.launch({headless:true});
 try{for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname==='fixture.local'&&(/^\/rankings\/next(?:\/(?:niconico|nico|kick)\/?)?$/.test(u.pathname)))return route.fulfill({contentType:'text/html',body:rankingEntryHtml541(html,u)});if(u.pathname==='/api/home-ranking-data'){requests.push(u.href);return route.fulfill({json:{status:'ok',frames}});}return route.fulfill({json:{status:'unavailable'}});});
  const base='https://fixture.local',platform=async p=>{await page.waitForFunction(p=>document.body.dataset.platform===p&&document.querySelector('button[data-platform="'+p+'"]').getAttribute('aria-pressed')==='true',p);};
  const at=()=>new URL(page.url()).pathname+new URL(page.url()).search;
  const canon=()=>page.locator('link[rel="canonical"]').getAttribute('href');
  const metric=async key=>{const b=page.locator('button[data-metric="'+key+'"]');if(!await b.isVisible()){const nav=page.locator('#navExpand380');if(await nav.isVisible())await nav.click();}await b.click();};
  try{
   await page.goto(base+'/rankings/next/kick');await platform('kick');await page.locator('#rows').getByText('Kickルート0',{exact:true}).first().waitFor();assert.equal(await canon(),'https://kanachin-app-collection.kanenao0224.workers.dev/rankings/next/kick');assert.match(await page.title(),/^Kick/);if(width<500)assert.equal(new URL(requests[0]).searchParams.get('lite'),'kick');
   await metric('momentum');await page.locator('button[data-platform="nico"]').click();await platform('nico');assert.equal(at(),'/rankings/next/niconico');assert.match(await page.title(),/^ニコニコ/);
   await metric('aiPaper');await page.goBack();await platform('kick');assert.equal(at(),'/rankings/next/kick');assert.equal(await page.locator('body').getAttribute('data-ranking-metric'),'momentum');await page.goForward();await platform('nico');assert.equal(at(),'/rankings/next/niconico');assert.equal(await page.locator('body').getAttribute('data-ranking-metric'),'aiPaper');
   await page.reload();await platform('nico');await page.locator('#rows').getByText('ニコルート0',{exact:true}).first().waitFor();assert.equal(at(),'/rankings/next/niconico');
   await page.goto(base+'/rankings/next?platform=kick');await platform('kick');await page.locator('button[data-platform="kick"]').click();assert.equal(at(),'/rankings/next/kick');
   await page.goto(base+'/rankings/next/niconico?platform=kick');await platform('nico');
   await page.goto(base+'/rankings/next?platform=kick&metric=listenerGift');await platform('kick');assert.equal(await page.locator('body').getAttribute('data-ranking-metric'),'listenerGift');await page.locator('button[data-platform="nico"]').click();await platform('nico');assert.equal(at(),'/rankings/next/niconico?metric=listenerGift');await page.reload();await platform('nico');assert.equal(await page.locator('body').getAttribute('data-ranking-metric'),'listenerGift');
   await metric('ai');assert.equal(at(),'/rankings/next/niconico');
   await page.goto(base+'/rankings/next?watchPlatform=kick&watchId=kickroute0&watchOnly=1');await platform('kick');assert.equal(new URL(page.url()).searchParams.get('watchOnly'),'1');await page.waitForFunction(()=>document.body.dataset.siteWatchPopout347==='true');await page.getByRole('button',{name:'サイト内視聴を閉じる'}).click();await platform('kick');assert.equal(at(),'/rankings/next/kick');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
   console.log('Direct platform addresses, legacy query, path precedence, mobile request, back/forward and reload',width,'PASS');
  }finally{await page.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
