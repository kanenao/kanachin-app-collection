'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html','index.html']){
const html=fs.readFileSync(file,'utf8'),css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).join('\n');
for(const attr of ['data-mode','data-rank-view']){
 const page=await browser.newPage({viewport:{width:390,height:800}});
 await page.setContent('<style>'+css+'</style><button '+attr+'="kick" aria-pressed="false">Kick</button><aside id="gift-news-global180" class="gift-news-global180">ギフト速報</aside><section id="nico-gift-details-168">公式順位速報</section>');
 const visible=()=>page.evaluate(()=>['gift-news-global180','nico-gift-details-168'].map(id=>getComputedStyle(document.getElementById(id)).display!=='none'));
 assert.deepEqual(await visible(),[true,true],file);
 await page.locator('button').evaluate(b=>b.setAttribute('aria-pressed','true'));assert.deepEqual(await visible(),[false,false],file);
 await page.locator('#nico-gift-details-168').evaluate(n=>n.replaceChildren('更新後'));assert.deepEqual(await visible(),[false,false],file);
 await page.locator('button').evaluate(b=>b.setAttribute('aria-pressed','false'));assert.deepEqual(await visible(),[true,true],file);
 await page.close();
}}
console.log('Nico gift ticker and board hidden in Kick mode; restored on switch, even after refresh');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
