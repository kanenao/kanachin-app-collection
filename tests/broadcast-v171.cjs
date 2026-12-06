'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
 const html=fs.readFileSync(process.argv[2],'utf8'),now=Date.now();let phase=0;
 const frame=(kind)=>{const a={id:kind==='kick'?'alpha':'lv123',person:kind==='kick'?'alpha':'u1',name:'A',started:now-600000,points:1000,rank:1},b={id:kind==='kick'?'beta':'lv456',person:kind==='kick'?'beta':'u2',name:'B',started:now-600000,points:900,rank:2};return {status:'ok',at:now+phase*5000,rows:phase===1?[{...b,rank:1,points:1200},{...a,rank:2}]:[a,b]};};
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.pathname==='/broadcast')return route.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/broadcast-rank')return route.fulfill({json:frame(u.searchParams.get('kind'))});if(u.pathname==='/api/broadcast-history')return route.fulfill({json:{status:'ok',rows:[{id:'lv123',started:now-600000,at:now,rank:2,points:1000}],stats:{best:2,worst:2,samples:1},nextBefore:null}});return route.abort();});
 await page.goto('http://fixture.test/broadcast');await page.waitForSelector('.rankrow');assert.equal(await page.locator('.rankrow').count(),2);
 const b=page.getByRole('button',{name:'Bの順位履歴'});await b.click();await page.waitForFunction(()=>document.querySelector('#person').textContent==='B'&&document.querySelectorAll('#history .hist').length===1);await b.evaluate(n=>{window.oldB=n;});
 phase=1;await page.waitForFunction(()=>window.oldB?.querySelector('.rank')?.textContent==='1位',{},{timeout:10000});assert.ok(await b.evaluate(n=>n===window.oldB));assert.match(await b.evaluate(n=>getComputedStyle(n).transitionProperty),/transform/);assert.match(await page.locator('#ticker').textContent(),/首位交代/);assert.equal(await page.locator('#current').textContent(),'1位');
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await b.evaluate(n=>getComputedStyle(n).transitionDuration),'0s');
 await page.getByRole('button',{name:'Kick',exact:true}).click();await page.waitForFunction(()=>document.body.dataset.kind==='kick'&&document.querySelectorAll('.rankrow').length===2);assert.match(await page.locator('#obsLink').getAttribute('href'),/kind=kick/);
 await page.goto('http://fixture.test/broadcast?obs=1&kind=kick');await page.waitForSelector('.rankrow');assert.ok(await page.locator('.right').isHidden());assert.equal(await page.locator('body').getAttribute('data-kind'),'kick');await page.close();
 console.log('TV ranking: stable moving row identity, selected history, leader ticker, mobile, reduced motion and Kick OBS passed');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
