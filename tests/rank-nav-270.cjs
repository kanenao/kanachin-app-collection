'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html']){
 const html=fs.readFileSync(file,'utf8'),css=html.match(/<style id="rank-nav-style270">([^]*?)<\/style>/)?.[1],script=html.match(/<script id="rank-nav-script270">([^]*?)<\/script>/)?.[1];assert.ok(css&&script,file);
 for(const width of [390,1440]){const p=await browser.newPage({viewport:{width,height:800}});
 await p.setContent('<style>body{margin:0}html{scroll-padding-top:100px}.rank-layout222{display:flex;position:sticky;top:0;background:white}.rank-list>li{height:140px}.rank-panel[hidden]{display:none}'+css+'</style><section class="rankings"><div id="rank-layout222" class="rank-layout222"></div><section class="rank-panel" data-platform="nico" hidden><ol class="rank-list"><li data-rank-id="lv12345">Nico</li></ol></section><section class="rank-panel" data-platform="kick"><ol class="rank-list"><li data-rank-id="kickfirst">Kick first</li>'+Array.from({length:20},(_,i)=>'<li data-rank-id="k'+i+'">row</li>').join('')+'</ol></section></section>');
 await p.addScriptTag({content:script});await p.evaluate(()=>scrollTo(0,1500));await p.locator('#rank-jump270').click();await p.waitForFunction(()=>scrollY<200);
 const r=await p.locator('[data-rank-id=kickfirst]').boundingBox();assert.ok(r.y>=0&&r.y<200,JSON.stringify(r));
 await p.evaluate(()=>{document.querySelector('[data-platform=kick]').hidden=true;document.querySelector('[data-platform=nico]').hidden=false;});await p.locator('#rank-jump270').click();assert.ok(await p.locator('[data-rank-id=lv12345]').isVisible());await p.close();}
}
console.log('Rank navigation 270: first visible ranking, mobile/desktop and platform switch');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
