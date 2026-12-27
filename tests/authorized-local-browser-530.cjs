'use strict';const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/live-reporter-auto-330.html','utf8'),url='https://fixture.local/admin/live-reporter',now=Date.now(),start=now-600000;
const draft={schema:1,kind:'authorized-local-530',p:'nico',id:'lv123456',start,from:now-24001,to:now-1,materialKind:'video',claims:{video:'まな板の上に刻んだ野菜が並ぶ'},analysis:{model:'gemma3:4b',whisper:'none',frames:4,audioSeconds:0,speechSegments:0,doubleChecked:true}};
(async()=>{const {reportRoute,reportStore}=await import('../rankings/live-reporter.mjs'),browser=await chromium.launch({headless:true});try{for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const store=new Map();store.put=(k,v)=>store.set(k,structuredClone(v));const io={authorized:async()=>true,html,reply:(b,s,h)=>new Response(b,s===undefined?{}:{status:s,headers:h}),store:(a,p)=>reportStore(store,a,p,now),list:async()=>[{p:'nico',id:'lv123456',start}]};let imported=0;
 await page.route('**/*',async route=>{const req=route.request();if(req.url()!==url)return route.abort();if(req.method()==='GET')return route.fulfill({contentType:'text/html',body:html});const d=req.postDataJSON();if(d.action==='authorized-local-import')imported++;const response=await reportRoute(new Request(url,{method:'POST',headers:{origin:'https://fixture.local','content-type':'application/json','x-live-reporter':'1'},body:JSON.stringify(d)}),io);return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()});});
 try{
 await page.goto(url);const choose=page.locator('#localDraft530'),publish=page.locator('#localPublish530');assert.equal(await publish.isEnabled(),false);
 await choose.setInputFiles({name:'draft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(draft))});
 await page.locator('#localPreview530').waitFor();assert.match(await page.locator('#localPreview530').innerText(),/野菜/);
 await page.locator('#localRights530').check();assert.equal(await publish.isEnabled(),false);await page.locator('#localReview530').check();assert.equal(await publish.isEnabled(),true);assert.equal(imported,0);
 await publish.click();await page.getByText('掲載用要約を自宅サーバーに保存しました。公開ページの更新を待ってください。',{exact:true}).waitFor();
 assert.equal(imported,1);assert.equal((await reportStore(store,'read',{},now)).length,1);assert.equal(await publish.isEnabled(),false);
 await choose.setInputFiles({name:'draft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...draft,rawAudio:'prohibited'}))});
 await page.locator('#localPreview530').waitFor();await page.locator('#localRights530').check();await page.locator('#localReview530').check();await publish.click();await page.getByText('要約・時間・素材の権利確認・処理品質が掲載条件に合いません。',{exact:true}).waitFor();
 assert.equal((await reportStore(store,'read',{},now)).length,1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
 console.log('Authorized local material confirmation UI',width,'PASS');}finally{await page.close();}
 }}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
