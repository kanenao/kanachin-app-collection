'use strict';const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function(browser){
 const html=fs.readFileSync('rankings/thumb-history-page-324.html','utf8'),creator=fs.readFileSync('rankings/creator.html','utf8'),start=Date.now()-25*3600000,frames=Array.from({length:247},(_,i)=>({id:(i+1).toString(16).padStart(32,'0'),at:start+1000+i*60000,elapsed:1+i*60}));
 for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{const u=new URL(route.request().url()),q=u.searchParams;
 if(u.pathname==='/rankings/thumb-history')return route.fulfill({contentType:'text/html',body:html});
 if(u.pathname==='/api/thumb-history'){requests.push(u.href);assert.equal(q.get('start'),String(start));const before=Number(q.get('before'))||Infinity,after=Number(q.get('after'))||0,asc=q.get('order')==='asc'||after>0,eligible=frames.filter(f=>f.at<before&&f.at>after),rows=asc?eligible.slice(0,120):eligible.slice(-120);return route.fulfill({json:{schema:1,startedAt:start,frames:rows,total:frames.length,firstAt:frames[0].at,lastAt:frames.at(-1).at,olderBefore:rows[0]?.at>frames[0].at?rows[0].at:null,newerAfter:rows.at(-1)?.at<frames.at(-1).at?rows.at(-1).at:null,unlimited:true}});}
 if(u.pathname==='/api/thumb-history-image')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="24"><rect width="40" height="24"/></svg>'});
 return route.fulfill({status:404});});
 try{
 await page.goto('https://fixture.local/rankings/thumb-history?platform=kick&id=example&start='+start);
 const src=()=>page.locator('#large324').getAttribute('src'),count=()=>page.locator('#grid324 button').count();
 await page.waitForFunction(f=>document.getElementById('large324').src.includes(f),frames[0].id);
 assert.equal(await count(),120);assert.match(await page.locator('#coverage324').innerText(),/247枚保存/);assert.ok((await src()).includes(frames[0].id));
 await page.locator('#next324').click();await page.waitForFunction(f=>document.getElementById('large324').src.includes(f),frames[120].id);
 assert.equal(await count(),120);await page.locator('#next324').click();await page.waitForFunction(f=>document.getElementById('large324').src.includes(f),frames[240].id);assert.equal(await count(),7);assert.equal(await page.locator('#next324').isEnabled(),false);
 await page.locator('#last324').click();await page.waitForFunction(f=>document.getElementById('large324').src.includes(f),frames.at(-1).id);assert.equal(await count(),120);
 await page.locator('#first324').click();await page.waitForFunction(f=>document.getElementById('large324').src.includes(f),frames[0].id);assert.equal(await page.locator('#prev324').isEnabled(),false);assert.equal(requests.length,5);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
 console.log('Thumbnail full-history gallery '+width+': 247 frames oldest->newest, last and first direct navigation, max120 DOM, no overflow');
 }finally{await page.close();}
 }
 assert.match(creator,/thumbHistoryLink324\(r,true\)/);assert.match(creator,/thumbHistoryLink324\(r\)/);assert.match(creator,/\/rankings\/thumb-history\?/);
};
