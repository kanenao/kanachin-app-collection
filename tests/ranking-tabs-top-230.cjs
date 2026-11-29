'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html']){
 const home=file.startsWith('/tmp/'),html=fs.readFileSync(file,'utf8'),page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.fulfill({contentType:'application/json',body:'{"status":"unavailable"}'}));
 await page.goto('https://ranking.test/rankings',{waitUntil:'domcontentloaded'});
 const tabs=page.locator('.rankings .rank-view-controls'),attr=home?'data-mode':'data-rank-view',nico=home?'niconico':'nico';
 await tabs.waitFor();await page.waitForFunction(()=>{const root=document.querySelector('.rankings'),t=root?.querySelector('.rank-view-controls'),h=root?.querySelector('.heading');return !!t&&t.parentElement===root&&(h?.parentElement===root?h.nextElementSibling===t:root.firstElementChild===t);});
 assert.deepEqual(await tabs.locator('button['+attr+']').evaluateAll((nodes,attr)=>nodes.map(n=>n.getAttribute(attr)),attr),['all',nico,'events','kick'],file);
 for(const mode of [nico,'events','kick','all']){
  const b=tabs.locator('button['+attr+'="'+mode+'"]');await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true',file+' '+mode);
  if(!home){assert.equal(await page.locator('#home-nico-gift-events').isVisible(),mode!=='kick');assert.equal(await page.locator('[data-platform="nico"]>.rank-list').evaluate(n=>getComputedStyle(n).display!=='none'&&!n.parentElement.hidden),mode!=='events'&&mode!=='kick');}
 }
 for(const width of [1280,768,390]){await page.setViewportSize({width,height:800});assert.ok(await tabs.evaluate(t=>[...t.querySelectorAll('button')].every(b=>{const r=b.getBoundingClientRect(),p=t.getBoundingClientRect();return r.width>0&&r.left>=p.left-1&&r.right<=p.right+1;})),file+' width '+width);}
 await page.close();
}
console.log('Ranking tabs: top position, four views, selection and mobile fit passed');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
