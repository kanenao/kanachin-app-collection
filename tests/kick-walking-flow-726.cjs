'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async browser=>{
 const html=fs.readFileSync('rankings/kick-walking-2026.html','utf8'),start=Date.parse('2026-12-31T12:00:00+09:00');
 const ids=[['yokoyamamidori','56511144'],...[...html.matchAll(/<article class="planned-card711" data-profile="verified">[\s\S]*?images\/user\/(\d+)\/profile_image\/[\s\S]*?href="https:\/\/kick\.com\/([a-z0-9_-]+)"/g)].map(m=>[m[2],m[1]])];assert.equal(ids.length,22);
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:850}}),errors=[],hits=[];let now=start+100000,rate=false,flight=0,maxFlight=0,mismatch='',badSlot=false;page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(now)});
  const rows=ids.map(([slug,accountId],i)=>({slug,accountId,startedAt:new Date(start).toISOString(),streamKey:'123e4567-e89b-12d3-a456-'+String(i+1).padStart(12,'0')}));
  await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname==='/rankings/kick-walking-2026')return r.fulfill({contentType:'text/html',body:html});if(u.hostname==='player.kick.com')return r.fulfill({contentType:'text/html',body:'<title>Mock only</title>'});
   if(u.pathname==='/api/kick-walking-2026')return r.fulfill({json:{status:'ok',updates:[]}});
   if(u.pathname==='/api/kick-walking-live')return r.fulfill({json:{status:'ok',source:'official-user-batch',requested:22,checkedAt:now,rows}});
   if(u.pathname==='/api/home-ranking-data')return r.fulfill({json:{status:'ok',frames:{kick:{status:'ok',home:true,fetchedAt:new Date(now).toISOString(),entries:[]}}}});
   if(u.pathname==='/api/viewer-comments'){const id=u.searchParams.get('id');hits.push(id);flight++;maxFlight=Math.max(flight,maxFlight);try{await new Promise(r=>setTimeout(r,20));if(rate)return r.fulfill({status:429,headers:{'Retry-After':'60'},body:'{}'});return r.fulfill({json:{status:'ok',p:'kick',id,start:id===mismatch?start-5000:start,servedAt:now,checkedAt:now,refreshMs:3000,rows:[{at:now-100,body:'TEST-'+id},{at:now-100,body:'TEST-'+id},{at:now-500000,body:'OLD'}]}});}finally{flight--;}}
   return r.fulfill({json:{status:'unavailable',rows:[]}});
  });
  const step=async n=>{for(let i=0;i<n;i++){now+=1000;await page.clock.runFor(1000);await new Promise(r=>setTimeout(r,50));}};
  await page.goto('https://fixture.test/rankings/kick-walking-2026');await page.locator('#walkOpenAll719:enabled').waitFor();const frames=page.locator('.walk-multi-player719 iframe'),card=id=>page.locator('[data-slug719="'+id+'"]');
  assert.equal(hits.length,0);assert.equal(await page.locator('#walkFlowToggle726').isDisabled(),true);
  for(const [id] of ids.slice(0,2))await card(id).getByRole('button',{name:'▶ 開く',exact:true}).click();
  assert.equal(await frames.count(),2);await page.locator('#walkFlowToggle726').click();await step(4);assert.ok(ids.slice(0,2).every(([id])=>hits.includes(id)));assert.ok(hits.every(id=>ids.slice(0,2).some(([x])=>x===id)));
  for(const [id] of ids.slice(0,2)){const layer=card(id).locator('.walk-flow726');assert.ok(await layer.locator('span').count()>0);assert.equal(await layer.evaluate(e=>getComputedStyle(e).pointerEvents),'none');assert.ok((await layer.locator('span').allTextContents()).every(s=>s==='TEST-'+id));}
  await card(ids[0][0]).getByRole('button',{name:'コメント',exact:true}).click();await step(1);assert.ok(await page.locator('#walkChatRows719 li').count()>0);assert.ok((await page.locator('#walkChatRows719 li').allTextContents()).every(s=>s==='TEST-'+ids[0][0]));
  for(const [id] of ids.slice(2,4))await card(id).getByRole('button',{name:'▶ 開く',exact:true}).click();
  await page.locator('#walkVideoOnly724').click();assert.equal(await frames.count(),4);assert.equal(await page.locator('#walkVideoFlow726').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#walkMultiChat719').isVisible(),false);await step(5);assert.ok(ids.slice(0,4).every(([id])=>hits.includes(id)));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await page.locator('iframe[src*="muted=false"]').count(),0);
  await page.locator('#walkVideoAll724').click();assert.equal(await frames.count(),22);mismatch=ids[21][0];await step(25);assert.equal(new Set(hits).size,22);assert.equal(await card(mismatch).locator('.walk-flow726 span').count(),0);assert.ok(maxFlight<=2);assert.ok(await page.locator('.walk-flow726 span').count()<=66);assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.walk-multi-player719')].every(c=>c.querySelectorAll('.walk-flow726 span').length<=3)));
  rate=true;await step(3);const limited=hits.length;await step(6);assert.equal(hits.length,limited);
  await page.locator('#walkVideoFlow726').click();assert.equal(await page.locator('.walk-flow726').count(),0);await step(3);assert.equal(hits.length,limited);
  await page.locator('#walkVideoFlow726').click();await page.locator('#walkVideoClose724').click();assert.equal(await frames.count(),0);assert.equal(await page.locator('.walk-flow726').count(),0);await step(3);assert.equal(hits.length,limited);
  await page.locator('#walkOpenAll719').click();await page.locator('#walkFlowToggle726').click();await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});assert.equal(await frames.count(),0);assert.equal(await page.locator('.walk-flow726').count(),0);await step(3);assert.equal(hits.length,limited);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Walking multi-flow: 2/4/22 selected-only public comment fixtures, same-slot, dedupe, overlay caps, rate pause, OFF/close/hidden cleanup, responsive PASS');
};
