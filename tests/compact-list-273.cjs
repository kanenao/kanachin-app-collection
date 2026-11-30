'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html']){
 const html=fs.readFileSync(file,'utf8'),css=html.match(/<style id="rank-compact-list273">([^]*?)<\/style>/)?.[1],start=html.indexOf('function compactTrend273('),end=html.indexOf('\nfunction ',start+1);assert.ok(css&&start>0&&end>start,file);
 const light=html.match(/<style id=rank-light281>([^]*?)<\/style>/)?.[1]||'';
 const p=await browser.newPage({viewport:{width:794,height:800}});
 await p.setContent('<style>.rank-sparkline svg{width:100%}'+css+light+'</style><section class="rankings"><section class="rank-panel" data-platform="nico"><ol class="rank-list"><li data-rank-id="lv123456"><strong class="rank-position"><span class="rank-sparkline" id="chart"><svg class="legacy"></svg></span></strong><div class="rank-content"><div class="rank-top"><div class="rank-thumbbox"></div><a class="rank-title">配信者</a></div><dl class="rank-metrics"><div><dt>来場</dt><dd>100</dd></div></dl></div></li></ol></section></section>');
 await p.addScriptTag({content:html.slice(start,end)});
 await p.evaluate(()=>{document.documentElement.dataset.rankLayout222='list';compactTrend273(document.querySelector('#chart'),'nico',[{x:10,y:12,rank:5,at:Date.now()-500000},{x:20,y:9,rank:4,comparable:true},{x:30,y:12,rank:5,comparable:true},{x:60,y:10,rank:4,comparable:false},{x:70,y:10,rank:4,comparable:true}]);});
 assert.deepEqual(await p.locator('[data-move273]').evaluateAll(ns=>ns.map(n=>n.dataset.move273)),['unknown','up','down','unknown','keep']);
 assert.equal(await p.locator('[data-connection273]').count(),3);assert.equal(await p.locator('.rank-bars273').evaluate(n=>n.getBoundingClientRect().height),22);assert.equal(await p.locator('.legacy').isVisible(),false);
 if(light){assert.equal(await p.locator('.rank-panel').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(244, 248, 253)');assert.equal(await p.locator('.rank-title').evaluate(n=>getComputedStyle(n).color),'rgb(22, 78, 147)');assert.equal(await p.locator('li').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(255, 255, 255)');await p.locator('.rank-panel').evaluate(n=>n.dataset.platform='kick');assert.equal(await p.locator('.rank-panel').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(242, 248, 243)');assert.equal(await p.locator('.rank-title').evaluate(n=>getComputedStyle(n).color),'rgb(32, 94, 57)');}
 await p.setViewportSize({width:390,height:800});assert.equal(await p.locator('.rank-bars273').evaluate(n=>n.getBoundingClientRect().height),19);
 await p.evaluate(()=>document.documentElement.dataset.rankLayout222='card');assert.equal(await p.locator('.rank-bars273').isVisible(),false);assert.ok(await p.locator('.legacy').isVisible());await p.close();
}
console.log('Compact list 273: actual-only bars, colors, gaps, card preservation, PC/mobile heights');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
