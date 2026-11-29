'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['rankings/index.html','/tmp/safe-gift-home184.html']){
 const html=fs.readFileSync(file,'utf8'),start=html.indexOf('function revenueEligible243('),end=html.indexOf('\n}',html.indexOf('function revenueCard242(',start));assert.ok(start>=0&&end>start,file);
 let code=html.slice(start,end+2);if(file.startsWith('/tmp')){const a=html.indexOf('function giftLifetimeCard238(kind,r,body){',end),z=html.indexOf('\n}',a);assert.ok(a>=0&&z>a);code+='\n'+html.slice(a,z+2);}
 const css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).join('\n');
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.setContent('<style>'+css+'</style><section class="rankings"><ol class="rank-list"><li data-rank-id="lv123456"><div class="rank-content"><div class="rank-top"><div class="rank-thumbbox"></div><div class="rank-program-info"><span class="event-category-156">ユーザー生 1位</span></div></div><dl class="rank-metrics"></dl></div></li></ol></section>');await page.addScriptTag({content:code});
 const result=await page.evaluate(()=>{const body=document.querySelector('.rank-program-info'),card=body.closest('.rank-content'),row={gift:900,nicoGiftLifetime:{points:900,programs:1,since:Date.now()}};if(typeof giftLifetimeCard238==='function')giftLifetimeCard238('niconico',row,body);else card.append(revenueCard242('nico',row));return [revenueEligible243('nico',row),revenueEligible243('nico',{...row,nicoGiftEnabled:false}),revenueEligible243('nico',{gift:0}),revenueEligible243('kick',{kickVerified:true}),revenueEligible243('kick',{kickGiftLifetime:{kicks:{total:41}}}),revenueEligible243('kick',{})];});
 assert.deepEqual(result,[true,false,false,false,true,false]);assert.equal(await page.locator('.rank-content>.revenue-card242').count(),1);assert.equal(await page.locator('.rank-program-info>.revenue-card242').count(),0);assert.equal(await page.locator('.event-category-156').textContent(),'ユーザー生 1位');
 for(const width of [1280,768,390,320]){await page.setViewportSize({width,height:800});const v=await page.locator('.revenue-card242').evaluate(n=>({bg:getComputedStyle(n).backgroundColor,label:getComputedStyle(n.querySelector('.revenue-label242')).color,fit:n.scrollWidth<=n.clientWidth+2&&Math.abs(n.getBoundingClientRect().width-n.parentElement.getBoundingClientRect().width)<3}));assert.equal(v.bg,'rgb(238, 245, 255)',file);assert.equal(v.label,'rgb(64, 83, 108)',file);assert.ok(v.fit,file+' '+width+JSON.stringify(v));}
 if(file.startsWith('/tmp')){await page.evaluate(()=>giftLifetimeCard238('niconico',{nicoGiftEnabled:false},document.querySelector('.rank-program-info')));assert.equal(await page.locator('.revenue-card242').count(),0);}
 await page.close();
}
console.log('Revenue contrast 243: real card placement, category preservation, positive evidence, OFF and responsive contrast passed');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
