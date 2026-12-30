import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {dispatchBoard600,boardPage600} from '../rankings/board-relay-600.mjs';
const require=createRequire(import.meta.url),{createBoard600,createBoardRelay600}=require('../rankings/board-home-600.cjs'),{chromium}=require('playwright');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'board-browser-')),store=createBoard600({filename:path.join(temp,'board.sqlite')}),secret='test-only-browser-board-key-32-characters',accept=createBoardRelay600({store,secret}),origin='https://board.test';
let adminAllowed=false,enabled=true;
const fetcher=async(_url,req)=>{try{return Response.json(accept(req.headers,req.body))}catch(e){return Response.json({error:e.message},{status:e.status||503})}};
const html=fs.readFileSync('rankings/board-600.html','utf8'),width=Number(process.env.TEST_WIDTH||1480);
const opts=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']}:{};
const browser=await chromium.launch({headless:true,...opts});
try{
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin!==origin)return route.abort();
  if(url.pathname.startsWith('/api/board/')){
   const headers=await req.allHeaders();headers['cf-connecting-ip']='203.0.113.9';
   const r=await dispatchBoard600(new Request(req.url(),{method:req.method(),headers,body:req.method()==='POST'?req.postData():undefined}),{enabled,secret,homeOrigin:'https://home.test',adminAuthorized:async()=>adminAllowed,fetcher,newCategory:'talk'});
   return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:await r.text()});
  }
  if(url.pathname.startsWith('/rankings/board')){const r=boardPage600(new Request(req.url()),html,{enabled:true});return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:await r.text()});}
  return route.abort();
 });
 const checked=async()=>{await page.getByText('掲示板接続中',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)};
 await page.goto(origin+'/rankings/board');await checked();
 assert.equal(await page.title(),'かなちん掲示板');assert.equal(await page.locator('#welcomeView').isVisible(),true);assert.equal(await page.locator('#listView').isVisible(),false);assert.equal(await page.evaluate(()=>{const a=document.querySelector('main>aside').getBoundingClientRect(),s=document.querySelector('main>section').getBoundingClientRect();return innerWidth>640?Math.abs(a.width-120)<=2&&a.right<=s.left+1:a.bottom<=s.top+1;}),true);await page.locator('#welcomeFree').click();await checked();assert.equal(await page.locator('#newForm input[name=category]').inputValue(),'talk');assert.equal(await page.locator('#boards button').count(),1);assert.equal(await page.locator('#boards button').innerText(),'雑談系');assert.equal(await page.locator('#legacyBoards').isVisible(),true);assert.equal(await page.locator('.category-menu776 button[data-category]').count(),5);assert.doesNotMatch(await page.locator('.category-menu776').innerText(),/旧[・:：]|従来の板/);await page.locator('#newForm input[name=title]').fill('掲示板のテストスレ');await page.locator('#newForm textarea').fill('本文 <img src=x onerror=alert(1)>');
 await page.locator('#newForm button.primary').click();await page.getByText('受け付けました。管理者確認後に公開されます。').waitFor();assert.equal(await page.locator('#threads li').count(),0);
 // An unauthenticated viewer cannot access moderation queue.
 await page.goto(origin+'/rankings/board/admin');await page.getByText('管理者専用です',{exact:true}).waitFor();assert.equal(await page.locator('#pending .admin-row').count(),0);
 adminAllowed=true;await page.reload();await page.locator('#pending .admin-row').first().waitFor();await page.locator('#pending').getByRole('button',{name:'公開承認'}).click();await page.getByText('確認待ちはありません').waitFor();
 await page.goto(origin+'/rankings/board');await checked();assert.equal(await page.locator('#welcomeView').isVisible(),true);await page.locator('#welcomeSearch').fill('テストスレ');await page.locator('#welcomeScope').selectOption('talk');await page.locator('#welcomeSearchButton').click();await page.locator('#threads').getByRole('button',{name:'掲示板のテストスレ'}).waitFor();assert.equal(await page.locator('#welcomeView').isVisible(),false);assert.equal(await page.locator('#search').inputValue(),'テストスレ');await page.locator('#boards').getByRole('button',{name:'雑談系',exact:true}).click();await page.locator('#threads').getByRole('button',{name:'掲示板のテストスレ'}).click();await page.locator('#posts .post').first().waitFor();
 assert.equal(await page.locator('#posts img').count(),0);assert.match(await page.locator('#posts').innerText(),/<img src=x onerror=alert\(1\)>/);
 await page.locator('#posts').getByRole('button',{name:'返信',exact:true}).click();assert.equal(await page.locator('#replyForm textarea').inputValue(),'>>1\n');
 await page.locator('#replyForm textarea').fill('>>1 返信です');await page.locator('#replyForm button').click();await page.getByText('受け付けました。管理者確認後に公開されます。').waitFor();assert.equal(await page.locator('#posts .post').count(),1);
 await page.goto(origin+'/rankings/board/admin');await page.locator('#pending').getByRole('button',{name:'公開承認'}).click();await page.getByText('確認待ちはありません').waitFor();
 await page.goto(origin+'/rankings/board?id=1');await checked();await page.locator('#post-2').waitFor();await page.locator('#post-2').getByRole('button',{name:'>>1',exact:true}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'post-1');
 await page.locator('#post-2').getByRole('button',{name:'通報',exact:true}).click();await page.locator('#post-2 select').selectOption('privacy');await page.locator('#post-2').getByRole('button',{name:'通報を送信'}).click();await page.getByText('管理者へ通報しました').waitFor();
 await page.goto(origin+'/rankings/board/admin');await page.locator('#reports').getByRole('button',{name:'非表示'}).click();await page.getByText('通報はありません').waitFor();await page.locator('#adminThreads').getByRole('button',{name:'書込停止'}).click();await page.locator('#adminThreads').getByRole('button',{name:'書込再開'}).waitFor();
 await page.goto(origin+'/rankings/board?id=1');await page.locator('#post-2').waitFor();assert.equal(await page.locator('#post-2').innerText(),'2：非表示');assert.equal(await page.locator('#replyForm button').isDisabled(),true);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 // Seed only synthetic archived rows in the isolated fixture DB; actual preserved production records are not changed.
 const {DatabaseSync}=require('node:sqlite'),fixture=new DatabaseSync(path.join(temp,'board.sqlite'));try{for(const c of ['nico','kick','site']){const at=Date.now(),r=fixture.prepare("INSERT INTO board_threads(category,title,created,updated,state,locked) VALUES(?,?,?,?,?,?)").run(c,'保存fixture '+c,at,at,'public',0);fixture.prepare("INSERT INTO board_posts(thread_id,num,name,body,created,state) VALUES(?,?,?,?,?,?)").run(r.lastInsertRowid,1,'fixture','保存本文 '+c,at,'public');}}finally{fixture.close()}
 await page.goto(origin+'/rankings/board');await checked();for(const c of ['nico','kick','site']){await page.locator('.category-menu776 button[data-category='+c+']').click();assert.equal(await page.locator('#newForm').isVisible(),false);assert.match(page.url(),new RegExp('category='+c));await page.locator('#threads').getByRole('button',{name:'保存fixture '+c}).click();await page.locator('#posts').getByText('保存本文 '+c,{exact:true}).waitFor();assert.equal(await page.locator('#replyForm button.primary').isDisabled(),true);}
 await page.locator('.category-menu776 button[data-category=all]').click();for(const c of ['nico','kick','site'])await page.locator('#threads').getByRole('button',{name:'保存fixture '+c}).waitFor();assert.equal(await page.locator('#newForm').isVisible(),false);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 enabled=false;await page.goto(origin+'/rankings/board');await page.getByText('接続未確認 / 投稿停止').waitFor();assert.equal(await page.locator('#newForm button.primary').isDisabled(),true);assert.equal(errors.length,0,errors.join('\n'));
 console.log('Forum real browser create/approve/reply/report/hide/lock/XSS/unavailable PASS',width);
}finally{await browser.close();store.close();fs.rmSync(temp,{recursive:true,force:true});}
