import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),html=fs.readFileSync('rankings/v23.html','utf8');
const scripts=['eewReferenceModel646','eewReferenceUi646','jmaEarthquakeScript622'].map(id=>html.match(new RegExp('<script id="'+id+'">[\\s\\S]*?<\\/script>'))?.[0]);
assert.ok(scripts.every(Boolean));const clean=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace('</body>',scripts.join('')+'</body>');
const origin='https://ranking.test',now=Date.parse('2026-12-28T22:10:00Z'),width=Number(process.env.TEST_WIDTH||1480);
const jst=at=>new Date(at+9*3600000).toISOString().replace(/-/g,'/').replace('T',' ').replace('Z','');
const make=(at,override={})=>JSON.stringify({code:556,id:'offline-test-id',time:jst(at),issue:{eventId:'offline-A',serial:'1',time:jst(at-1000)},cancelled:false,earthquake:{originTime:jst(at-5000),hypocenter:{name:'未表示地名',magnitude:8}},areas:[{pref:'架空県',name:'試験対象地域',kindCode:'10',scaleFrom:70,scaleTo:70},{pref:'非警報県',name:'対象外',kindCode:'99'}],...override});
const opts=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']}:{};const browser=await chromium.launch({headless:true,...opts});
try{
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));let websocket=null,connects=0,heads=0,clockOkay=true;
 await page.routeWebSocket('wss://api.p2pquake.net/v2/ws',ws=>{websocket=ws;connects++});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();
  if(u.pathname==='/rankings/next'&&route.request().method()==='HEAD'){heads++;return route.fulfill({status:200,headers:clockOkay?{date:new Date(now).toUTCString()}:{},body:''})}
  if(u.pathname==='/rankings/next/niconico')return route.fulfill({body:clean,contentType:'text/html'});
  if(u.pathname==='/api/jma-earthquake')return route.fulfill({contentType:'application/json',body:JSON.stringify({schema:1,status:'ok',eeW:false,currentVerified:true,asOf:now,confirmedAt:now,events:[]})});
  return route.abort();
 });
 await page.clock.install({time:new Date(now)});
 await page.goto(origin+'/rankings/next/niconico');
 const box=page.locator('#eewReference646'),button=page.locator('#eewToggle646'),status=page.locator('#eewStatus646');
 assert.equal(await box.isVisible(),false);assert.equal(await page.locator('#jmaEarthquake622').isVisible(),false);assert.equal(connects,0);assert.equal(heads,0);
 assert.match(await page.locator('#eewConsent646').innerText(),/IPアドレス/);assert.match(await page.locator('#eewConsent646').innerText(),/携帯の緊急速報を優先/);
 // Existing same-origin lock blocks the connection completely; no extra provider requests.
 await page.evaluate(()=>{window.releaseTestLock=null;window.lockHeld=false;navigator.locks.request('kanachin-eew-reference-v1',async()=>{window.lockHeld=true;await new Promise(r=>window.releaseTestLock=r);});});
 await page.waitForFunction(()=>window.lockHeld);
 await button.click();await status.getByText(/別タブが使用中/).count();await page.waitForFunction(()=>document.querySelector('#eewStatus646').innerText.includes('別タブが使用中'));
 assert.equal(heads,0);assert.equal(connects,0);assert.equal(await box.isVisible(),false);
 await button.click();await page.evaluate(()=>window.releaseTestLock());
 await button.click();await page.waitForFunction(()=>document.querySelector('#eewStatus646').innerText.includes('P2P参考接続中'));
 assert.equal(heads,1);assert.equal(connects,1);assert.equal(await box.isVisible(),false);
 await page.clock.fastForward(3000);
 const at=now+3000;
 websocket.send(make(at-60000));websocket.send(make(at,{id:'offline-training',test:true}));websocket.send(make(at,{id:'offline-551',code:551}));
 await page.waitForTimeout(100);assert.equal(await box.isVisible(),false);
 websocket.send(make(at));await box.getByText('架空県｜試験対象地域',{exact:true}).waitFor();
 assert.equal(await page.locator('#jmaEarthquake622').isVisible(),false);
 assert.doesNotMatch(await box.innerText(),/非警報県|未表示地名|M 8|震度7/);
 assert.match(await box.innerText(),/警報の代替不可/);assert.match(await box.innerText(),/公式|気象庁/);
 assert.equal(await box.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().width<=innerWidth+1),true);
 websocket.send(make(at,{id:'offline-update',issue:{eventId:'offline-A',serial:'2',time:jst(at)}}));await box.getByText('続報を参考受信',{exact:true}).waitFor();
 websocket.send(make(at,{id:'offline-cancel',cancelled:true,issue:{eventId:'offline-A',serial:'3',time:jst(at)}}));await box.getByText('取消を参考受信',{exact:true}).waitFor();
 assert.equal(await box.getByText('架空県｜試験対象地域',{exact:true}).count(),0);await page.clock.fastForward(35000);assert.equal(await box.isVisible(),false);
 websocket.close();await page.waitForFunction(()=>document.querySelector('#eewStatus646').innerText.includes('未接続'));assert.equal(await box.isVisible(),false);
 await button.click();assert.equal(await button.getAttribute('aria-pressed'),'false');assert.equal(await box.isVisible(),false);assert.equal(errors.length,0,errors.join('\n'));
 console.log('P2P reference actual ranking layout: manual consent, singleton lock, warning filtering, cancellation, no outage banner, UI fits PASS',width);
}finally{await browser.close()}
