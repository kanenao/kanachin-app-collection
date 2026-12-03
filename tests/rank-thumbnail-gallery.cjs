'use strict';
// Run with Playwright installed. Chromium may be supplied via CHROMIUM_PATH.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'rankings/index.html'),'utf8');
const worker=fs.readFileSync(path.join(root,'worker.js'),'utf8');
const perf=worker.slice(worker.indexOf('function rankProfileImage('),worker.indexOf('function rankKick(rows)'));
const safe=new Function(perf+';return rankProfileImage')();
assert.equal(safe('https://images.kick.com/profile.jpg','kick'),'https://images.kick.com/profile.jpg');
assert.equal(safe('https://images.kick.com.invalid/profile.jpg','kick'),'');
assert.equal(safe('https://fake:pass@images.kick.com/profile.jpg','kick'),'');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:750},isMobile:true,hasTouch:true});
  const fixture=await page.evaluate(()=>['#114488','#d45522'].map(color=>{
   const c=document.createElement('canvas');c.width=16;c.height=9;
   const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,16,9);return c.toDataURL().split(',')[1];
  }));
  let mode='missing',images=0;const pageErrors=[];
  const start=new Date(Date.now()-60000).toISOString(),kick={id:'fixture',name:'配信テスト Kick',title:'配信中',viewers:240,startedAt:start,iconUrl:'https://images.kick.com/profile.jpg'};
  const nico={id:'lv12345678',name:'配信テスト ニコ生',title:'配信中',visitors:80,comments:21,providerKind:'user',userId:'1234',startedAt:start};
  page.on('pageerror',e=>pageErrors.push(e.message));
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.pathname==='/api/ranking-page')return route.fulfill({contentType:'text/html',body:html});
   if(u.pathname==='/profile.jpg'||u.host==='img.nicoprofile.nimg.jp')return route.fulfill({contentType:'image/png',body:Buffer.from(fixture[0],'base64')});
   if(u.pathname==='/api/live-thumbnail'){
    if(u.searchParams.get('service')==='nico'||mode==='missing')return route.fulfill({status:404,body:''});
    return route.fulfill({contentType:'image/png',body:Buffer.from(fixture[Math.min(images++,1)],'base64')});
   }
   if(u.pathname==='/api/rankings/kick'||u.pathname==='/api/rankings/nico'){
    return route.fulfill({json:{status:'ok',metric:'fixture',source:'fixture',fetchedAt:new Date().toISOString(),entries:[u.pathname.endsWith('/kick')?kick:nico]}});
   }
   return route.fulfill({status:503,json:{status:'unavailable'}});
  });
  await page.routeWebSocket('wss://ranking.test/**',ws=>ws.close());
  await page.goto('https://ranking.test/api/ranking-page');
  const k=page.locator('[data-rank-id=fixture]'),n=page.locator('[data-rank-id=lv12345678]');
  await k.locator('.rank-gallery-trigger').waitFor({state:'attached'});
  await n.locator('.rank-gallery-trigger').waitFor({state:'attached'});
  const selectPlatform=type=>page.evaluate(type=>{const b=document.querySelector('button[data-mode="'+type+'"]');b?.click();},type);
  await selectPlatform('kick');
  await k.locator('.rank-gallery-trigger').waitFor({state:'visible'});
  await k.locator('.rank-thumb-fallback').waitFor();
  await k.locator('.rank-gallery-trigger').tap();
  const d=page.getByRole('dialog');await d.getByText('配信画像はまだ取得できていません。',{exact:false}).waitFor();
  assert.equal(await d.locator('.rank-gallery-grid button').count(),0);
  await d.getByRole('button',{name:'閉じる'}).tap();
  await selectPlatform('nico');
  await n.locator('.rank-gallery-trigger').tap();
  await d.getByText('配信テスト ニコ生｜サムネイル履歴').waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await n.locator('.rank-gallery-trigger').evaluate(el=>el===document.activeElement));
  await selectPlatform('kick');
  mode='success';
  const loadSample=slot=>page.evaluate(slot=>{const state=kickThumbStates.get('fixture');kickThumbLoad(state,['/api/live-thumbnail?service=kick&slot='+slot]);},slot);
  const reload=()=>page.evaluate(kick=>{
   const state=kickThumbStates.get(kick.id);state.slot=-1;
   renderRanking(document.querySelector('.rank-panel[data-platform=kick]'),{status:'ok',fetchedAt:new Date().toISOString(),entries:[kick]});
  },kick);
  for(let i=1;i<=2;i++){await loadSample(i);await page.waitForFunction(i=>rankGalleryState(kickThumbStates.get('fixture').box).frames.length===i,i,{timeout:7000});}
  await k.locator('.rank-gallery-trigger').tap();
  await d.locator('.rank-gallery-grid button').first().waitFor();
  assert.equal(await d.locator('.rank-gallery-grid button').count(),2);
  await d.locator('.rank-gallery-grid button').nth(1).tap();
  assert.equal(await d.locator('.rank-gallery-grid button').nth(1).getAttribute('aria-pressed'),'true');
  assert.ok(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await d.getByRole('button',{name:'閉じる'}).tap();
  mode='missing';kick.startedAt=new Date().toISOString();await reload();
  await k.locator('.rank-thumb-fallback').waitFor();
  await k.locator('.rank-gallery-trigger').tap();
  await d.getByText('配信画像はまだ取得できていません。',{exact:false}).waitFor();
  assert.deepEqual(pageErrors,[]);
  console.log('Ranking page: Kick and Nico icon, missing-image fallback, two distinct frames, mobile selection and stream reset passed');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
