import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';import {boardApi600} from '../rankings/board-relay-600.mjs';
const require=createRequire(import.meta.url),old=require('../rankings/board-home-696.cjs'),mod=require('../rankings/board-home-697.cjs'),{DatabaseSync}=require('node:sqlite');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'board-trip-')),filename=path.join(temp,'board.sqlite'),origin='https://board.test',secret='offline-only-trip-key-not-production';let admin=false,store,accept,calls=[];
const open=m=>{store=m.createBoard600({filename});accept=m.createBoardRelay600({store,secret})};
const passA='fixture-only-secret-A',passB='fixture-only-secret-B';
const cfg={enabled:true,secret,homeOrigin:'https://home.test',adminAuthorized:async()=>admin,require1000:true,newCategory:'talk',fetcher:async(_url,r)=>{assert.ok(!r.body.includes(passA)&&!r.body.includes(passB),'secret must never reach home');calls.push(JSON.parse(r.body));try{return Response.json(accept(r.headers,r.body))}catch(e){return Response.json({error:e.message},{status:e.status||503})}}};
const get=(p,cookie='')=>boardApi600(new Request(origin+'/api/board/'+p,{headers:{cookie}}),cfg);
const post=(p,v,s,csrf=s.csrf)=>boardApi600(new Request(origin+'/api/board/'+p,{method:'POST',headers:{'content-type':'application/json',origin,'sec-fetch-site':'same-origin','cf-connecting-ip':'203.0.113.63',cookie:s.cookie,'x-board-csrf':csrf},body:JSON.stringify(v)}),cfg);
const session=async()=>{const r=await get('session'),d=await r.json();return {...d,cookie:r.headers.get('set-cookie').split(';')[0]}};
const auth={actor:'1'.repeat(64),bucket:'2'.repeat(64),posterId:'a'.repeat(16)};
const del=(id,threadId,number)=>({action:'delete-individual-post',id,threadId,number,confirm:'DELETE #'+threadId+'/'+number});
const readDb=fn=>{const d=new DatabaseSync(filename,{readOnly:true});try{return fn(d)}finally{d.close()}};
try{
 open(old);store.handle('new',{category:'talk',title:'既存スレ',body:'旧投稿',name:'旧◆abcdefabcdefabcd',...auth});store.handle('admin',{admin:true,action:'approve',id:1});
 const a=await session(),b=await session();assert.notEqual(a.posterId,b.posterId);calls=[];
 assert.equal((await post('reply',{id:1,name:'旧版#'+passA,body:'旧版拒否'},a)).status,503);assert.deepEqual(calls.map(x=>x.action),['health']);
 store.close();open(mod);assert.equal(store.handle('health').tripcode,true);assert.equal(store.handle('thread',{id:1}).posts[0].tripToken,undefined);
 assert.equal((await post('reply',{id:1,name:'不正◆abcdefabcdefabcd',body:'拒否'},a)).status,400);assert.equal((await post('reply',{id:1,name:'短い#short',body:'拒否'},a)).status,400);assert.equal((await post('reply',{id:1,name:'長い#'+'a'.repeat(65),body:'拒否'},a)).status,400);assert.equal((await post('reply',{id:1,name:'制御#12345678\n',body:'拒否'},a)).status,400);
 assert.equal((await post('reply',{id:1,name:'名前A#'+passA,body:'承認待ち'},a,'bad')).status,403);
 assert.equal((await post('reply',{id:1,name:'名前A#'+passA,body:'1',tripToken:'0'.repeat(16)},a)).status,200);
 assert.equal((await post('reply',{id:1,name:'名前B＃'+passA,body:'2'},b)).status,200);
 assert.equal((await post('reply',{id:1,name:'#'+passB,body:'3'},a)).status,200);
 assert.equal((await post('reply',{id:1,name:'普通',body:'4',tripToken:'a'.repeat(16)},b)).status,200);
 assert.equal((await (await get('thread?id=1')).json()).posts.length,1);admin=true;
 const q=await (await get('admin')).json();assert.equal(q.pending.length,4);assert.ok(!JSON.stringify(q).includes(passA)&&!JSON.stringify(q).includes(passB));const expected=crypto.createHmac('sha256','board-tripcode-v1:'+secret).update(passA).digest('hex').slice(0,16);assert.equal(q.pending[0].trip_token,expected);assert.equal(q.pending[0].name,'名前A');assert.equal(q.pending[1].trip_token,expected);assert.notEqual(q.pending[2].trip_token,expected);assert.equal(q.pending[2].name,'名無しさん');assert.equal(q.pending[3].trip_token,null);
 for(const p of q.pending)assert.equal((await post('admin',{action:'approve',id:p.id},a)).status,200);
 let pub=await (await get('thread?id=1')).json();assert.equal(pub.posts[1].tripToken,pub.posts[2].tripToken);assert.notEqual(pub.posts[1].posterId,pub.posts[2].posterId);assert.notEqual(pub.posts[3].tripToken,expected);assert.equal(pub.posts[4].tripToken,undefined);assert.ok(!JSON.stringify(pub).includes(passA)&&!JSON.stringify(pub).includes(passB));
 const rows=await (await get('admin?action=thread-posts&id=1')).json();assert.equal(rows.posts[1].tripToken,expected);
 assert.equal((await post('reply',{id:1,adminPost:true,name:'管理者#'+passA,body:'公式'},a)).status,200);const pending=(await (await get('admin')).json()).pending[0];assert.equal(pending.trip_token,null);assert.equal(pending.name,'管理者');assert.equal((await post('admin',{action:'approve',id:pending.id},a)).status,200);pub=await (await get('thread?id=1')).json();assert.equal(pub.posts.at(-1).authorRole,'admin');assert.equal(pub.posts.at(-1).tripToken,undefined);
 admin=false;assert.equal((await get('admin?action=thread-posts&id=1')).status,403);assert.equal((await post('admin',del(2,1,2),a)).status,403);admin=true;
 assert.equal((await post('admin',del(2,1,2),a)).status,200);assert.deepEqual((await (await get('thread?id=1')).json()).posts[1],{number:2,state:'deleted'});
 readDb(db=>{const r=db.prepare('SELECT trip_token,name,body FROM board_posts WHERE id=2').get();assert.equal(r.trip_token,null);assert.equal(r.name,'');assert.equal(r.body,'');assert.ok(!JSON.stringify(db.prepare('SELECT * FROM board_posts').all()).includes(passA));assert.ok(!JSON.stringify(db.prepare('SELECT * FROM board_posts').all()).includes(passB))});
 // Old code cannot publish any deleted token; next module startup also clears a legacy deletion's stored token.
 store.close();open(old);store.handle('admin',{admin:true,action:'delete-individual-post',id:3,threadId:1,number:3,confirm:'DELETE #1/3'});assert.deepEqual(store.handle('thread',{id:1}).posts[2],{number:3,state:'deleted'});store.close();open(mod);readDb(db=>assert.equal(db.prepare('SELECT trip_token FROM board_posts WHERE id=3').get().trip_token,null));
 assert.equal((await post('admin',{action:'delete',id:4},a)).status,200);readDb(db=>assert.equal(db.prepare('SELECT trip_token FROM board_posts WHERE id=4').get().trip_token,null));
 assert.equal((await post('admin',{action:'hard-delete-thread',id:1,confirm:'DELETE #1'},a)).status,200);assert.equal((await get('thread?id=1')).status,404);readDb(db=>assert.equal(db.prepare('SELECT count(*) n FROM board_posts WHERE thread_id=1').get().n,0));
 console.log('Tripcode: domain HMAC, same/different secret, raw pass never relayed or persisted, forged token/marker rejected, legacy unknown, approval/admin isolation, old capability/CSRF and deletion cleanup PASS');
}finally{store.close();fs.rmSync(temp,{recursive:true,force:true});}
