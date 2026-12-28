const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const pageSource=fs.readFileSync('rankings/combined-581.html','utf8');
const v23=fs.readFileSync('rankings/v23.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
assert(v23.includes('href="/rankings/next/combined" class="combined-tab581"'));
assert(worker.includes('url.pathname==="/rankings/next/combined"')&&worker.includes('combinedRanking581'));
const script=pageSource.match(/<script>([\s\S]*?)<\/script>/)[1],model=script.slice(0,script.indexOf('const nameOf='));
const {compareMix}=new Function(model+'return {compareMix}')();
const now=Date.now();
function frame(p,nums,act,at=now){return {status:'ok',home:true,fetchedAt:new Date(at).toISOString(),entries:nums.map((v,i)=>({id:p==='nico'?'lv'+(100000+i):'kick'+i,name:p+'配信者'+i,title:'テスト番組',startedAt:now-1200000,nicoConcurrentEstimate:{value:v,at},viewers:v,activitySampleEnd:at/1000,active10m:act[i],activeWindowSeconds:600,activeSampledAt:at,activeUsers:act[i],activePartial:false}))};}
const frames={nico:frame('nico',[10,20,30,40,50],[1,2,3,4,5]),kick:frame('kick',[1000,2000,3000,4000,5000],[2,4,6,8,10])};
let out=compareMix(frames,'all',now);assert.equal(out.ranked.length,10);assert.deepEqual(out.ranked.map(x=>x.rank),[1,1,3,3,5,5,7,7,9,9]);assert.equal(out.ranked[0].score,100);assert.equal(out.ranked.at(-1).score,0);
let altered=structuredClone(frames);altered.kick.entries[4].activePartial=true;assert.equal(compareMix(altered,'all',now).ranked.length,0);assert.equal(compareMix(altered,'aud',now).ranked.length,10);
altered=structuredClone(frames);altered.kick.entries[0].viewers=null;assert.equal(compareMix(altered,'aud',now).ranked.length,0);assert.equal(compareMix(altered,'act',now).ranked.length,10);
altered=structuredClone(frames);altered.kick.entries[0].viewerObservationVerified287=false;assert.equal(compareMix(altered,'all',now).ranked.length,0);
altered=structuredClone(frames);altered.nico.stale=true;assert.equal(compareMix(altered,'all',now).ranked.length,0);
altered=structuredClone(frames);altered.kick.fetchedAt=new Date(now-100000).toISOString();assert.equal(compareMix(altered,'all',now).ranked.length,0);
altered=structuredClone(frames);altered.kick.entries[0].startedAt=now-10000;assert.equal(compareMix(altered,'act',now).ranked.length,0);
altered=structuredClone(frames);for(const p of ['nico','kick'])for(const r of altered[p].entries){r.viewers=1;r.nicoConcurrentEstimate.value=1;r.active10m=r.activeUsers=0;}assert(compareMix(altered,'all',now).ranked.every(r=>r.score===50&&r.rank===1));
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{for(const width of [1440,800,390]){
  const page=await browser.newPage({viewport:{width,height:900}});let hits=0;
  await page.route('https://fixture.test/**',route=>{if(route.request().url().endsWith('/api/home-ranking-data')){hits++;return route.fulfill({json:{status:'ok',frames}});}return route.fulfill({contentType:'text/html',body:pageSource});});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('https://fixture.test/rankings/next/combined');
  await page.locator('#ranked li').first().waitFor();
  assert.equal(await page.locator('#ranked li').count(),10);assert.equal(hits,1);assert.equal(await page.getByRole('button',{name:'視聴規模'}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'総合（50:50）'}).click();assert.equal(await page.locator('#ranked li').count(),10);assert.equal(hits,1);
  assert.equal(await page.getByText('ニコニコ生放送',{exact:true}).count(),1);
  assert(await page.locator('#ranked li a[href^="https://kick.com/"]').count());
  assert(await page.locator('#ranked li a[href^="https://live.nicovideo.jp/"]').count());
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.getByRole('button',{name:'コメント活動'}).click();assert.equal(await page.locator('#ranked li').count(),10);assert.equal(hits,1);
  assert.equal(errors.length,0);await page.close();
 }const page=await browser.newPage();await page.route('https://fixture.test/**',r=>r.request().url().endsWith('/api/home-ranking-data')?r.fulfill({json:{status:'unavailable',frames:{}}}):r.fulfill({contentType:'text/html',body:pageSource}));await page.goto('https://fixture.test/rankings/next/combined');await page.getByText('最新データ取得待ち。',{exact:false}).waitFor();assert.equal(await page.locator('#ranked li').count(),0);await page.close();
 }finally{await browser.close();}
 console.log('Combined ranking fairness, ties, missing/stale evidence, separate tabs, official links and 3 widths PASS');
})().catch(e=>{console.error(e);process.exit(1)});
