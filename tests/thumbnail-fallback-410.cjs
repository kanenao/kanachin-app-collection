'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async browser=>{
 const png={black:'iVBORw0KGgoAAAANSUhEUgAAACgAAAAYCAIAAAAH5iiXAAAAGklEQVR4nO3BMQEAAADCoPVPbQhfoAAAgNcAC1gAAZWJgIkAAAAASUVORK5CYII=',good:'iVBORw0KGgoAAAANSUhEUgAAACgAAAAYCAIAAAAH5iiXAAAAK0lEQVR4nGMMnn2MYSAA04DYOmrxqMWjFo9aPGrxqMWjFo9aPGrxqMU0AQBqyQHkRmVpnwAAAABJRU5ErkJggg==',night:'iVBORw0KGgoAAAANSUhEUgAAACgAAAAYCAIAAAAH5iiXAAAAPUlEQVR4nGNkZmFlGAjANCC2jlo8avGoxdQELCSpDk/IwyO7csEk4o0aeUE9ajHdAONotThq8ajFoxaTCwBiHQNJmm35QQAAAABJRU5ErkJggg=='};
 const now=Date.now(),started=now-120000,stamp=new Date(now).toISOString(),row=(id,i)=>({id,name:'配信者'+i,title:'番組'+i,userId:String(123+i),startedAt:new Date(started).toISOString(),overallScore:100-i,viewers:100-i,live:true,rank:i+1});
 const ids=['lv352092698','lv123457','lv123458','lv123459','lv123460'];
 const nico={status:'ok',home:true,stale:false,fetchedAt:stamp,entries:ids.map(row)},kick={...nico,entries:[row('kickfixture',0)]};
 const html=fs.readFileSync('rankings/v23.html','utf8');
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:1100}}),errors=[],fallbacks=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
  const image=(r,k)=>r.fulfill({contentType:'image/png',body:Buffer.from(png[k],'base64')});
  await page.route('**/*',r=>{const u=new URL(r.request().url()),id=u.searchParams.get('id');
   if(u.pathname==='/rankings/next')return r.fulfill({contentType:'text/html',body:html});
   if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{nico,kick}}});
   if(u.pathname==='/api/home-ranking-thumbnail'){if(id===ids[1]||id==='kickfixture')return r.fulfill({status:404,body:''});return image(r,id===ids[3]?'night':id===ids[4]?'good':'black');}
   if(u.pathname==='/api/live-thumbnail'){fallbacks.push(id);return image(r,id===ids[2]?'black':'good');}
   if(u.pathname==='/api/thumb-history')return r.fulfill({json:{schema:1,startedAt:started,frames:[{id:'a'.repeat(32),at:started+1000,elapsed:1},{id:'b'.repeat(32),at:started+2000,elapsed:2}],total:2}});
   if(u.pathname==='/api/thumb-history-image')return image(r,u.searchParams.get('frame')==='a'.repeat(32)?'black':'good');
   if(r.request().resourceType()==='image')return image(r,'good');
   return r.fulfill({json:{status:'unavailable',rows:[]}});
  });
  await page.goto('https://fixture.test/rankings/next');await page.locator('#rows>li').first().waitFor();
  const card=id=>page.locator('#rows>li[data-compare-id388="'+id+'"]'),base=id=>card(id).locator('.thumb-base410');
  // Lazy images are evaluated only for actually visible / scrolled-to cards.
  for(let i=0;i<ids.length;i++){await card(ids[i]).scrollIntoViewIfNeeded();await page.waitForFunction(id=>{const n=document.querySelector('#rows>li[data-compare-id388="'+id+'"] .thumb-base410');return n&&['ready','fallback','dark','unavailable'].includes(n.dataset.thumbState410)},ids[i]);}
  assert.equal(await base(ids[0]).getAttribute('data-thumb-state410'),'fallback');assert.match(await base(ids[0]).locator('img').getAttribute('src'),/live-thumbnail\?service=nico&id=lv352092698/);assert.match(await base(ids[0]).innerText(),/公式画像/);
  assert.equal(await base(ids[1]).getAttribute('data-thumb-state410'),'fallback');assert.equal(await base(ids[2]).getAttribute('data-thumb-state410'),'dark');assert.match(await base(ids[2]).innerText(),/暗い画像/);
  assert.equal(await base(ids[3]).getAttribute('data-thumb-state410'),'ready');assert.equal(await base(ids[4]).getAttribute('data-thumb-state410'),'ready');assert.ok(!fallbacks.includes(ids[3]));assert.ok(!fallbacks.includes(ids[4]));
  if(width===1480){await card(ids[0]).locator('.thumb-button').hover();await page.clock.runFor(2000);const f=card(ids[0]).locator('.flip-frame:visible');await f.waitFor();assert.match(await f.getAttribute('src'),/frame=b{32}/);await page.locator('#title').hover();}
  await page.locator('#rankingCompareToggle388').click();await page.locator('#rankingCompare388 tbody tr').first().waitFor();await page.locator('#rankingCompare388 .thumb-base410[data-thumb-state410="fallback"]').first().waitFor();
  await page.locator('button[data-card-layout="vertical-full"]').click();assert.equal(await page.locator('#rankingCompare388').isVisible(),true);
  await page.locator('button[data-platform="kick"]').click();await page.locator('#rankingCompare388 .thumb-base410[data-thumb-state410="fallback"]').first().waitFor();assert.match(await page.locator('#rankingCompare388 .compare-thumb408 img').first().getAttribute('src'),/service=kick&id=kickfixture/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await page.close();console.log('Thumbnail fallback: black, HTTP error, genuine dark scene, preserved history, both comparison layouts & services',width,'PASS');
 }
};
