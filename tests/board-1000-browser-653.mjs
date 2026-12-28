import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {boardDeployment643} from '../rankings/board-deployment-643.mjs';
const require=createRequire(import.meta.url),{createBoard600,createBoardRelay600}=require('../rankings/board-home-653.cjs'),{DatabaseSync}=require('node:sqlite'),{chromium}=require('playwright');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'board-1000-browser-')),filename=path.join(temp,'board.sqlite'),secret='offline-only-board-next-thread-643',origin='https://board.test',now=Date.now();
let store=createBoard600({filename,clock:()=>now});
store.handle('new',{category:'talk',title:'完了するスレッド',body:'>>1000 最終レスを参照',actor:'1'.repeat(64),bucket:'2'.repeat(64)});store.handle('admin',{admin:true,action:'approve',id:1});store.close();
const db=new DatabaseSync(filename);db.exec('BEGIN');const insert=db.prepare("INSERT INTO board_posts(thread_id,num,name,body,created,state) VALUES(1,?,'名無し','試験',?,'public')");for(let n=2;n<=1000;n++)insert.run(n,now);db.exec('UPDATE board_threads SET last_num=1000 WHERE id=1; COMMIT');db.close();
store=createBoard600({filename,clock:()=>now});
const accept=createBoardRelay600({store,secret}),html=fs.readFileSync('rankings/board-600.html','utf8'),width=Number(process.env.TEST_WIDTH||1480);let admin=false,handledNew=0,simulateOld=false;
const fetcher=async(_url,r)=>{try{const payload=JSON.parse(r.body);if(payload.action==='new')handledNew++;if(simulateOld&&payload.action==='health')return Response.json({state:'ready',schema:1});return Response.json(accept(r.headers,r.body))}catch(e){return Response.json({error:e.message},{status:e.status||503})}};
const opts=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']}:{};
const browser=await chromium.launch({headless:true,...opts});
try{
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());if(url.origin!==origin)return route.abort();
  if(url.pathname.startsWith('/api/board/')||url.pathname.startsWith('/rankings/board')){
   const headers=await req.allHeaders();headers['cf-connecting-ip']='203.0.113.8';
   const r=await boardDeployment643(new Request(req.url(),{method:req.method(),headers,body:req.method()==='POST'?req.postData():undefined}),{env:{BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:secret,KICK_ADMIN_PASSWORD:'test-admin-password'},adminReady:true,adminAuthorized:async()=>admin,homeOrigin:'https://home.test',html,fetcher});
   return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:await r.text()});
  }return route.abort();
 });
 await page.goto(origin+'/rankings/board?id=1');await page.locator('#threadEndStatus').getByText(/1000件到達/).waitFor();
 assert.equal(await page.locator('#replyForm button').isDisabled(),true);assert.match(await page.locator('#boardLimitText').innerText(),/1000件/);assert.equal(await page.locator('#createNextThread').isVisible(),true);
 assert.equal(await page.locator('#post-1').getByRole('button',{name:'>>1000',exact:true}).count(),1);
 for(let n=2;n<=10;n++){await page.locator('#nextPosts').click();await page.locator('#post-'+n*100).waitFor();}
 assert.equal(await page.locator('#nextPosts').isVisible(),false);await page.locator('#post-1').getByRole('button',{name:'>>1000',exact:true}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'post-1000');
 await page.locator('#createNextThread').click();await page.locator('#nextDraftNote').waitFor();assert.equal(handledNew,0,'opening draft does not create');
 assert.match(await page.locator('#nextDraftNote').innerText(),/前スレ：完了するスレッド/);await page.locator('#newForm input[name=title]').fill('次スレ実験');await page.locator('#newForm textarea').fill('次のスレッド本文');await page.locator('#newForm button.primary').click();await page.getByText('受け付けました。管理者確認後に公開されます。').waitFor();assert.equal(handledNew,1);
 await page.goto(origin+'/rankings/board?id=1');await page.locator('#threadEndStatus').getByText(/管理者確認待ち/).waitFor();assert.equal(await page.locator('#createNextThread').isVisible(),false);
 admin=true;await page.goto(origin+'/rankings/board/admin');await page.locator('#pending').getByRole('button',{name:'公開承認'}).click();await page.getByText('確認待ちはありません').waitFor();
 await page.goto(origin+'/rankings/board?id=1');await page.locator('#nextThreadLink').click();await page.getByRole('heading',{name:'次スレ実験'}).waitFor();assert.equal(await page.locator('#previousThreadLink').isVisible(),true);assert.equal(await page.locator('#replyForm button').isDisabled(),false);await page.locator('#previousThreadLink').click();await page.locator('#threadEndStatus').getByText(/1000件到達/).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 simulateOld=true;await page.goto(origin+'/rankings/board?id=1');await page.locator('#post-1').waitFor();assert.equal(await page.locator('#createNextThread').isVisible(),false);assert.match(await page.locator('#boardLimitText').innerText(),/500件/);
 assert.equal(errors.length,0,errors.join('\n'));console.log('board real browser 1000 archived pagination, >>1000, manual next draft, moderation, previous/next, old-home gate PASS',width);
}finally{await browser.close();store.close();fs.rmSync(temp,{recursive:true,force:true})}
