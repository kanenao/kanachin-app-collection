'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html']){
 const html=fs.readFileSync(file,'utf8'),css=html.match(/<style id="rank-news-style268">([^]*?)<\/style>/)?.[1],script=html.match(/<script id="rank-news-script268">([^]*?)<\/script>/)?.[1];assert.ok(css&&script,file);
 assert.ok(html.includes("if(document.documentElement.dataset.newsPaused268==='1'&&root.querySelector('.gn-lane192'))return;"),file);
 const p=await browser.newPage({viewport:{width:390,height:800}});
 await p.setContent('<style>'+css+'</style><aside id="gift-news-global180" class="rank-sticky267"><div class="gn-lane192">速報</div></aside><section class="rankings"><div class="heading"><h1>LIVE</h1><div class="rank-actions"></div></div><button data-rank-view="nico" aria-pressed="true">Nico</button><button data-rank-view="kick" aria-pressed="false">Kick</button></section>');
 await p.addScriptTag({content:"window.newsTicks=0;function gnTicker180(){const root=document.getElementById('gift-news-global180');if(!root)return;if(document.documentElement.dataset.newsPaused268==='1'&&root.querySelector('.gn-lane192'))return;window.newsTicks++;}"+script});
 const button=p.locator('#rank-news-pause268');assert.equal(await button.getAttribute('aria-pressed'),'false');await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');await p.evaluate(()=>gnTicker180());assert.equal(await p.evaluate(()=>window.newsTicks),0);
 await button.click();assert.equal(await button.getAttribute('aria-pressed'),'false');assert.equal(await p.evaluate(()=>window.newsTicks),1);
 await p.locator('[data-rank-view=kick]').evaluate(n=>n.setAttribute('aria-pressed','true'));assert.equal(await button.isVisible(),false);
 await p.locator('[data-rank-view=kick]').evaluate(n=>n.setAttribute('aria-pressed','false'));assert.equal(await button.isVisible(),true);
 await p.locator('#gift-news-global180').evaluate(n=>n.hidden=true);assert.equal(await p.locator('#gift-news-global180').isVisible(),false);
 await p.close();
}
console.log('News controls 268: pause/resume, Kick visibility, hidden ticker, both pages');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
