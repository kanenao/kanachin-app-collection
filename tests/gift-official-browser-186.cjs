'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html','index.html']){
 const html=fs.readFileSync(file,'utf8'),script=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(m=>m[1]).find(x=>x.includes('function gnOfficialCard186'));assert.ok(script,file);
 const page=await browser.newPage({viewport:{width:390,height:800}});await page.route('**/*',route=>route.fulfill({status:200,contentType:'application/json',body:'{"status":"unavailable"}'}));
 await page.setContent('<div id="box" data-gn-official186="lv123456" data-gn-event186="202611-kohaku-shiro"></div>');await page.addScriptTag({content:script});
 const result=await page.evaluate(()=>{const e={key:'202611-kohaku-shiro',source:'official-api',scope:'audition-total',team:'白組',rank:13,points:1663816,checkedAt:new Date().toISOString()};giftNewsState180={status:'ok',rows:[{id:'lv123456',eventRanks:[e,{...e,key:'202611-kohaku-aka',team:'紅組'}]}]};gnRefreshOfficial186();const box=document.getElementById('box'),text=box.textContent;giftNewsState180={...giftNewsState180,status:'stale'};gnRefreshOfficial186();return {text,stale:box.textContent,number:box.children.length};});
 assert.match(result.text,/白組/);assert.match(result.text,/13位/);assert.match(result.text,/1,663,816 pt（公式累計）/);assert.doesNotMatch(result.text,/紅組/);assert.match(result.stale,/更新待ち/);assert.equal(result.number,1);await page.close();
 }console.log('Official card displays matching event only, exact points and stale status');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
