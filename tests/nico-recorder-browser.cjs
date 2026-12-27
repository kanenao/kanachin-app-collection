'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {consoleServer,config}=require('../rankings/nico-recorder.cjs');
const html=fs.readFileSync('rankings/nico-recorder.html','utf8'),id='lv123456789',start=Date.now()-1000000;
let active=false,limit=3;
const row={title:'長い番組名と配信者名の表示テスト'.repeat(3),provider:'配信者',id,start,label:'待機中',n:0,comments:2};
const engine={
 list:()=>({settings:{enabled:active,limit,quality:'worst',reserve:20,targets:'all'},rows:[row],missing:[],targets:active?150:0,running:active?3:0,pending:active?147:0,recording:active?3:0,capacity:80}),
 detail:()=>({...row,clips:[]}),chatPage:()=>({rows:[{seq:1,at:start+1,body:'テスト本文'},{seq:2,at:start+2,body:'<img src=x onerror=alert(1)>'}]}),
 save:body=>{const c=config(body);active=c.enabled;limit=c.limit;},tick:async()=>{}
};
const srv=consoleServer(engine,html);
(async()=>{
 srv.listen(0,'127.0.0.1');await require('events').once(srv,'listening');
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [1480,390,320]){
   const page=await browser.newPage({viewport:{width,height:860}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000);
   await page.goto('http://127.0.0.1:'+srv.address().port+'/#'+id);
   await page.locator('#chat > div').filter({hasText:'テスト本文'}).waitFor();assert.equal(await page.locator('#chat time').count(),2);
   assert.equal(await page.locator('#chat img').count(),0);
   assert.equal(await page.locator('#expand').isVisible(),false);
   await page.locator('#scope').selectOption('all');
   await page.locator('#expand').check();assert.equal(await page.locator('#limit').isDisabled(),true);
   assert.equal(await page.locator('#cost').isVisible(),true);
   await page.locator('#start').click();await page.getByText('対象と許可の確認が必要です。').waitFor();
   assert.equal(active,false);
   await page.locator('#consent').check();await page.locator('#start').click();
   await page.getByText('150 枠',{exact:true}).waitFor();assert.equal(active,true);assert.equal(limit,5600);await page.locator('#queue').filter({hasText:'147 枠'}).waitFor();
   await page.locator('#stop').click();await page.getByText('停止中',{exact:true}).waitFor();assert.equal(active,false);
   await page.locator('#close').click();await page.getByRole('button',{name:'コメントを見る',exact:true}).click();
   await page.locator('#chat > div').filter({hasText:'テスト本文'}).waitFor();assert.equal(await page.locator('#chat time').count(),2);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);await page.close();
   console.log('PASS recorder dashboard, permission, live list, stop, private comments, mobile width',width);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>srv.close());
