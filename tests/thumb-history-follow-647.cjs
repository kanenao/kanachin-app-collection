'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/thumb-history-page-324.html','utf8'),now=Date.now(),start=now-180*60000;
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+fkhsAAAAASUVORK5CYII=','base64');
const id=i=>i.toString(16).padStart(32,'0'),row=i=>({id:id(i),at:start+i*60000,elapsed:i*60,sourceKind:i%2?'official-live-thumbnail':undefined});
(async()=>{const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320])for(const platform of ['niconico','kick']){
 const page=await browser.newPage({viewport:{width,height:850}});let rows=Array.from({length:121},(_,i)=>row(i+1)),requests=0,hold=false;
 await page.addInitScript(()=>{window.__hidden650=false;Object.defineProperty(document,'hidden',{get:()=>window.__hidden650});});
 await page.clock.install({time:new Date(now)});
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='fixture.test')return route.abort();if(u.pathname==='/rankings/thumb-history')return route.fulfill({contentType:'text/html',body:html});
 if(u.pathname==='/api/thumb-history'){requests++;const order=u.searchParams.get('order'),data=order==='asc'?rows.slice(0,120):rows.slice(-120);if(hold)await new Promise(r=>setTimeout(r,600));try{return await route.fulfill({json:{schema:1,startedAt:start,frames:data,total:rows.length,firstAt:rows[0].at,lastAt:rows.at(-1).at,olderBefore:data[0].at>rows[0].at?data[0].at:null,newerAfter:data.at(-1).at<rows.at(-1).at?data.at(-1).at:null}})}catch{return;}}
 if(u.pathname==='/api/thumb-history-image')return route.fulfill({contentType:'image/png',body:png});return route.abort();});
 const url='https://fixture.test/rankings/thumb-history?platform='+platform+'&id='+(platform==='kick'?'sample':'lv123456')+'&start='+start;
 const selected=async n=>{await page.waitForFunction(v=>document.querySelector('#large324')?.getAttribute('src')?.includes('frame='+v),id(n));};
 await page.goto(url);await selected(121);assert.equal(await page.locator('#follow481').getAttribute('aria-pressed'),'true');assert.ok(await page.locator('#grid324').evaluate(g=>g.scrollHeight-g.clientHeight-g.scrollTop<5));
 rows.push(row(122));await page.clock.fastForward(10000);await selected(122);assert.equal(requests,2);assert.match(await page.locator('#selected324').innerText(),/出典未確認/);assert.ok(await page.locator('#grid324').evaluate(g=>g.scrollHeight-g.clientHeight-g.scrollTop<5));
 await page.locator('#first324').click();await selected(1);assert.equal(await page.locator('#follow481').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#grid324').evaluate(g=>g.scrollTop),0);
 await page.locator('#grid324 button').nth(2).click();await selected(3);await page.locator('#first324').click();await selected(1);
 const stopped=requests;await page.clock.fastForward(20000);assert.equal(requests,stopped);
 rows.push(row(123));await page.locator('#follow481').click();await selected(123);assert.equal(await page.locator('#follow481').getAttribute('aria-pressed'),'true');
 hold=true;rows.push(row(124));await page.clock.fastForward(10000);await page.waitForFunction(()=>document.querySelector('#first324').disabled);await page.locator('#follow481').click();await selected(123);const stopped2=requests;await page.clock.fastForward(20000);assert.equal(requests,stopped2);await selected(123);hold=false;
 await page.locator('#follow481').click();await selected(124);await page.evaluate(()=>{window.__hidden650=true;document.dispatchEvent(new Event('visibilitychange'));});const hidden=requests;rows.push(row(125));await page.clock.fastForward(20000);assert.equal(requests,hidden);await page.evaluate(()=>{window.__hidden650=false;document.dispatchEvent(new Event('visibilitychange'));});await selected(125);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.close();
 }}finally{await browser.close();}console.log('Nico and Kick thumbnail latest 10s follow, exact oldest/latest, scroll, OFF and hidden race; 1480/390/320 PASS');})().catch(e=>{console.error(e);process.exit(1)});
