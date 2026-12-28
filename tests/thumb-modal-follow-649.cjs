'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),start=now-180*60000,iso=t=>new Date(t).toISOString();
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+fkhsAAAAASUVORK5CYII=','base64');
const id=i=>i.toString(16).padStart(32,'0'),row=i=>({id:id(i),at:start+i*60000,elapsed:i*60,sourceKind:i%2?'official-live-thumbnail':undefined});
const nico={id:'lv123456',userId:'123456',name:'Nico sample',home:true,providerKind:'user',overallScore:300,visitors:50,comments:20,startedAt:iso(start),title:'Nico sample',thumbnail:''},kick={id:'fixturekick',name:'Kick sample',home:true,overallScore:300,viewers:100,startedAt:iso(start),title:'Kick sample',thumbnail:''};
const frame=entries=>({status:'ok',home:true,stale:false,fetchedAt:iso(now),entries});
(async()=>{const browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320])for(const platform of ['niconico','kick']){
 const page=await browser.newPage({viewport:{width,height:850}});let rows=Array.from({length:121},(_,i)=>row(i+1)),requests=0,hold=false;
 await page.addInitScript(()=>{window.__hidden648=false;Object.defineProperty(document,'hidden',{get:()=>window.__hidden648});});
 await page.clock.install({time:new Date(now)});
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='fixture.test')return route.abort();if(u.pathname.startsWith('/rankings/next'))return route.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/home-ranking-data')return route.fulfill({json:{status:'ok',frames:{nico:frame([nico]),kick:frame([kick])}}});
 if(u.pathname==='/api/thumb-history'){const order=u.searchParams.get('order'),isModal=!!order;if(isModal)requests++;const data=order==='asc'?rows.slice(0,120):rows.slice(-120);if(hold&&isModal)await new Promise(r=>setTimeout(r,600));try{return await route.fulfill({json:{schema:1,startedAt:start,frames:data,total:rows.length,firstAt:rows[0].at,lastAt:rows.at(-1).at,olderBefore:data[0].at>rows[0].at?data[0].at:null,newerAfter:data.at(-1).at<rows.at(-1).at?data.at(-1).at:null}})}catch{return;}}
 if(u.pathname.includes('thumbnail')||u.pathname==='/api/thumb-history-image')return route.fulfill({contentType:'image/png',body:png});return route.fulfill({json:{status:'unavailable'}});});
 const url='https://fixture.test/rankings/next/'+platform;await page.goto(url);await page.locator('#rows .thumb-button').first().waitFor();await page.locator('#rows .thumb-button').first().click();
 const dialog=page.locator('#thumbDialog'),ctl=dialog.locator('[data-thumb-follow648]'),follow=ctl.getByRole('button',{name:/最新追従|自動追従/}),first=ctl.getByRole('button',{name:'最初の保存画像へ'});
 const selected=async n=>{await page.waitForFunction(v=>document.querySelector('#thumbLarge')?.getAttribute('src')?.includes('frame='+v),id(n));};
 await selected(121);assert.equal(await follow.getAttribute('aria-pressed'),'true');assert.ok(await page.locator('#thumbGrid').evaluate(g=>g.scrollHeight-g.clientHeight-g.scrollTop<5));assert.equal(await ctl.evaluate(n=>n.parentElement.id),'thumbDialog');
 rows.push(row(122));await page.clock.fastForward(10000);await selected(122);assert.equal(requests,2);assert.match(await dialog.locator('#thumbStatus').innerText(),/出典未確認/);assert.ok(await page.locator('#thumbGrid').evaluate(g=>g.scrollHeight-g.clientHeight-g.scrollTop<5));
 await first.click();await selected(1);assert.equal(await follow.getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#thumbGrid').evaluate(g=>g.scrollTop),0);
 await page.locator('#thumbGrid button').nth(2).click();await selected(3);await first.click();await selected(1);
 const stopped=requests;await page.clock.fastForward(20000);assert.equal(requests,stopped);rows.push(row(123));await follow.click();await selected(123);
 hold=true;rows.push(row(124));await page.clock.fastForward(10000);await page.waitForFunction(()=>document.querySelector('[data-thumb-follow648] button')?.disabled);await follow.click();await selected(123);const stopped2=requests;await page.clock.fastForward(20000);assert.equal(requests,stopped2);await selected(123);hold=false;
 await follow.click();await selected(124);await page.evaluate(()=>{window.__hidden648=true;document.dispatchEvent(new Event('visibilitychange'));});const hidden=requests;rows.push(row(125));await page.clock.fastForward(20000);assert.equal(requests,hidden);await page.evaluate(()=>{window.__hidden648=false;document.dispatchEvent(new Event('visibilitychange'));});await selected(125);
 await dialog.getByRole('button',{name:'閉じる'}).click();const closed=requests;await page.clock.fastForward(20000);assert.equal(requests,closed);assert.equal(await ctl.count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.close();
 }}finally{await browser.close();}console.log('Nico Kick modal: 10s exact latest, first, internal scroll, controls visible, stop/cancel/hidden/close and 1480/390/320 PASS');})().catch(e=>{console.error(e);process.exit(1)});
