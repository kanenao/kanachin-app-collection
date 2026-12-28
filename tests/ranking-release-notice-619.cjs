'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const raw=fs.readFileSync('rankings/v23.html','utf8'),now=Date.now(),A='a'.repeat(64),B='b'.repeat(64);
const v=p=>'hybrid-v0.5.'+p;
const model=raw.slice(raw.indexOf('const releaseSafeVersion619='),raw.indexOf('function releasePublicFrame619('))+raw.slice(raw.indexOf('function releaseState619('),raw.indexOf('function paintRelease619('));
const {releaseState619,releaseVersionCmp619}=new Function(model+';return {releaseState619,releaseVersionCmp619}')();
const base={home:{seen:v(240),connected:true,at:now,services:{nico:{fresh:true,at:now},kick:{fresh:true,at:now}}},target:{version:v(241),at:now},homeChecked:true,display:{},platform:'kick'};
assert.equal(releaseVersionCmp619(v(240),v(241)),-1);assert.equal(releaseVersionCmp619('hybrid-v0.5.999','hybrid-v0.6.0'),-1);
assert.equal(releaseState619(base,now).state,'updating');assert.match(releaseState619({...base,home:{...base.home,connected:false}},now).detail,/原因は断定できません/);
assert.equal(releaseState619({...base,target:null,home:{...base.home,connected:false}},now).state,'unknown');
assert.equal(releaseState619({...base,target:null,homeChangedAt:now},now).state,'recovered');assert.equal(releaseState619({...base,target:null,homeChangedAt:now,home:{...base.home,services:{nico:{fresh:false,at:now},kick:{fresh:true,at:now}}}},now).state,'updating');
assert.equal(releaseState619({...base,target:null,webPending:true},now).state,'updating');assert.equal(releaseState619({...base,target:null,webApplying:true},now).title,'お知らせ｜Web版を切替中');
assert.equal(releaseState619({...base,target:{version:v(241),at:now-190000}},now),null,'old manifest never asserts an update');
const frame=(p,stamp=Date.now(),stale=false)=>({status:'ok',home:true,stale,fetchedAt:new Date(stamp).toISOString(),entries:Array.from({length:8},(_,i)=>({id:p==='nico'?'lv12345'+i:'kickfixture'+i,name:'fixture'+i,title:'テスト番組'+i,startedAt:new Date(now-3600000).toISOString(),overallScore:80-i,viewers:110-i*5,visitors:110-i*5,comments:55-i,gift:10,advertising:20,extraSecret:'never-store'}))});
(async()=>{
 const {rankingReleaseStatus619,manifestVersion619}=await import('../rankings/ranking-release-status-619.mjs');
 const manifest={schema:1,channel:'stable',version:'0.5.241',bundle:'v0.5.241.json',sha256:'a'.repeat(64)};
 assert.equal(manifestVersion619(manifest),v(241));assert.equal(manifestVersion619({...manifest,bundle:'other.json'}),null);
 let calls=0,db=null,clock=now;const cache={match:async()=>db&&db.clone(),put:async(k,r)=>{db=r.clone()}},fetcher=async(u)=>{calls++;assert.equal(u,'https://raw.githubusercontent.com/kanenao/kanachin-app-collection/main/live-ranking-updates/manifest.json');return new Response(JSON.stringify(manifest));},req=new Request('https://fixture.local/api/ranking-release-status');
 const x=await rankingReleaseStatus619(req,{cache,fetcher,clock:()=>clock});const first=await x.json();assert.equal(first.stableVersion,v(241));assert.equal(first.source,'live-manifest');await rankingReleaseStatus619(req,{cache,fetcher,clock:()=>clock});assert.equal(calls,1);
 clock+=61000;const unavailable=await rankingReleaseStatus619(req,{cache,fetcher:()=>{throw Error()},clock:()=>clock});assert.equal((await unavailable.json()).status,'unavailable');clock+=16000;const bundled=await rankingReleaseStatus619(req,{cache,fetcher:()=>{throw Error()},clock:()=>clock,bundledManifest:manifest});const fallback=await bundled.json();assert.equal(fallback.stableVersion,v(241));assert.equal(fallback.source,'web-build-manifest');
 const {withRankingUiVersion565}=await import('../rankings/ranking-ui-version-565.mjs'),{rankingEntryHtml541}=await import('../rankings/ranking-platform-route-541.mjs');
 const html=raw.replace('WEB_UI_CHECK_565=60000,WEB_UI_CONFIRM_565=15000,WEB_UI_IDLE_565=12000','WEB_UI_CHECK_565=500,WEB_UI_CONFIRM_565=100,WEB_UI_IDLE_565=250');
 const b=await chromium.launch({headless:true});try{for(const width of [1480,390,320]){
  let liveVersion=v(240),target=v(241),homeFail=false,partial=false,empty=false,stamp=Date.now(),navs=0,available=A,served=A;
  const page=await b.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.pathname.startsWith('/rankings/next')){navs++;return route.fulfill({contentType:'text/html',body:rankingEntryHtml541(withRankingUiVersion565(html,served),u)});}
   if(u.pathname==='/api/ranking-ui-version')return route.fulfill({json:{schema:1,status:'ok',version:available}});
   if(u.pathname==='/api/ranking-release-status')return route.fulfill({json:{schema:1,status:'ok',stableVersion:target,checkedAt:Date.now()}});
   if(u.pathname==='/api/home-ranking-data'){if(homeFail)return route.fulfill({status:503,json:{status:'unavailable'}});const n=frame('nico',stamp,partial),k=frame('kick',stamp);if(empty){n.entries=[];n.stale=false;}return route.fulfill({json:{status:'ok',serverInfo:{version:liveVersion,nico:{count:n.entries.length,stale:n.stale,fetchedAt:n.fetchedAt},kick:{count:8,stale:k.stale,fetchedAt:k.fetchedAt}},frames:{nico:n,kick:k}}});}
   if(u.pathname==='/api/ranking-fallback')return route.fulfill({status:503,json:{status:'unavailable'}});
   return route.fulfill({json:{status:'unavailable'}});
  });
  try{
   await page.goto('https://fixture.local/rankings/next/kick');
   await page.locator('#releaseNotice619').getByText('お知らせ｜自宅サーバー新版の配布を確認',{exact:true}).waitFor({timeout:20000});await page.locator('#rows').getByText('fixture0',{exact:true}).first().waitFor();
   const cached=await page.evaluate(()=>sessionStorage.getItem('kanachin-ranking-last-good619'));assert(cached.includes('fixture0'));assert(!cached.includes('extraSecret'));
   homeFail=true;await page.locator('#refresh').click();await page.waitForFunction(()=>document.querySelector('#releaseDetail619').innerText.includes('接続・適用状況未確認'));
   assert.match(await page.locator('#releaseServices619').innerText(),/Kick：前回取得/);
   // Manual refresh of HTML during the outage, including on mobile.
   await page.reload();await page.locator('#rows').getByText('fixture0',{exact:true}).first().waitFor({timeout:16000});await page.waitForFunction(()=>document.querySelector('#releaseServices619').innerText.includes('Kick：前回取得'));
   assert.match(await page.locator('#source').innerText(),/前回取得/);assert.match(await page.locator('#rows').innerText(),/現在の配信状態未確認/);
   assert.equal(await page.locator('#rows button').filter({hasText:/サイト内LIVE|サイト内で視聴/}).count(),0);
   liveVersion=v(241);homeFail=false;partial=true;stamp=Date.now();await page.locator('#refresh').click();
   await page.waitForFunction(()=>document.querySelector('#releaseTitle619').innerText.includes('ランキング再取得中'));if(width===1480)assert.match(await page.locator('#releaseServices619').innerText(),/ニコニコ：前回取得/);
   partial=false;empty=true;stamp=Date.now();await page.locator('#refresh').click();await page.waitForFunction(()=>document.querySelector('#releaseTitle619').innerText.includes('ランキング再取得中'));if(width===1480)assert.match(await page.locator('#releaseServices619').innerText(),/ニコニコ：前回取得/);
   empty=false;stamp=Date.now();await page.locator('#refresh').click();await page.waitForFunction(()=>document.querySelector('#releaseNotice619').dataset.state==='recovered');
   assert.match(await page.locator('#releaseTitle619').innerText(),/取得復旧/);assert.match(await page.locator('#source').innerText(),/自宅サーバー連携/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   // A confirmed Web fingerprint reload may happen while home is unreachable.
   homeFail=true;available=B;served=B;const oldNav=navs;await page.evaluate(()=>document.activeElement?.blur());await page.waitForFunction(()=>document.querySelector('meta[name="kanachin-ranking-ui-version"]').content==='b'.repeat(64),null,{timeout:25000});assert.equal(navs,oldNav+1);await page.locator('#rows').getByText('fixture0',{exact:true}).first().waitFor();await page.waitForFunction(()=>document.querySelector('#releaseTitle619').innerText.includes('Web版更新を確認'));assert.match(await page.locator('#source').innerText(),/前回取得/);
   // Expiration removes old rows; no invented current status.
   await page.evaluate(()=>{const k='kanachin-ranking-last-good619',d=JSON.parse(sessionStorage.getItem(k));for(const f of Object.values(d.frames))f.fetchedAt=new Date(Date.now()-901000).toISOString();sessionStorage.setItem(k,JSON.stringify(d));});
   await page.reload();await page.waitForFunction(()=>document.querySelector('#releaseNotice619').dataset.state==='unknown');assert.equal(await page.locator('#rows').getByText('fixture0',{exact:true}).count(),0);
   assert.deepEqual(errors,[]);console.log('Manifest, outage, stale reload, partial recovery, expiry',width,'PASS');
  }finally{await page.close();}
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
