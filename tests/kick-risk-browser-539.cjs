'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/v23.html','utf8');
(async()=>{const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320]){
 const now=Date.now(),start=now-900000,ids=['possible','organic','quiet','concentration','raid','missing'];
 const mk=id=>{const points=[],engagement=[];for(let n=570000;n>=0;n-=30000){const t=now-n,post=n<=300000,v=id==='concentration'||id==='quiet'?100:post?200:100,c=id==='quiet'?0:id==='concentration'?(post?30:5):id==='organic'?(post?24:12):12,u=id==='quiet'?0:id==='organic'?(post?80:40):40;points.push([t,v]);engagement.push([t,v,c,u]);}return {id,start,points:id==='missing'?points.slice(-1):points,engagement:id==='missing'?[]:engagement};};
 const tracks=ids.map(mk),entries=tracks.map((r,i)=>({id:r.id,name:r.id,title:'fixture '+r.id,viewerBroadcasterId288:101+i,viewers:r.points.at(-1)[1],viewerObservationVerified287:true,viewerObservedAt287:now,startedAt:new Date(start).toISOString()}));
 const frame={home:true,status:'ok',stale:false,fetchedAt:new Date(now).toISOString(),entries},command={id:'e'.repeat(64),from:'source',to:'raid',kind:'raid',targetVerified:true,confirmed:false,at:now-290000};
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.pathname==='/rankings/next')return route.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return route.fulfill({json:{status:'ok',frames:{nico:{...frame,entries:[]},kick:frame}}});if(u.pathname==='/api/kick-viewer-observations')return route.fulfill({json:{status:'ok',observedAt:now,tracks,events:[],evidence:[]}});if(u.pathname==='/api/kick-raid-commands')return route.fulfill({json:{status:'ok',rows:[command],retention:'no-expiry',nextCursor:null,checkedAt:now}});if(['/api/kick-growth-archive','/api/kick-raid-archive'].includes(u.pathname))return route.fulfill({json:{status:'ok',rows:[],retention:'no-expiry',nextCursor:null,checkedAt:now}});return route.fulfill({json:{status:'unavailable'}});});
 try{
  await page.goto('https://fixture.local/rankings/next');await page.locator('button[data-platform="kick"]').click();await page.locator('#kiNav [data-ki-metric="bot"]').waitFor();
  const card=page.locator('#rows>li,#aiRows>li').filter({hasText:'fixture possible'}).first().locator('.ki-risk539[data-audience539="possible"]');await card.waitFor();assert.match(await card.innerText(),/水増しの可能性・要確認/);assert.match(await card.innerText(),/コメント受信／30秒中央値/);
  await page.locator('#kiNav [data-ki-metric="bot"]').click();const panel=page.locator('#kiCenter [data-risk-panel539="1"]');await panel.waitFor();
  for(const [id,a,c] of [['possible','possible','normal'],['organic','normal','normal'],['quiet','normal','normal'],['concentration','normal','concentrated'],['raid','raid','raid'],['missing','unknown','unknown']]){
    const row=panel.locator('[data-id="'+id+'"]');await row.locator('.ki-risk539[data-audience539="'+a+'"][data-chat539="'+c+'"]').waitFor();
  }
  assert.match(await panel.locator('[data-id="possible"]').innerText(),/100 → 200人/);assert.match(await panel.locator('[data-id="possible"]').innerText(),/前期間の 50%/);assert.match(await panel.locator('[data-id="concentration"]').innerText(),/5 → 30件/);assert.match(await panel.locator('[data-id="concentration"]').innerText(),/内容・重複・個別連投は未取得/);assert.match(await panel.locator('[data-id="raid"]').innerText(),/レイド関連/);assert.match(await panel.locator('[data-id="missing"]').innerText(),/判定不可/);
  assert.match(await panel.locator('.ki-risk-counts539').innerText(),/水増しの可能性・要確認：1番組/);assert.match(await panel.locator('.ki-risk-counts539').innerText(),/コメント集中：1番組/);
  await panel.locator('[data-id="possible"]').getByRole('button',{name:'視聴者推移・AI分析'}).click();const dialog=page.locator('.ki-dialog');await dialog.locator('.ki-risk539[data-audience539="possible"]').waitFor();await dialog.getByRole('button',{name:'閉じる ×'}).click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log('AI viewer and comment analysis cards, independent panel, detailed evidence',width,'PASS');
 }finally{await page.close();}
}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
