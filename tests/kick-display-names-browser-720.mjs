import {chromium} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {kickFrameNames720,kickDirectoryNames720} from '../rankings/kick-display-names-720.mjs';
const rank=fs.readFileSync('rankings/v23.html','utf8'),search=fs.readFileSync('rankings/creator-search.html','utf8'),creator=fs.readFileSync('rankings/creator.html','utf8');
const now=Date.now(),at=new Date(now).toISOString(),start=new Date(now-600000).toISOString(),entry={id:'doku_m',viewerBroadcasterId288:57834074,name:'doku_M',kickOriginalName:'doku_M',title:'fixture',viewers:50,live:true,startedAt:start,home:true,overallScore:90,viewerObservationVerified287:true,viewerObservedAt287:now};
const kick={status:'ok',home:true,stale:false,fetchedAt:at,entries:[entry]},nico={status:'ok',home:true,stale:false,fetchedAt:at,entries:[]},frame=kickFrameNames720({status:'ok',homeConnected:true,checkedAt:now,frames:{kick,nico}});
const directory=kickDirectoryNames720({status:'ok',platform:'kick',rows:[{id:'u57834074',platform:'kick',slug:'doku_m',name:'doku_M',lastSeen:now,lastStream:now}],nextCursor:null,indexComplete:true},'kick');
const records=kickDirectoryNames720({status:'ok',platform:'kick',profile:{slug:'doku_m',name:'doku_M',official:'https://kick.com/doku_m'},rows:[],nextCursor:null},'kick','u57834074');
const browser=await chromium.launch({headless:true});
try{for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}});
 await page.route('**/*',r=>{const u=new URL(r.request().url());
 if(u.pathname.startsWith('/rankings/next'))return r.fulfill({contentType:'text/html',body:rank});
 if(u.pathname==='/rankings/creator-search')return r.fulfill({contentType:'text/html',body:search});
 if(u.pathname==='/rankings/creator')return r.fulfill({contentType:'text/html',body:creator});
 if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:frame});
 if(u.pathname==='/api/rankings/kick')return r.fulfill({json:frame.frames.kick});
 if(u.pathname==='/api/creator-search')return r.fulfill({json:directory});
 if(u.pathname==='/api/creator-records')return r.fulfill({json:records});
 if(r.request().resourceType()==='image')return r.abort();
 return r.fulfill({json:{status:'unavailable',rows:[]}});
 });
 await page.goto('https://fixture.test/rankings/next/kick');await page.locator('button[data-platform=kick]').click();const a=page.locator('.account-line a').filter({hasText:'どくＭ'}).first();await a.waitFor();assert.match(await a.getAttribute('href'),/platform=kick.*slug=doku_m/);await page.getByText('@doku_m ｜ 照合済み表示名',{exact:true}).first().waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.goto('https://fixture.test/rankings/creator-search?platform=kick&q=%E3%81%A9%E3%81%8FM');const row=page.locator('[data-creator-id=u57834074]');await row.waitFor();assert.equal(await row.locator('.name').innerText(),'どくＭ');assert.match(await row.innerText(),/@doku_m.*照合済み表示名/s);assert.match(await row.getAttribute('href'),/id=u57834074.*slug=doku_m/);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.goto('https://fixture.test/rankings/creator?platform=kick&id=u57834074&slug=doku_m');await page.waitForFunction(()=>document.querySelector('#name')?.textContent==='どくＭ');assert.match(await page.locator('#kickNameReference720').innerText(),/@doku_m.*照合済み表示名/);assert.equal(await page.locator('#official').getAttribute('href'),'https://kick.com/doku_m');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.close();console.log('PASS Kick display name ranking/search/creator',width);
}}finally{await browser.close();}
