import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
import {LEGACY_END_622,legacyRedirect622,legacyNotice622} from '../rankings/legacy-retirement-622.mjs';
assert.equal(new Date(LEGACY_END_622).toISOString(),'2026-12-31T15:00:00.000Z');
const origin='https://ranking.test';
const before=LEGACY_END_622-1, after=LEGACY_END_622;
for(const path of ['/rankings','/rankings/','/rankings/index.html','/rankings.html','/embed/rankings','/embed/rankings/','/live-ranking','/live-ranking/','/api/ranking-page','/home-ranking','/?page=rankings']){
 const sep=path.includes('?')?'&':'?';const req=new Request(origin+path+sep+'rankView=kick');
 assert.equal(legacyRedirect622(req,before),null);
 const response=legacyRedirect622(req,after);assert.equal(response.status,302);assert.equal(response.headers.get('location'),'/rankings/next/kick');assert.match(response.headers.get('cache-control'),/no-store/);
}
for(const [q,result] of [['platform=nico','niconico'],['rankView=all','combined'],['service=kick','kick'],['platform=%2F%2Fevil.invalid','']]){
 const res=legacyRedirect622(new Request(origin+'/api/ranking-page?'+q,{method:'HEAD'}),after);
 assert.equal(res.headers.get('location'),'/rankings/next'+(result?'/'+result:''));
}
for(const path of ['/','/rankings/admin','/api/home-ranking-data','/api/rankings-snapshot','/api/ranking-fallback','/rankings/next','/rankings/next/kick','/rankings/next/combined','/dashboard','/admin','/api/kick-program-archive'])
 assert.equal(legacyRedirect622(new Request(origin+path),after),null);
assert.equal(legacyRedirect622(new Request(origin+'/rankings',{method:'POST'}),after),null);
const worker=fs.readFileSync('worker.js','utf8');
assert.match(worker,/const legacyRetired622=legacyRedirect622\(request\);if\(legacyRetired622\)return legacyRetired622/);
assert.match(worker,/legacyNotice622\(transform\(withSiteRevision\(shared\?sharedDashboardShell127:rankingPageHtml\)\)/);
assert.match(worker,/legacyNotice622\(withSiteRevision\(homePageHtml\)/);
assert.match(worker,/legacyNotice622\(combinedRanking581/);
assert.match(worker,/legacyNotice622\(url\.searchParams\.get\("lite"\)/);
const top=fs.readFileSync('index.html','utf8'), next=fs.readFileSync('rankings/v23.html','utf8'), combined=fs.readFileSync('rankings/combined-581.html','utf8'), old=fs.readFileSync('rankings/index.html','utf8');
const shared=Function('return '+worker.match(/const sharedDashboardShell127=("(?:\\.|[^"\\])*");/s)[1])();
const args=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']}:{};const browser=await chromium.launch({headless:true,...args});
try{
 for(const width of [Number(process.env.TEST_WIDTH)||1480]){
  const page=await browser.newPage({viewport:{width,height:900}});
  // Keep external services out of the fixture. All scripts except the notice are disabled.
  let body='';await page.route('**/*',route=>route.request().url()===origin+'/fixture'?route.fulfill({body,contentType:'text/html'}):route.request().url().startsWith(origin+'/rankings/next')?route.fulfill({body:'new ranking',contentType:'text/html'}):route.abort());
  const testing=(html,opts)=>legacyNotice622(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''),opts);
  for(const [html,mode,isShared] of [[top,'top',false],[next,'new',false],[combined,'new',false],[old,'old',false],[shared,'old',true]]){
   body=testing(html,{mode,shared:isShared,url:new URL(origin+'/api/ranking-page?rankView=kick'),now:after-100000});
   await page.goto(origin+'/fixture');const box=page.locator('#legacyRetire622');
   assert.equal(await box.count(),1);assert.match(await box.innerText(),/2026年12月31日 23:59/);assert.match(await box.innerText(),/2027年1月1日 0:00/);
   const metrics=await box.evaluate(n=>({width:n.getBoundingClientRect().width,scroll:n.scrollWidth,client:n.clientWidth,height:n.getBoundingClientRect().height}));assert.ok(metrics.width<=width+1);assert.ok(metrics.scroll<=metrics.client+1);assert.ok(metrics.height>0);
   if(isShared){const screen=await page.locator('#screen').boundingBox();assert.ok(screen.y>=metrics.height-1);}
   if(mode!=='old'){
    body=testing(html,{mode,now:after});await page.goto(origin+'/fixture');assert.match(await page.locator('#legacyRetire622').innerText(),/終了しました/);assert.equal(await page.locator('a[data-retired-legacy622]:visible').count(),0);
    if(html===next)assert.equal(await page.locator('#eventsLink').count(),1);
   }
  }
  body=testing(shared,{mode:'old',shared:true,url:new URL(origin+'/api/ranking-page?rankView=kick'),now:after-200});
  await page.goto(origin+'/fixture');await page.waitForURL('**/rankings/next/kick',{timeout:5000});
  console.log('legacy retirement browser PASS',width);
  await page.close();
 }
}finally{await browser.close()}
