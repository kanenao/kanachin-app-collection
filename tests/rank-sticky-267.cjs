'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html']){
 const html=fs.readFileSync(file,'utf8'),css=html.match(/<style id="rank-sticky-style267">([^]*?)<\/style>/)?.[1],script=html.match(/<script id="rank-sticky-script267">([^]*?)<\/script>/)?.[1];assert.ok(css&&script,file);
 const flow=html.match(/<style id="rank-flow286">([^]*?)<\/style>/)?.[1]||'';
 for(const width of [1440,390]){
 const p=await browser.newPage({viewport:{width,height:800}});
 await p.setContent('<style>body{margin:0}.rankings{margin:0}.heading,.rank-view-controls,#rank-layout222,header,aside{padding:8px;background:white}'+css+flow+'</style><aside id="gift-news-global180">速報</aside><header>サイトヘッダー</header><section class="rankings"><div class="heading"><h1>LIVE</h1></div><p>説明</p><div class="rank-view-controls"><button data-rank-view="nico">Nico</button><button data-rank-view="kick">Kick</button></div><div id="rank-layout222"><button>一覧</button></div><div class="rank-panel"><div class="rank-toolbar"><select><option>並び順</option></select></div><ol class="rank-list" style="height:3000px"></ol></div></section>');
 await p.addScriptTag({content:script});if(flow)await p.waitForFunction(()=>document.documentElement.dataset.rankNormalFlow286==='1');else await p.waitForFunction(()=>document.querySelector('#rank-layout222').classList.contains('rank-sticky267'));
 await p.evaluate(()=>scrollTo(0,800));await p.waitForFunction(()=>scrollY>=700);
 const read=()=>p.locator('#gift-news-global180,body>header,.heading,.rank-view-controls,#rank-layout222,.rank-toolbar').evaluateAll(ns=>ns.filter(n=>n.getClientRects().length).map(n=>{const r=n.getBoundingClientRect();return [r.top,r.bottom]}));
 let rects=await read();if(flow){assert.ok(rects.every(r=>r[1]<0),JSON.stringify(rects));assert.equal(await p.locator('#rank-layout222').evaluate(n=>getComputedStyle(n).position),'static');await p.evaluate(()=>scrollTo(0,0));await p.locator('[data-rank-view=kick]').click();await p.close();continue;}assert.ok(rects[0][0]>=-1);for(let i=1;i<rects.length;i++)assert.ok(rects[i][0]>=rects[i-1][1]-1,JSON.stringify(rects));assert.ok(rects.at(-1)[1]<400,JSON.stringify(rects));
 await p.locator('#gift-news-global180').evaluate(n=>n.hidden=true);await p.waitForFunction(()=>document.querySelector('header').getBoundingClientRect().top<1);await p.locator('[data-rank-view=kick]').click();await p.close();
 }
}
console.log('Sticky ranking header 267: desktop/mobile, scroll, resize and hidden news passed');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
