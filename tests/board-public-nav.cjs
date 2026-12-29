'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const home=fs.readFileSync('index.html','utf8'),ranking=fs.readFileSync('rankings/v23.html','utf8'),board=fs.readFileSync('rankings/board-600.html','utf8');
(async()=>{const {rankingEntryHtml541}=await import('../rankings/ranking-platform-route-541.mjs');const browser=await chromium.launch({headless:true});
try{for(const width of [1480,390,320]){const page=await browser.newPage({viewport:{width,height:900}});
await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname==='fixture.local'){
 if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:home});
 if(u.pathname==='/rankings/board')return route.fulfill({contentType:'text/html',body:board});
 if(u.pathname.startsWith('/rankings/next'))return route.fulfill({contentType:'text/html',body:rankingEntryHtml541(ranking,u)});
}return route.fulfill({json:{status:'unavailable'}});});
try{for(const path of ['/','/rankings/next/niconico','/rankings/next/kick']){
 await page.goto('https://fixture.local'+path);const link=page.locator('#boardEntry679');assert.equal(await link.count(),1);assert.equal(await link.getAttribute('href'),'/rankings/board');assert.equal(await link.isVisible(),true);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await link.click();await page.waitForURL('https://fixture.local/rankings/board');assert.match(await page.title(),/かなちん掲示板/);
}
console.log('Forum entry from homepage and both rankings at',width,'PASS');
}finally{await page.close();}}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
