import assert from 'node:assert/strict';import fs from 'node:fs';import {chromium} from 'playwright';import {walkingFeed418,WALK_START418,WALK_END418} from '../rankings/kick-walking-418.mjs';
const html=fs.readFileSync('rankings/v23.html','utf8'),origin='https://fixture.test',dest='/KANACHINTV/kick-walking-2026';
const launch=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']}:{};
for(const width of [1480,390,320]){
 const browser=await chromium.launch({headless:true,...launch}),page=await browser.newPage({viewport:{width,height:900}}),errors=[];let tv=0,media=0,time=WALK_START418-60000;
 page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(time)});
 await page.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(req.resourceType()==='media'||u.hostname==='player.kick.com'){media++;return route.abort();}if(u.origin!==origin)return route.abort();
 if(u.pathname.startsWith('/rankings/next'))return route.fulfill({contentType:'text/html',body:html});if(u.pathname===dest){tv++;return route.fulfill({contentType:'text/html',body:'<h1>fixture TV destination</h1>'});}
 if(u.pathname==='/api/kick-walking-2026')return route.fulfill({json:walkingFeed418(time)});if(u.pathname==='/api/home-ranking-data'){const f={status:'ok',home:true,stale:false,fetchedAt:new Date(time-1000).toISOString(),entries:[{id:'yokoyamamidori',name:'横山緑',title:'地獄の極寒ニートウォーキング',startedAt:new Date(time-300000).toISOString(),viewers:100,overallScore:90,live:true}]};return route.fulfill({json:{status:'ok',frames:{kick:f,nico:{...f,entries:[]}}}});}
 if(u.pathname==='/api/kick-walking-weather')return route.fulfill({json:{status:'unavailable'}});if(req.resourceType()==='image')return route.abort();return route.fulfill({json:{status:'unavailable',rows:[]}});
 });
 try{
 const promo=page.locator('#kickWalkingPromo439'),hero=page.locator('#kickWalkingTop418'),link=box=>box.locator('a[href="'+dest+'"]');
 await page.goto(origin+'/rankings/next/kick');await promo.waitFor();assert.equal(await link(promo).count(),1);assert.match(await link(promo).textContent(),/KANACHINTV マルチLIVE視聴/);assert.equal(await promo.locator('a[href="/rankings/kick-walking-2026"]').count(),1);assert.equal(await hero.count(),0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 time=WALK_START418+1000;await page.clock.fastForward(61000);await hero.waitFor();assert.equal(await promo.isVisible(),false);assert.equal(await link(hero).count(),1);assert.equal(await hero.locator('a[href="/rankings/kick-walking-2026"]').count(),1);assert.equal(await hero.locator('a[href="https://kickers.tokyo/news/122"]').count(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.locator('button[data-platform="nico"]').click();await hero.waitFor({state:'hidden'});assert.equal(await promo.isVisible(),false);
 time=WALK_END418+1000;await page.clock.setSystemTime(new Date(time));await page.goto(origin+'/rankings/next/kick');await page.locator('button[data-platform="kick"][aria-pressed="true"]').waitFor();assert.equal(await promo.isVisible(),false);assert.equal(await hero.isVisible(),false);
 time=Date.parse('2026-12-26T23:59:00+09:00');await page.clock.setSystemTime(new Date(time));await page.goto(origin+'/rankings/next/kick');await page.locator('button[data-platform="kick"][aria-pressed="true"]').waitFor();assert.equal(await promo.isVisible(),false);assert.equal(await hero.isVisible(),false);
 time=WALK_START418-60000;await page.clock.setSystemTime(new Date(time));await page.goto(origin+'/rankings/next/kick');await promo.waitFor();await link(promo).click();await page.getByText('fixture TV destination',{exact:true}).waitFor();assert.equal(new URL(page.url()).pathname,dest);assert.equal(tv,1);assert.equal(media,0);assert.deepEqual(errors,[]);console.log('PASS Kick seasonal banner prestart/start/end/Nico, responsive direct TV link and no media',width);
 }finally{await browser.close();}
}
