'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html']){
 const html=fs.readFileSync(file,'utf8'),css=html.match(/<style id="rank-compact-style269">([^]*?)<\/style>/)?.[1],script=html.match(/<script id="rank-compact-script269">([^]*?)<\/script>/)?.[1];assert.ok(css&&script,file);
 const flow=html.match(/<style id="rank-flow286">([^]*?)<\/style>/)?.[1]||'';
 const flowScript=html.match(/<script id="rank-sticky-script267">([^]*?)<\/script>/)?.[1]||'';
 if(flow){assert.ok(flowScript.includes('rankNormalFlow286'),file);assert.ok(flow.includes('position:static!important'),file);}
 else assert.ok(html.includes("root.querySelector('#rank-statusbar269'),root.querySelector('#rank-emergency:not([hidden])')"),file);
 const home=file.startsWith('/tmp'),p=await browser.newPage({viewport:{width:390,height:800}});
 await p.setContent('<style>'+css+flow+'</style><section class="rankings"><div class="heading"><h1>LIVE</h1><button id="rank-refresh">更新</button></div><aside id="rank-emergency" hidden>緊急通知</aside><p class="hint">集計説明</p><details class="rank-explanation"><summary>方法</summary>内訳</details>'+(home?'<p id="notice" class="hint">取得状態: 正常</p><div id="jobs">NDGR 接続・ジョブ</div>':'<div id="rank-hybrid-mode"><strong id="rank-hybrid-label">通常モード</strong></div><p id="rank-health" hidden>接続失敗</p>')+'<div class="rank-view-controls"><button>ニコニコ</button></div></section>');
 await p.addScriptTag({content:script});const detail=p.locator('#rank-details269');assert.equal(await detail.getAttribute('open'),null);
 assert.equal(await p.locator('#rank-statusbar269').isVisible(),true);assert.equal(await p.locator('#rank-refresh').textContent(),'↻ 更新');
 const job=p.locator(home?'#jobs':'#rank-hybrid-mode');assert.equal(await job.isVisible(),false);await detail.locator('summary').first().click();assert.equal(await job.isVisible(),true);
 await p.locator('#rank-emergency').evaluate(n=>n.hidden=false);assert.equal(await p.locator('#rank-emergency').isVisible(),true);
 if(flow){await p.addScriptTag({content:flowScript});assert.equal(await p.locator('#rank-statusbar269').evaluate(n=>getComputedStyle(n).position),'static');await p.locator('.rankings').evaluate(n=>{const filler=document.createElement('div');filler.style.height='2000px';n.append(filler);});await p.evaluate(()=>scrollTo(0,800));await p.waitForFunction(()=>scrollY>=700);assert.ok(await p.locator('#rank-statusbar269').evaluate(n=>n.getBoundingClientRect().bottom<0));assert.ok(await p.locator('#rank-emergency').evaluate(n=>n.getBoundingClientRect().bottom<0));await p.evaluate(()=>scrollTo(0,0));}
 if(home){await p.locator('#notice').evaluate(n=>n.textContent='取得失敗');await p.waitForFunction(()=>document.querySelector('#notice').dataset.state==='warn');}
 await p.close();
}
console.log('Compact top 269: status, details, original jobs and emergency visibility on both pages');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
