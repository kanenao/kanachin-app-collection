'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const file of ['/tmp/readable-gift-home185.html','rankings/index.html','index.html']){
  const html=fs.readFileSync(file,'utf8'),script=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(m=>m[1]).find(x=>x.includes('function gnGiftImage184'));
  assert.ok(script,file);
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const u=route.request().url();if(u.includes('premiumticket_30.png'))return route.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aC3sAAAAASUVORK5CYII=','base64')});if(u.includes('broken.png'))return route.abort();return route.fulfill({status:200,contentType:'application/json',body:'{"status":"unavailable"}'});});
  // Run the actual gift script and CSS inside a ranking fixture; do not alter its sibling nodes.
  const css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).filter(x=>x.includes('.gn-icon184')).join('\n');
  await page.setContent('<style>'+css+'</style><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:8px;width:100%;max-width:1100px" id="rank"><div id="program" style="min-width:0"><b>番組名</b><div class="gn-row180" id="gift"></div></div><div id="metrics">独自総合勢い 18162 pt</div></div>');
  await page.addScriptTag({content:script});
  await page.evaluate(()=>{
   const now=Date.now(),url='https://secure-dcdn.cdn.nimg.jp/nicoad/res/nage/thumbnail/premiumticket_30.png',bad='https://ir.cdn.nimg.jp/res/nage/thumbnail/broken.png';
   const row={id:'lv123456',rank:7,giftRank:2,status:'observed',recent:Array.from({length:8},(_,i)=>({key:'gift'+i,name:i===2?'長いギフト名'.repeat(30):'ギフト'+i,point:100,at:now-i*1000,thumbnail:i===0?url:i===1?bad:null})),eventRanks:[{team:'白組',title:'白組',rank:8,points:4242599,scope:'audition-total',checkedAt:new Date(now).toISOString()}]};
   giftNewsState180={status:'ok',rows:[row],events:[]};gnRowPaint180(document.getElementById('gift'),row);
  });
  await page.waitForFunction(()=>document.querySelectorAll('#gift .gn-icon184 img').length===1);
  for(const width of [1280,390]){
   await page.setViewportSize({width,height:800});
   await page.evaluate(w=>{document.querySelector('#rank').style.gridTemplateColumns=w<600?'minmax(0,1fr)':'minmax(0,1fr) minmax(0,2fr)';},width);
   const state=await page.evaluate(()=>{const gift=document.querySelector('#gift'),list=gift.querySelector('.gn-row-list180');return {parent:gift.parentElement.id,sibling:document.querySelector('#metrics').textContent,fit:gift.getBoundingClientRect().width<=gift.parentElement.getBoundingClientRect().width+1,height:list.clientHeight,rowHeight:list.firstElementChild.getBoundingClientRect().height,iconWidth:gift.querySelector('.gn-icon184').getBoundingClientRect().width,nameWidth:gift.querySelector('.gn-name184').getBoundingClientRect().width,scroll:list.scrollHeight,icons:gift.querySelectorAll('.gn-icon184').length,fallback:gift.querySelectorAll('.gn-icon184')[1].textContent};});
   assert.equal(state.parent,'program');assert.equal(state.sibling,'独自総合勢い 18162 pt');assert.ok(state.fit);assert.equal(state.height,228);assert.equal(state.rowHeight,38);assert.equal(state.iconWidth,32);assert.ok(state.nameWidth>0);assert.ok(state.scroll>state.height);assert.equal(state.icons,8);assert.equal(state.fallback,'🎁');
  }
  assert.deepEqual(errors,[],file);await page.close();
 }
 console.log('Chromium gift layout: desktop/mobile, scrolling, official image and broken image fallback passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});