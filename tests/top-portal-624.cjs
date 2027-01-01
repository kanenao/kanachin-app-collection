const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync('index.html','utf8');
const origin='https://example.test',release=[{tag_name:'v1.2.3',published_at:'2026-12-20T02:00:00Z',prerelease:false,draft:false,body:'- 取得精度の改善',assets:[{id:1,name:'win.zip',download_count:12}]},{tag_name:'v1.2.4-beta.1',published_at:'2026-12-22T02:00:00Z',prerelease:true,draft:false,body:'- 試験機能',assets:[]}];
const expected=['/rankings/next/niconico','/rankings/next/kick','/rankings/next/combined'];
async function setup(browser,width,at,offline=false){
 const page=await browser.newPage({viewport:{width,height:850}}),errors=[],calls=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(value=>{Date.now=()=>value;},Date.parse(at));
 await page.route('**/*',route=>{
  const u=new URL(route.request().url());calls.push(u.pathname);
  if(u.origin===origin&&u.pathname==='/')return route.fulfill({contentType:'text/html',body:html.replaceAll('__SITE_REVISION__','test-rev')});
  if(u.origin===origin&&u.pathname==='/assets/ranking-failover-907.js')return route.fulfill({contentType:'text/javascript',body:fs.readFileSync('assets/ranking-failover-907.js','utf8')});
  if(u.origin===origin&&u.pathname.startsWith('/rankings/'))return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Destination</title><h1>'+u.pathname+'</h1>'});
  if(u.hostname==='api.github.com')return route.fulfill({json:release});
  if(u.pathname==='/api/home-ranking-status')return route.fulfill({json:{status:offline?'offline':'online',rankingReady:!offline,checkedAt:Date.parse(at)}});
  if(u.pathname==='/api/ranking-notices')return route.fulfill({json:{status:'ok',notices:offline?[{active:true,key:'nico',text:'公式データ取得待ち',at:Date.parse(at)}]:[]}});
  return route.abort();
 });
 await page.goto(origin);
 await page.waitForFunction(()=>document.querySelectorAll('.release-changes').length===6);
 return {page,errors,calls};
}
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote']}: {})});
 try{
 for(const width of [1480,390,320]){
 const {page,errors,calls}=await setup(browser,width,'2026-12-29T05:00:00+09:00');
 assert.deepEqual(await page.locator('.portal-platform624').evaluateAll(xs=>xs.map(x=>x.getAttribute('href'))),expected);
 assert.equal(await page.locator('.portal-all624').getAttribute('href'),'/rankings/next');
 assert.equal(await page.locator('.directory-group731').count(),8);
 assert.deepEqual(await page.locator('.quick-card731').evaluateAll(xs=>xs.map(x=>x.getAttribute('href'))),['/KANACHINTV','/rankings/creator-search','/rankings/board']);
 assert.deepEqual(await page.locator('.directory-group731 .direct-list731 a').evaluateAll(xs=>xs.map(x=>x.getAttribute('href'))),['/rankings/listener-gifts?platform=nico','/rankings/listener-gifts?platform=kick','/rankings/thumb-history','/rankings/kick-program-archive','/rankings/nico-gift-encyclopedia']);
 assert.equal(await page.locator('.app').count(),3);
 assert.equal(await page.locator('#portal-season624 [data-season-from]:visible').count(),2);
 assert(await page.evaluate(()=>document.querySelector('#rankings').getBoundingClientRect().top<document.querySelector('#apps').getBoundingClientRect().top));
 assert(await page.evaluate(()=>document.querySelector('.portal-platform624:last-child').getBoundingClientRect().bottom<=innerHeight));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.match(await page.locator('footer').innerText(),/test-rev/);
 assert.equal(await page.locator('#home-ranking-maintenance').isVisible(),false);
 assert.equal(await page.locator('a[href="/api/ranking-page?view=classic"]').count(),1);
 assert.equal(await page.locator('.app a.primary').count(),3);
 assert.equal(await page.locator('.app [data-channel=stable]').first().locator('a').innerText(),'v1.2.3');
 assert.equal(await page.locator('.app [data-channel=beta]').first().locator('a').innerText(),'v1.2.4-beta.1');
 await page.locator('#search').fill('Kick Live Message Recorder');
 assert.equal(await page.locator('.app:visible').count(),1);
 assert.match(await page.locator('#count').innerText(),/1件/);
 await page.locator('#search').fill('');
 assert.equal(await page.locator('.app:visible').count(),3);
 assert.equal(calls.filter(p=>p.startsWith('/api/')).filter(p=>!['/api/home-ranking-status','/api/ranking-notices'].includes(p)).length,0);
 await page.locator('.portal-platform624.kick624').click();
 await page.waitForURL(origin+'/rankings/next/kick');
 assert.equal(await page.locator('h1').innerText(),'/rankings/next/kick');
 assert.deepEqual(errors,[]);
 await page.close();console.log(width+' portal and app/release/search PASS');
 }
 for(const [at,season,award,walking] of [['2026-12-26T23:59:59+09:00',false,false,false],['2026-12-27T00:00:00+09:00',true,true,true],['2026-12-31T23:59:59+09:00',true,true,true],['2027-01-01T00:00:00+09:00',true,false,true],['2027-01-01T13:41:27+09:00',true,false,true],['2027-01-01T13:41:28+09:00',false,false,false],['2027-01-01T23:59:59+09:00',false,false,false],['2027-01-02T00:00:00+09:00',false,false,false]]){
 const {page,errors}=await setup(browser,390,at,true);
 assert.equal(await page.locator('#portal-season624').isVisible(),season);
 assert.equal(await page.locator('.portal-season624:not(.walk624)').isVisible(),award);
 assert.equal(await page.locator('.portal-season624.walk624').isVisible(),walking);
 await page.waitForFunction(()=>!document.querySelector('#home-ranking-maintenance').hidden&&!document.querySelector('#rank-emergency').hidden);
 assert.match(await page.locator('#rank-emergency').innerText(),/公式データ取得待ち/);
 assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Exact JST seasonal boundary, home connection and official notices PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
