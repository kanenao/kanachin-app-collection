import assert from 'node:assert/strict';
import {startHomeWeb902,createHomeWeb902,buildSharedWorker902} from '../tools/home-web-902.mjs';
const t=Date.now(),iso=new Date(t).toISOString();
const snapshot={server:'LIVE Ranking Server',mode:'hybrid-v1.4.2',status:'OK',updatedAt:iso,niconicoSource:'ニコニコ生放送・公式直接取得',kickSource:'Kick公式API',niconicoFetchedAt:iso,kickFetchedAt:iso,niconicoStale:false,kickStale:false,niconicoScoreMetrics:['visitors','comments','gift'],kickScoreMetrics:['viewers'],scoreMethod:'Nico adaptive',niconico:[{id:'lv12345678',name:'fixture Nico',title:'fixture',momentumScore:12,visitors:24,comments:3,advertising:null,gift:0,startedAt:new Date(t-30000).toISOString(),scoreTotal:5,scoreUsed:3}],kick:[{id:'fixturekick',name:'fixture Kick',title:'fixture',viewers:17,momentumScore:10,startedAt:new Date(t-30000).toISOString(),scoreUsed:1,scoreTotal:7}]};
const originalFetch=globalThis.fetch,hits=[],archive={status:'ok',rows:[{test:'saved-history',at:t-86400000}],nextCursor:null};
const mock=async(input,init)=>{const u=new URL(String(input));hits.push({url:u.href,method:init.method});assert.equal(init.method,'GET');assert.equal(new Headers(init.headers).has('authorization'),false);assert.equal(new Headers(init.headers).has('cookie'),false);
 if(u.origin==='http://127.0.0.1:3001'&&u.pathname==='/api/rankings/compact')return Response.json(snapshot);
 if(u.origin==='http://127.0.0.1:3001'&&u.pathname==='/api/home-archive/kick-viewer-rank-archive')return Response.json(archive);
 if(u.origin==='http://127.0.0.1:3001'&&u.pathname==='/api/home-archive/annual-ranking')return Response.json({status:'waiting'});
 if(u.origin==='https://kanachin-app-collection.kanenao0224.workers.dev'&&u.pathname==='/api/national-weather')return Response.json({status:'ok',rows:[]});
 throw Error('unexpected upstream '+u);
};
const built=await buildSharedWorker902();
const server=await startHomeWeb902({port:19402,fetchImpl:mock,webFallback:false,buildCode:built});
try{
 const get=p=>originalFetch('http://127.0.0.1:19402'+p);
 for(const path of ['/dashboard','/rankings/next','/rankings/next/kick','/rankings/next/niconico','/rankings/next/combined']){
  const r=await get(path);assert.equal(r.status,200,path);assert.equal(r.headers.get('x-home-frontend'),'v23-shared-readonly');
  const html=await r.text();assert.match(html,/ランキング/);if(path!=='/rankings/next/combined'){assert.match(html,/rankPollInterval901/);assert.match(html,/api\/home-ranking-data/);assert.match(html,/id="incidentNotice903"/);assert.match(html,/サーバー障害のお詫び/);assert.match(html,/30分ごとの自動監視/);assert.match(html,/id="releaseNotice619"/);}
 }
 let r=await get('/api/home-ranking-data');assert.equal(r.status,200);const f=await r.json();assert.equal(f.status,'ok');assert.equal(f.frames.nico.entries[0].id,'lv12345678');assert.equal(f.frames.nico.entries[0].gift,0);assert.equal(f.frames.nico.entries[0].advertising,null);assert.equal(f.frames.kick.entries[0].viewers,17);
 r=await get('/api/kick-viewer-rank-archive');assert.equal(r.status,200);assert.deepEqual(await r.json(),archive);
 r=await get('/api/annual-ranking?platform=nico&kind=ad&mode=points&year=2026');assert.equal(r.status,200);assert.equal((await r.json()).status,'waiting');
 assert.equal((await get('/api/national-weather')).status,503);
 assert.equal((await get('/api/home-archive/secret')).status,404);
 assert.equal((await get('/api/kick-webhook')).status,404);
 assert.equal((await originalFetch('http://127.0.0.1:19402/api/home-ranking-data',{method:'POST'})).status,405);
 assert.equal(hits.filter(x=>x.url.includes('workers.dev')).length,0);
 assert.ok(hits.some(x=>x.url.includes('/api/rankings/compact')));assert.ok(hits.some(x=>x.url.includes('/api/home-archive/kick-viewer-rank-archive')));assert.ok(hits.some(x=>x.url.includes('/api/home-archive/annual-ranking')));
 if(process.env.HOME_WEB_BROWSER==='1'){
  const {chromium}=await import('playwright');
  const browser=await chromium.launch({headless:true,...(process.env.HOME_WEB_CHROMIUM?{executablePath:process.env.HOME_WEB_CHROMIUM}:{})});
  try {for(const width of [1480,390,320]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   await page.goto('http://127.0.0.1:19402/dashboard');
   await page.locator('#rows').getByText('fixture Nico',{exact:false}).first().waitFor({timeout:15000});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'nico '+width);
   const notice=page.locator('#incidentNotice903');
   assert.ok(await notice.isVisible(),'incident visible '+width);
   assert.match(await notice.innerText(),/ご迷惑をおかけし/);
   assert.equal(await notice.locator('details').getAttribute('open'),null);
   await notice.locator('summary').click();
   assert.ok(await notice.locator('details').evaluate(e=>e.open));
   assert.match(await notice.innerText(),/未取得データは推測で補わず/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'expanded notice '+width);
   await notice.locator('summary').click();
   assert.equal(await notice.locator('details').getAttribute('open'),null);
   await page.goto('http://127.0.0.1:19402/rankings/next/kick');
   await page.locator('#rows').getByText('fixture Kick',{exact:false}).first().waitFor({timeout:15000});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'kick '+width);
   assert.ok(await page.locator('#incidentNotice903').isVisible(),'kick notice '+width);
   await page.close();
  }}finally{await browser.close();}
  console.log('PASS V23 PC and mobile, both live rows via the real HTTP entrypoint');
 }
 console.log('PASS shared V23 HTML, both live frames, null/zero, historic and annual read-only relay; no cloud calls or writes');
}finally{await new Promise(resolve=>server.close(resolve));}
const app=await createHomeWeb902({fetchImpl:mock,webFallback:true,buildCode:built});
try{
 const r=await app.handle(new Request('http://fixture.test/api/national-weather',{headers:{authorization:'ignored',cookie:'ignored'}}));assert.equal(r.status,200);assert.equal(r.headers.get('x-ranking-source'),'cloudflare-public');
 const repeat=await app.handle(new Request('http://fixture.test/api/national-weather'));assert.equal(repeat.status,200);
 assert.equal(hits.filter(x=>x.url.includes('workers.dev')).length,1);assert.equal((await app.handle(new Request('http://fixture.test/api/board/write'))).status,404);console.log('PASS explicit optional cloud read-only cache, no private headers, no caller-controlled destinations');
}finally{app.close();}
