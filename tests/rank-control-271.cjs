'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html']){
 const html=fs.readFileSync(file,'utf8'),css=html.match(/<style id="rank-control-style271">([^]*?)<\/style>/)?.[1],script=html.match(/<script id="rank-control-script271">([^]*?)<\/script>/)?.[1],sticky=html.match(/<script id="rank-sticky-script267">([^]*?)<\/script>/)?.[1];assert.ok(css&&script&&sticky,file);
 assert.ok(html.includes("if(document.documentElement.dataset.rankMotion271==='off')return;"),file);
 const light=html.match(/<style id=rank-light281>([^]*?)<\/style>/)?.[1]||'';
 for(const width of [794,390]){const p=await browser.newPage({viewport:{width,height:800}});
 await p.setContent('<style>body{margin:0}.rank-sticky267{position:sticky;top:var(--rank-sticky-top267,0px);z-index:1000}'+css+light+'</style><aside id="gift-news-global180"><div class="gn-lane192"><b class="gn-label180">ギフト速報</b><span class="gn-ticker-content180">取得分</span></div><div class="gn-lane192">イベント速報</div></aside><section class="rankings"><div class="heading"><h1>LIVE配信ランキング</h1><div class="rank-actions"><button>更新</button></div></div><div id="rank-statusbar269">取得状態：正常</div><aside id="rank-emergency" hidden>緊急</aside><div class="rank-view-controls"><button data-mode="niconico" aria-pressed="true">ニコニコ</button><button data-mode="kick" aria-pressed="false">Kick</button></div><div id="rank-layout222"><button data-layout222="card">カード</button><button data-layout222="list">一覧</button></div><details id="rank-details269"><summary>集計方法</summary><div id="jobs">NDGR接続</div></details><ol style="height:3000px" class="rank-list"></ol></section>');
 await p.addScriptTag({content:sticky});await p.addScriptTag({content:script});
 const panel=p.locator('#rank-control-panel271');await p.waitForFunction(()=>document.querySelector('#rank-control-panel271').classList.contains('rank-sticky267'));
 assert.deepEqual(await panel.locator(':scope > *').evaluateAll(ns=>ns.map(n=>n.id||n.className)),['gift-news-global180','heading','rank-statusbar269','rank-emergency','rank-view-controls','rank-layout222','rank-details269']);
 assert.equal(await panel.evaluate(n=>getComputedStyle(n).backgroundColor),light?'rgb(244, 248, 253)':'rgb(32, 32, 32)');
 if(light.includes('background:#e4efff!important;color:#164e93!important')){assert.equal(await panel.locator('.heading').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(228, 239, 255)');await panel.locator('button[data-mode=niconico]').evaluate(n=>n.setAttribute('aria-pressed','false'));await panel.locator('button[data-mode=kick]').evaluate(n=>n.setAttribute('aria-pressed','true'));assert.equal(await panel.locator('.heading').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(226, 244, 231)');await panel.locator('button[data-mode=kick]').evaluate(n=>n.setAttribute('aria-pressed','false'));await panel.locator('button[data-mode=niconico]').evaluate(n=>n.setAttribute('aria-pressed','true'));}
 await p.evaluate(()=>scrollTo(0,800));await p.waitForFunction(()=>scrollY>700);const rect=await panel.boundingBox();assert.ok(rect.y>=-1&&rect.y<5&&rect.height<=420,JSON.stringify(rect));
 await p.locator('#rank-motion271').click();assert.equal(await p.locator('#rank-motion271').getAttribute('aria-pressed'),'false');await p.locator('#rank-motion271').click();assert.equal(await p.locator('#rank-motion271').getAttribute('aria-pressed'),'true');
 await p.locator('#rank-emergency').evaluate(n=>n.hidden=false);assert.ok(await p.locator('#rank-emergency').isVisible());await p.locator('#rank-details269 summary').click();assert.ok(await p.locator('#jobs').isVisible());await p.close();}
}
console.log('Unified control panel 271: structure, theme style, sticky, preview switch, details and emergency');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
