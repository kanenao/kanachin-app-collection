import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {publicHomeHealth680} from '../rankings/home-status-public-680.mjs';
const html=fs.readFileSync('index.html','utf8'),script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(s=>s.includes('publicHealthUrl904'));
assert.ok(script);assert.match(html,/id="portalIncident904"/);assert.match(html,/サーバー障害のお詫び/);assert.match(html,/href="\/rankings\/next#incidentNotice903"/);
const t=Date.now(),iso=new Date(t-1000).toISOString();
const healthy={server:'LIVE Ranking Server',mode:'hybrid-v1.4.2',status:'OK',updatedAt:iso,niconicoFetchedAt:iso,kickFetchedAt:iso,niconicoStale:false,kickStale:false,niconicoSource:'ニコニコ生放送・公式直接取得',kickSource:'Kick公式API',niconico:69,kick:50};
const healthFn=vm.runInNewContext(script.slice(script.indexOf(' function directHealth904'),script.indexOf(' async function readPublic904'))+';directHealth904',{Date,Number});
for(const f of [healthy,{...healthy,kickStale:true},{...healthy,kick:0},{...healthy,status:'partial'},{...healthy,status:'pending'},{...healthy,status:'maintenance'},{...healthy,niconicoFetchedAt:null},{...healthy,updatedAt:new Date(t-60000).toISOString()},{...healthy,kickFetchedAt:new Date(t-241000).toISOString()}]){
 const actual=JSON.parse(JSON.stringify(healthFn(f,t)));assert.deepEqual(actual.publicHealth680,publicHomeHealth680(f,t));
 assert.equal(actual.rankingReady,f.status!=='maintenance'&&actual.publicHealth680.nico.state==='healthy'&&actual.publicHealth680.kick.state==='healthy'&&['OK','partial'].includes(f.status));
}
assert.throws(()=>healthFn({...healthy,server:'unknown'},t));
const tick=()=>new Promise(r=>setImmediate(r));
const direct='https://kane-nao.tail7d733c.ts.net/health?summary=1';
async function scenario(responses,host='kanachin-app-collection.kanenao0224.workers.dev'){
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{parentElement:{dataset:{}},textContent:'',hidden:false,removeAttribute(){}});return nodes.get(id);};
 let timer,hidden=false,now=t;const hits=[],listeners={};
 class Clock extends Date{static now(){return now;}}
 let ctx={document:{get hidden(){return hidden},getElementById:get,addEventListener:(k,v)=>listeners[k]=v},location:{hostname:host},Date:Clock,Number,Intl,Math,TextDecoder,AbortSignal,Response,URL,rankNoticeHomeReadyUntil:0,renderRankingNotices(){},clearTimeout(){},setTimeout:(fn,ms)=>{timer={fn,ms};return 1;},fetch:async(url,opt)=>{hits.push({url,opt});if(!responses.length)throw Error('extra request');return responses.shift();}};
 vm.runInNewContext(script,ctx);await tick();await tick();
 return {nodes,get,hits,ctx,next:async()=>{assert.ok(timer);now+=timer.ms;const f=timer.fn;timer=null;await f();await tick();},timer:()=>timer,hide:()=>{hidden=true;listeners.visibilitychange();}};
}
const json=(x,status=200,headers={})=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json',...headers}});
const first=await scenario([json(healthy),json({...healthy,kickStale:true}),json({},503)]);
assert.equal(first.hits.length,1);assert.equal(first.hits[0].url,direct);assert.equal(first.hits[0].opt.credentials,'omit');assert.equal(first.get('portalHealth-home-state680').textContent,'● 接続・正常');assert.equal(first.get('portalHealth-kick-state680').textContent,'● 正常取得');
await first.next();assert.equal(first.get('portalHealth-kick-state680').textContent,'▲ 更新遅延');
await first.next();assert.match(first.get('portalHealthChecked680').textContent,/前回確認.*現在未確認/);assert.match(first.get('portalHealth-kick-time680').textContent,/前回取得/);assert.equal(first.get('portalHealth-home-state680').textContent,'● 接続未確認');assert.ok(first.timer().ms>=60000);
const denied=await scenario([json({},403)]);assert.equal(denied.hits.length,1);assert.equal(denied.timer(),undefined);assert.match(denied.get('home-ranking-maintenance-text').textContent,/接続が拒否/);
const limited=await scenario([json({},429,{'Retry-After':'300'})]);assert.ok(limited.timer().ms>=300000);
const invalid=await scenario([new Response('<html>not json</html>',{status:200,headers:{'content-type':'text/html'}})]);assert.equal(invalid.get('portalHealth-home-state680').textContent,'● 接続未確認');
const old=await scenario([json(healthFn(healthy,t))],'fixture.test');assert.equal(old.hits[0].url,'/api/home-ranking-status');assert.equal(old.get('portalHealth-home-state680').textContent,'● 接続・正常');
console.log('PASS public home projection parity; direct source; stale/error/403/429; previous timestamp and old relay fixture');
if(process.env.PORTAL_BROWSER904==='1'){
 const {chromium}=await import('playwright');const browser=await chromium.launch({headless:true});
 try{for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}});let directHits=0,relayHits=0;
  await page.route('**/*',async route=>{const url=route.request().url();if(url===direct){directHits++;return route.fulfill({status:200,headers:{'content-type':'application/json','access-control-allow-origin':'*'},body:JSON.stringify({...healthy,updatedAt:new Date().toISOString(),niconicoFetchedAt:new Date().toISOString(),kickFetchedAt:new Date().toISOString()})});}if(url==='https://kanachin-app-collection.kanenao0224.workers.dev/')return route.fulfill({contentType:'text/html',body:html});if(url.includes('/api/home-ranking-status'))relayHits++;return route.fulfill({status:503,contentType:'application/json',body:'{}'});});
  await page.goto('https://kanachin-app-collection.kanenao0224.workers.dev/');
  await page.waitForFunction(()=>document.getElementById('portalHealth-home-state680').textContent==='● 接続・正常',null,{timeout:15000});
  assert.equal(await page.locator('#portalHealth-nico-state680').innerText(),'● 正常取得');assert.equal(await page.locator('#portalHealth-kick-state680').innerText(),'● 正常取得');
  assert.ok(await page.locator('#portalIncident904').isVisible());assert.match(await page.locator('#portalIncident904').innerText(),/安全な自動復旧/);
  const bounds=await page.locator('#portalIncident904').boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1,'notice fits '+width);
  assert.equal(directHits,1);assert.equal(relayHits,0);await page.close();
 }}finally{await browser.close();}
 console.log('PASS real portal browser 1480/390/320, direct CORS route, apology and all 3 health states');
}
