const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/nico-gift-encyclopedia.html','utf8'),now=Date.now()-30000;
const image=n=>'https://ir.cdn.nimg.jp/res/nage/thumbnail/'+n+'.png?updatedAt=100';
const row=(name,count,points,n)=>({name,count,points,firstAt:now-10000,lastAt:now,thumbnail:n?image(n):null,creatorCount:1,programCount:1});
const rows=[row('単一',1,100,'one'),row('範囲',5,900,'range'),row('未確認',10,1000,'missing'),row('0pt記録',1,0,'zero'),row('画像不一致',2,20,'a'),row('重複矛盾',2,90,'conflict')];
const rec=(name,points,n,k)=>({name,points,at:now,id:'lv123456',key:'lv123456:'+String(k).padStart(24,'0'),thumbnail:image(n)});
const recent=[rec('範囲',100,'range',1),rec('範囲',300,'range',2),rec('範囲',300,'range',2),rec('範囲',999,'other',3),rec('画像不一致',10,'b',4),rec('重複矛盾',20,'conflict',5),rec('重複矛盾',70,'conflict',5),rec('範囲',0,'range',6)];
const body={status:'ok',platform:'nico',page:1,checkedAt:now,totalCount:21,totalPoints:2000,types:6,rows,recent,nextPage:null};
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote']}: {})});
 try{
 for(const width of [1480,390,320]){
 const page=await browser.newPage({viewport:{width,height:950}}),errs=[],requests=[];
 page.on('pageerror',e=>errs.push(e.message));
 await page.route('**/*',route=>{
 const u=new URL(route.request().url());
 if(u.origin==='https://example.test'&&u.pathname==='/rankings/nico-gift-encyclopedia')return route.fulfill({contentType:'text/html',body:html});
 if(u.pathname==='/api/gift-usage'){requests.push(u.pathname);return route.fulfill({json:body});}
 if(u.pathname==='/api/gift-usage-detail'){requests.push(u.pathname);return route.fulfill({json:{status:'ok',name:'範囲',totalCount:5,totalPoints:900,creatorCount:1,programCount:1,creators:[],programs:[]}});}
 return route.abort();
 });
 await page.goto('https://example.test/rankings/nico-gift-encyclopedia');
 await page.waitForFunction(()=>document.querySelectorAll('.card').length===6);
 const values=await page.locator('.card').evaluateAll(xs=>Object.fromEntries(xs.map(x=>[x.querySelector('.name').textContent,x.querySelector('.gift-value621').textContent])));
 assert.match(values['単一'],/販売価格：未取得.*贈呈1回：100pt/);
 assert.match(values['範囲'],/贈呈1回：0〜300pt.*3件/);
 assert.match(values['範囲'],/0pt記録含む/);
 assert.match(values['未確認'],/参考pt：未取得/);
 assert.match(values['0pt記録'],/贈呈1回：0pt/);
 assert.match(values['0pt記録'],/無料未確認/);
 assert.match(values['画像不一致'],/参考pt：未取得/);
 assert.match(values['重複矛盾'],/参考pt：未取得/);
 assert.equal(requests.length,1);
 await page.getByRole('button',{name:'範囲',exact:false}).first().click();
 await page.waitForFunction(()=>document.querySelector('#detail').open);
 assert.match(await page.locator('#detailValue621').textContent(),/0〜300pt/);
 await page.waitForFunction(()=>document.querySelector('#detailStatus').textContent.includes('累計'));
 assert.equal(requests.length,2);
 await page.getByRole('button',{name:'閉じる'}).click();
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errs,[]); await page.close();console.log(width+' PASS');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
