'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const html=fs.readFileSync('/tmp/safe-gift-home184.html','utf8'),start=html.indexOf('let activeNicoPreview148=null'),end=html.indexOf('let catalogLast142',start);
 assert.ok(start>=0&&end>start,'preview script in generated dashboard');
 const script=html.slice(start,end);
 const css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).join('\n');
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[],calls=[];
  page.on('pageerror',e=>errors.push(e.message));
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aC3sAAAAASUVORK5CYII=','base64');
  await page.route('https://ranking.test/**',async route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/api/thumbnail'){calls.push(url.searchParams.get('platform'));if(calls.length===2)return route.abort();return route.fulfill({contentType:'image/png',body:png});}
   return route.fulfill({contentType:'text/html',body:'<!doctype html><style>'+css+' .fixture{position:relative;width:160px;height:90px;margin:20px;}</style><div class="fixture rank-thumbbox" id="nico"></div><div class="fixture rank-thumbbox" id="kick"></div>'});
  });
  await page.goto('https://ranking.test/');
  await page.addScriptTag({content:"function el(tag,value,cls){const e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;return e;}\n"+script});
  await page.evaluate(()=>{
   window.nicoRow={id:'lv123456',thumbnail:'https://asset1.dlive.nicovideo.jp/abcd/0123456789abcdef01234567/screenshot/123/thumbnail-160x90/screenshot.jpg'};
   window.kickRow={id:'fixture',startedAt:'2026-11-29T00:00:00Z',thumbnail:'https://images.kick.com/video_thumbnails/fixture.webp'};
   bindNicoPreview148('niconico',nicoRow,document.getElementById('nico'));bindKickPreview153('kick',kickRow,document.getElementById('kick'));
  });
  await page.clock.install();
  const n=page.locator('#nico'),k=page.locator('#kick'),overlay='.nico-preview-image-148',label='.nico-preview-label-148';
  const size=await n.boundingBox();await n.hover();await n.locator(overlay).waitFor();
  await page.clock.runFor(3100);await page.waitForFunction(()=>document.querySelector('#nico .nico-preview-label-148')?.textContent.includes('再取得中'));
  assert.equal(await n.locator(overlay).count(),1,'last good frame remains on failure');
  await page.clock.runFor(6100);await page.waitForFunction(()=>document.querySelector('#nico .nico-preview-label-148')?.textContent==='コマ送り');
  assert.equal(calls.filter(x=>x==='niconico').length,3);
  assert.equal((await n.boundingBox()).width,size.width);
  await page.clock.runFor(15000);await page.waitForFunction(()=>document.querySelector('#nico .nico-preview-label-148')?.textContent.includes('同じ画像'));await page.clock.fastForward(45000);assert.equal(await n.locator(label).count(),1,'Nico preview continues beyond one minute');await page.clock.fastForward(60000);assert.equal(await n.locator(label).count(),0,'two minute deadline');
  await k.hover();await k.locator(overlay).waitFor();await page.clock.fastForward(61000);assert.equal(await k.locator(label).count(),1,'Kick continues beyond one minute');await page.clock.fastForward(59000);assert.equal(await k.locator(label).count(),0,'Kick two minute deadline');await page.mouse.move(600,600);await k.hover();await k.locator(overlay).waitFor();await page.evaluate(()=>bindKickPreview153('kick',{...kickRow,startedAt:'2026-11-29T01:00:00Z'},document.getElementById('kick')));
  assert.equal(await k.locator(label).count(),0,'new stream clears previous preview');
  await page.mouse.move(600,600);await k.hover();await k.locator(overlay).waitFor();await page.mouse.move(600,600);assert.equal(await k.locator(label).count(),0,'pointer leave stops preview');
  await page.evaluate(()=>document.getElementById('nico').dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch'})));await n.locator(overlay).waitFor();
  await page.evaluate(()=>document.getElementById('nico').dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch'})));assert.equal(await n.locator(label).count(),0,'touch toggles preview');
  assert.deepEqual(errors,[]);assert.ok(calls.includes('kick'));console.log('Chromium Nico/Kick preview: recovery, deadline, fixed size, stream reset, pointer and touch passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
