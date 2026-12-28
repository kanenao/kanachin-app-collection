const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const {AREAS634,parseNational634,nationalWeather634}=await import('../rankings/national-weather-634.mjs');
 const now=Date.parse('2026-12-29T06:00:00+09:00'),date='2026-12-29';
 const doc=a=>[{reportDatetime:'2026-12-29T05:00:00+09:00',timeSeries:[
 {timeDefines:['2026-12-29T05:00:00+09:00','2026-12-30T00:00:00+09:00'],areas:[{area:{code:a[1]},weathers:['晴れ時々くもり','雨'],weatherCodes:['101','300']}]},
 {timeDefines:['2026-12-29T09:00:00+09:00','2026-12-29T00:00:00+09:00'],areas:[{area:{code:a[2]},temps:['13','13']}]}
 ]}];
 const one=parseNational634(doc(AREAS634[0]),AREAS634[0],now); assert.equal(one.max,13);assert.equal(one.min,null);assert.equal(one.weather,'晴れ時々くもり');assert.equal(one.station,'札幌');
 assert.equal(parseNational634(doc(AREAS634[1]),AREAS634[0],now).weather,null);assert.equal(parseNational634(doc(AREAS634[0]),AREAS634[0],now+86400000).weather,null);
 const cache=new Map();global.caches={default:{match:async r=>cache.get(r.url)?.clone(),put:async(r,v)=>cache.set(r.url,v.clone())}};
 let calls=0;global.fetch=async url=>{const a=AREAS634.find(a=>url==='https://www.jma.go.jp/bosai/forecast/data/forecast/'+a[0]+'.json');assert.ok(a);calls++;return new Response(JSON.stringify(doc(a)));};
 const req=new Request('https://example.test/api/national-weather');const [a,b]=await Promise.all([nationalWeather634(req,now),nationalWeather634(req,now)]);const data=await a.json(),same=await b.json();
 assert.deepEqual(same,data);assert.equal(data.available,11);assert.equal(data.status,'ok');assert.equal(calls,11);await nationalWeather634(req,now+5000);assert.equal(calls,11);
 assert.equal((await nationalWeather634(new Request(req.url,{method:'POST'}),now)).status,405);
 cache.delete('https://example.test/__cache/national-weather-634/'+date);global.fetch=async()=>{throw Error('network')};
 const stale=await (await nationalWeather634(req,now+900000)).json();assert.equal(stale.status,'partial');assert.equal(stale.available,11);assert.equal(stale.fresh,0);assert.ok(stale.rows.every(r=>r.stale));
 const gone=await (await nationalWeather634(req,now+86400000)).json();assert.equal(gone.status,'unavailable');assert.equal(gone.available,0);assert.ok(gone.rows.every(r=>r.weather===null));
 const html=fs.readFileSync(path.join(__dirname,'../rankings/v23.html'),'utf8');let browser=await chromium.launch({headless:true});
 try{for(const width of [1480,390,320]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage();let reqs=0;
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='weather.test')return route.abort();if(u.pathname==='/rankings/next/niconico')return route.fulfill({contentType:'text/html',body:html});if(u.pathname==='/api/national-weather'){reqs++;const d=new Date();const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);return route.fulfill({json:{...data,date:today,checkedAt:Date.now(),rows:data.rows.map((r,i)=>({...r,date:today,issuedAt:d.toISOString(),weather:i===1?null:r.weather,code:i===1?null:r.code}))}});}return route.fulfill({json:{status:'unavailable',rows:[]}})});
  await page.clock.install({time:new Date()});await page.goto('https://weather.test/rankings/next/niconico',{waitUntil:'domcontentloaded'});await page.getByText('北海道・札幌',{exact:true}).waitFor();
  assert.ok(await page.locator('#weatherTemp634').textContent().then(t=>t.includes('13℃')&&t.includes('最低 未取得')));
  assert.equal(await page.locator('#weatherPause634').getAttribute('aria-pressed'),'true');assert.equal(reqs,1);
  const geometry=await page.evaluate(()=>{const h=document.querySelector('.ranking-masthead'),c=document.querySelector('.clock-card631'),w=document.querySelector('#nationalWeather634');const [a,b]=[c,w].map(x=>x.getBoundingClientRect());return {overflow:document.documentElement.scrollWidth>innerWidth||w.scrollWidth>w.clientWidth+1,overlap:a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y,inside:b.right<=h.getBoundingClientRect().right+1,h:a.height};});
  assert.equal(geometry.overflow,false);assert.equal(geometry.overlap,false);assert.equal(geometry.inside,true);
  await page.locator('#weatherNext634').click();await page.getByText('東北・仙台',{exact:true}).waitFor();assert.ok((await page.locator('#weatherDesc634').textContent()).includes('未取得'));assert.equal(reqs,1);
  await page.locator('#weatherPrev634').click();await page.getByText('北海道・札幌',{exact:true}).waitFor();await page.locator('#weatherPause634').click();assert.equal(await page.locator('#weatherPause634').getAttribute('aria-pressed'),'false');
  await page.clock.fastForward(13000);await page.getByText('東北・仙台',{exact:true}).waitFor();assert.equal(reqs,1);
  await context.close();
 }}finally{await browser.close();}
 console.log('national weather 11 official areas, exact-date values, missing temp, cache and dedupe, stale, rotation and 1480/390/320 PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
