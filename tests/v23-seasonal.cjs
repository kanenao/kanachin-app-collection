'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
module.exports=async function testSeasonal292(browser){
 const html=fs.readFileSync('rankings/v23.html','utf8');
 const code=html.match(/<script id="ranking-seasonal-theme">([\s\S]*?)<\/script>/)?.[1];
 assert.ok(code,'seasonal theme script');
 const select=vm.runInNewContext(code.slice(code.indexOf('const DAY292='),code.indexOf(' const clock309='))+';({seasonalTheme292,christmasSnowDate309})');
 const cases=[
  ['2026-11-30T14:59:59Z',null],['2026-11-30T15:00:00Z',null],['2026-12-23T14:59:59Z',null],['2026-12-23T15:00:00Z','christmas'],
  ['2026-12-24T15:00:00Z','christmas'],['2026-12-25T14:59:59Z','christmas'],['2026-12-25T15:00:00Z',null],
  ['2026-12-30T14:59:59Z',null],['2026-12-30T15:00:00Z','year-end'],
  ['2026-12-31T14:59:59Z','year-end'],['2026-12-31T15:00:00Z','new-year'],
  ['2027-01-03T14:59:59Z','new-year'],['2027-01-03T15:00:00Z',null],
  ['2027-07-06T14:59:59Z',null],['2027-07-06T15:00:00Z','tanabata'],['2027-07-07T15:00:00Z',null],
  ['2027-10-24T14:59:59Z',null],['2027-10-24T15:00:00Z','halloween'],['2027-10-31T15:00:00Z',null],
  ['2028-12-31T15:00:00Z','new-year']
 ];
 for(const [time,id] of cases)assert.equal(select.seasonalTheme292(Date.parse(time))?.id??null,id,time);
 assert.doesNotMatch(code,/\b(?:fetch|XMLHttpRequest|WebSocket|localStorage)\b/);assert.equal((code.match(/setInterval\(/g)||[]).length,1); for(const [t,expected] of [['2026-12-23T14:59:59Z',false],['2026-12-23T15:00:00Z',true],['2026-12-25T14:59:59Z',true],['2026-12-25T15:00:00Z',false]])assert.equal(select.christmasSnowDate309(Date.parse(t)),expected);
 const context=await browser.newContext({viewport:{width:1480,height:900},timezoneId:'America/Los_Angeles'});
 const page=await context.newPage(),errors=[],musicRequests=[];
 try{
  page.on('pageerror',e=>errors.push(e.message));
  // Full actual V23 HTML. Its usual data requests get a small, honest empty-state fixture;
  // the seasonal presentation never requires a new data source.
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname==='www.youtube.com'&&u.pathname==='/iframe_api')return route.fulfill({contentType:'application/javascript',body:`window.YT={Player:class {constructor(frame,options){this.frame=frame;this.events=options.events;setTimeout(()=>{this.events.onReady({target:this});this.events.onAutoplayBlocked({target:this});},0);}unMute(){window.testMusicUnmuted=true;}playVideo(){this.events.onStateChange({data:1,target:this});}destroy(){this.frame.remove();}}};window.onYouTubeIframeAPIReady();`});
   if(u.hostname==='www.youtube-nocookie.com'){musicRequests.push(u);return route.fulfill({contentType:'text/html',body:'<!doctype html><title>YouTube player test fixture</title>'});}
   if(u.pathname==='/rankings/next')return route.fulfill({contentType:'text/html',body:html});
   if(u.pathname==='/api/home-ranking-data'){const at=Date.parse('2026-12-24T15:00:00Z');return route.fulfill({contentType:'application/json',body:JSON.stringify({status:'ok',frames:{},serverInfo:{version:'hybrid-v0.5.196',nico:{count:100,stale:false},kick:{count:50,stale:false},monitor:{load:{at,cpu:22,memory:63},history:[{platform:'nico',at,fetchedAt:at,count:100,status:'ok',version:'hybrid-v0.5.196'},{platform:'kick',at,fetchedAt:at,count:50,status:'stale',version:'hybrid-v0.5.196'}]}}})});}
   return route.fulfill({status:200,contentType:'application/json',body:'{"status":"unavailable","rows":[]}'});
  });
  await page.clock.install({time:new Date('2026-12-24T15:00:01Z')});
  await page.goto('https://season292.test/rankings/next');
  const band=page.locator('#season292Banner');
  const check=async(theme,phrase)=>{
   assert.equal(await page.locator('body').getAttribute('data-season292'),theme);
   assert.equal(await band.isVisible(),!!theme);
   if(theme){assert.match(await band.innerText(),phrase);assert.equal(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--season292-first').trim().length>0),true);}
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow');
  };
  await check('christmas',/クリスマス特別仕様/);assert.ok(await page.locator('#christmasMusic331').isVisible());assert.match(await band.innerText(),/12月24日・25日限定/);assert.ok(await page.locator('.christmas330-ornaments').isVisible());assert.ok(await band.evaluate(n=>n.getBoundingClientRect().height>=90));
  await page.locator('#serverCpu312').waitFor();await page.waitForFunction(()=>document.querySelector('#serverCpu312').textContent==='22%');
  assert.equal(await page.locator('#serverMem312').innerText(),'63%');await page.locator('summary').filter({hasText:'ランキング取得・更新履歴'}).click();assert.equal(await page.locator('#serverHistory312 [role=listitem]').count(),2);assert.match(await page.locator('#serverHistory312').innerText(),/更新待ち/);
  assert.equal(await page.locator('#christmasSnow309').isVisible(),true);assert.equal(await page.locator('#christmasSnow309 i').count(),14);assert.match(await page.locator('#clock309').innerText(),/2026\/12\/25/);assert.doesNotMatch(await page.locator('.brand-subtitle').first().innerText(),/試験版/);
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('#christmasSnow309').isVisible(),false);await page.emulateMedia({reducedMotion:'no-preference'});
  for(const w of [1480,390,320]){
   await page.setViewportSize({width:w,height:850});
   await check('christmas',/クリスマス/);
   await page.getByRole('button',{name:'Kick',exact:true}).click();
   assert.equal(await page.locator('body').getAttribute('data-platform'),'kick');
   await check('christmas',/クリスマス/);
   await page.getByRole('button',{name:'ニコニコ生放送',exact:true}).click();
   assert.equal(await page.locator('body').getAttribute('data-platform'),'nico');
  }
  await page.locator('#christmasMusicPlayer331').scrollIntoViewIfNeeded();
  const player=page.locator('#christmasMusicPlayer331 iframe');
  await player.waitFor();
  await page.waitForFunction(()=>document.querySelector('#christmasMusicPlayer331 iframe')!==null);
  for(const w of [1480,390,320]){
   await page.setViewportSize({width:w,height:850});
   const box=await player.boundingBox();assert.ok(box.width>=200&&box.height>=200);await check('christmas',/クリスマス/);
  }
  assert.equal(musicRequests.length,1);assert.equal(musicRequests[0].searchParams.get('autoplay'),'1');assert.equal(musicRequests[0].searchParams.get('loop'),'1');assert.equal(musicRequests[0].pathname,'/embed/YiESGPWBTzw');assert.equal(musicRequests[0].searchParams.get('playlist'),'YiESGPWBTzw');assert.equal(musicRequests[0].searchParams.get('controls'),'1');
  await page.clock.fastForward(200);await page.waitForFunction(()=>document.querySelector('#christmasMusicStatus333').textContent.includes('音声付き自動再生を停止'));
  await page.locator('#christmasMusicStart331').click();assert.equal(await page.evaluate(()=>window.testMusicUnmuted),true);assert.match(await page.locator('#christmasMusicStatus333').innerText(),/再生中|再生を開始/);
  await page.locator('#christmasMusicStop331').click();assert.equal(await player.count(),0);await page.clock.fastForward(1500);assert.equal(await player.count(),0);
  await page.locator('#christmasMusicStart331').click();await player.waitFor();
  // Simulate returning to an open tab without reloading, including two JST boundaries.
  for(const [stamp,theme,phrase] of [
   ['2026-12-25T15:00:00Z',null,null],['2026-12-30T15:00:00Z','year-end',/大晦日/],
   ['2026-12-31T15:00:00Z','new-year',/お正月/],
   ['2027-01-03T15:00:00Z',null,null],
   ['2027-07-06T15:00:00Z','tanabata',/七夕/],
   ['2027-10-24T15:00:00Z','halloween',/ハロウィン/],
   ['2027-10-31T15:00:00Z',null,null]
  ]){
   await page.clock.setFixedTime(new Date(stamp));
   await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
   await check(theme,phrase);assert.equal(await page.locator('#christmasMusic331').isVisible(),false);assert.equal(await player.count(),0);assert.equal(await page.locator('#christmasSnow309').isVisible(),false);assert.equal(await page.locator('.christmas330-ornaments').isVisible(),false);
  }
  // Automatic holiday start/end while the live page stays open, no reload.
  await page.clock.setSystemTime(new Date('2027-12-23T14:59:59Z'));await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));await check(null,null);await page.clock.fastForward(1300);await check('christmas',/クリスマス特別仕様/);await page.locator('#christmasMusicPlayer331').scrollIntoViewIfNeeded();await player.waitFor();
  await page.clock.setSystemTime(new Date('2027-12-25T14:59:59Z'));await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));await check('christmas',/クリスマス特別仕様/);await page.clock.fastForward(1300);await check(null,null);assert.equal(await page.locator('#christmasSnow309').isVisible(),false);assert.equal(await player.count(),0);assert.equal(await page.locator('#christmasMusic331').isVisible(),false);
  // Set browser's actual simulated clock to 1 second before JST midnight, then let the
  // one seasonal timer fire. This is independent of pageshow and browser timezone.
  await page.clock.setSystemTime(new Date('2027-12-31T14:59:59Z'));
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
  await check('year-end',/大晦日/);
  await page.clock.fastForward(1300);
  await check('new-year',/お正月/);
  assert.deepEqual(errors,[]);
  console.log('v23 seasonal: JST boundaries, annual recurrence, automatic midnight/return, both platforms and 320/390/1480px passed');
 }finally{await context.close();}
};
