'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html']){
 const html=fs.readFileSync(file,'utf8'),css=[...html.matchAll(/<style[^>]*>([^]*?)<\/style>/gi)].map(m=>m[1]).join('\n'),script=[...html.matchAll(/<script[^>]*>([^]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('function gnBoard180'));assert.ok(css.includes('gn-compact-board272')&&script.includes('function gnCompact272'),file);
 const p=await browser.newPage({viewport:{width:794,height:800}});await p.route('**/*',r=>r.fulfill({contentType:'application/json',body:'{}'}));await p.setContent('<style>'+css+'</style><section id="nico-gift-details-168"></section>');await p.addScriptTag({content:script});
 await p.evaluate(()=>{const at=Date.now(),g=(team,points)=>({team,checkedAt:new Date(at).toISOString(),status:'api',rows:[{userId:'123',rank:1,name:'fixture',points}]});giftNewsState180={status:'ok',observed:1,rows:[],events:[],rankings:[],revenueRankings:Array.from({length:20},(_,i)=>({owner:'user:'+(i+1),name:'配信者'+i,rank:i+1,points:1000-i,since:at-86400000})),types:{byPoints:[{name:'花束',points:500,count:5}]},coverage:{},eventNews:{audition:[g('紅組',1000),g('白組',2000)],kohaku:[g('紅組',3000),g('白組',4000)],changes:[],standings:[]}};gnBoard180();});
 const board=p.locator('#nico-gift-details-168'),details=p.locator('.gn-kohaku272');assert.equal(await board.evaluate(n=>getComputedStyle(n).backgroundColor),html.includes('id=rank-light281')?'rgb(244, 248, 253)':'rgb(32, 32, 32)');assert.equal(await details.getAttribute('open'),null);assert.equal(await details.locator('.gn-box272').count(),4);assert.match(await board.locator('.gn-since272').first().textContent(),/保存開始：\d{4}/);
 await details.locator('summary').click();assert.ok(await details.locator('.gn-aud-list249').first().isVisible());
 await p.evaluate(()=>{const l=document.querySelector('.gn-rank10m185');l.scrollTop=100;window.before272=[l,l.scrollTop];giftNewsState180={...giftNewsState180,revenueRankings:giftNewsState180.revenueRankings.map(x=>({...x,points:x.points+5}))};gnBoard180();});assert.ok(await p.locator('.gn-rank10m185').evaluate(n=>n===window.before272[0]&&Math.abs(n.scrollTop-window.before272[1])<=1));assert.notEqual(await details.getAttribute('open'),null);
 for(const width of [794,390]){await p.setViewportSize({width,height:800});assert.ok(await board.evaluate(n=>n.scrollWidth<=n.clientWidth+2));}await p.close();
}
console.log('Compact gift board 272: theme design, saved since, four collapsed groups, scroll stability and mobile');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
