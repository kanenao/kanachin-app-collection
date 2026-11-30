'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html']){
const html=fs.readFileSync(file,'utf8'),css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).join('\n'),script=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(m=>m[1]).find(s=>s.includes('function rankingDesign222'));assert.ok(script,file);
const page=await browser.newPage({viewport:{width:1440,height:800}});await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><head></head><body></body></html>'}));await page.goto('https://ranking.test/');
const row=(id)=>'<li data-rank-id="'+id+'"><strong class="rank-position"><span>1位</span></strong><div class="rank-content"><div class="rank-top"><div class="rank-thumbbox"></div><div class="rank-program-info"><a class="rank-title">テスト配信</a></div></div><dl class="rank-metrics"><div class="rank-overall"><dt>独自総合勢い</dt><dd>1000</dd></div><div><dt>同時視聴者</dt><dd>100人</dd></div></dl></div></li>';
await page.setContent('<style>'+css+'</style><section class="rankings"><div class="heading"><h1>LIVE配信ランキング</h1></div><div class="rank-view-controls"></div><section class="rank-panel" data-platform="nico"><ol class="rank-list">'+row('lv123456')+row('lv234567')+'</ol></section><section class="rank-panel" data-platform="kick"><ol class="rank-list">'+row('kick1')+row('kick2')+'</ol></section></section>');
await page.addScriptTag({content:script});const list=page.locator('[data-layout222=list]'),card=page.locator('[data-layout222=card]');await card.waitFor();assert.equal(await list.getAttribute('aria-pressed'),'true');await card.click();
const columns=()=>page.locator('.rank-list').evaluateAll(nodes=>nodes.map(n=>{const rows=[...n.children].map(x=>x.getBoundingClientRect());return {side:rows[1].left>rows[0].left+10,below:rows[1].top>=rows[0].bottom-1,fit:rows.every(r=>r.right<=n.getBoundingClientRect().right+2)};}));
for(const s of await columns())assert.ok(s.side&&s.fit,JSON.stringify(s));
await list.click();for(const s of await columns())assert.ok(!s.side&&s.below&&s.fit,JSON.stringify(s));assert.equal(await page.evaluate(()=>localStorage.getItem('kanachin-ranking-layout-273')),'list');
await card.click();await page.setViewportSize({width:390,height:800});for(const s of await columns())assert.ok(!s.side&&s.below&&s.fit,JSON.stringify(s));await page.close();
}console.log('Layout 222: card/list switch, saved preference, desktop/mobile, both platforms passed');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
