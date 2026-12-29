import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createRequire} from 'node:module';import {boardApi600} from '../rankings/board-relay-600.mjs';
const require=createRequire(import.meta.url),old=require('../rankings/board-home-689.cjs'),mod=require('../rankings/board-home-691.cjs'),{DatabaseSync}=require('node:sqlite');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'board-harddelete-')),filename=path.join(temp,'board.sqlite'),origin='https://board.test',secret='fixture-hard-delete-not-a-real-secret';let admin=false,store,accept,called=[];
const open=m=>{store=m.createBoard600({filename});accept=m.createBoardRelay600({store,secret})};
const cfg={enabled:true,secret,homeOrigin:'https://home.test',adminAuthorized:async()=>admin,require1000:true,newCategory:'talk',fetcher:async(_url,r)=>{called.push(JSON.parse(r.body));try{return Response.json(accept(r.headers,r.body))}catch(e){return Response.json({error:e.message},{status:e.status||503})}}};
const get=(p,cookie='')=>boardApi600(new Request(origin+'/api/board/'+p,{headers:{cookie}}),cfg);
const post=(p,v,s)=>boardApi600(new Request(origin+'/api/board/'+p,{method:'POST',headers:{'content-type':'application/json',origin,'sec-fetch-site':'same-origin','cf-connecting-ip':'203.0.113.55',cookie:s.cookie,'x-board-csrf':s.csrf},body:JSON.stringify(v)}),cfg);
const session=async()=>{const r=await get('session'),d=await r.json();return {...d,cookie:r.headers.get('set-cookie').split(';')[0]}};
const a={actor:'1'.repeat(64),bucket:'2'.repeat(64),posterId:'a'.repeat(16)},b={actor:'3'.repeat(64),bucket:'4'.repeat(64)};
const readDb=fn=>{const d=new DatabaseSync(filename,{readOnly:true});try{return fn(d)}finally{d.close()}};
try{
 open(old);store.handle('new',{category:'talk',title:'消すスレ',body:'消す本文',name:'消す名前',...a});store.handle('admin',{admin:true,action:'approve',id:1});store.handle('reply',{id:1,body:'未承認も削除',...b});store.handle('report',{id:1,reason:'privacy',...b});store.handle('new',{category:'talk',title:'残すスレ',body:'残す本文',...b});store.handle('admin',{admin:true,action:'approve',id:3});
 const s=await session();assert.equal((await post('admin',{action:'hard-delete-thread',id:1,confirm:'DELETE #1'},s)).status,403);admin=true;called=[];assert.equal((await post('admin',{action:'hard-delete-thread',id:1,confirm:'DELETE #1'},s)).status,503);assert.deepEqual(called.map(x=>x.action),['health']);assert.equal(store.handle('thread',{id:1}).posts.length,1);
 store.close();open(mod);assert.equal(store.handle('health').hardThreadDeletion,true);
 assert.equal((await post('admin',{action:'hard-delete-thread',id:1,confirm:'DELETE #2'},s)).status,400);assert.throws(()=>store.handle('admin',{admin:true,action:'hard-delete-thread',id:1,confirm:'DELETE #2'}),e=>e.status===400);assert.equal(store.handle('thread',{id:1}).posts[0].body,'消す本文');
 assert.equal((await post('admin',{action:'hard-delete-thread',id:1,confirm:'DELETE #1'},s)).status,200);
 assert.equal((await get('thread?id=1')).status,404);assert.equal((await (await get('list?search='+encodeURIComponent('消す本文'))).json()).threads.length,0);
 readDb(d=>{assert.equal(d.prepare('SELECT count(*) n FROM board_threads WHERE id=1').get().n,0);assert.equal(d.prepare('SELECT count(*) n FROM board_posts WHERE thread_id=1').get().n,0);assert.equal(d.prepare('SELECT count(*) n FROM board_reports WHERE post_id=1').get().n,0);});
 assert.equal(store.handle('thread',{id:2}).posts[0].body,'残す本文');assert.equal((await post('admin',{action:'restore-thread',id:1},s)).status,404);
 store.close();const db=new DatabaseSync(filename);db.exec('UPDATE board_threads SET last_num=1000 WHERE id=2');db.close();open(mod);
 store.handle('new',{category:'talk',title:'次スレ',body:'次本文',previousThreadId:2,...a});const child=store.handle('admin',{admin:true,action:'queue'}).pending[0];store.handle('admin',{admin:true,action:'approve',id:child.id});const childId=child.thread_id;
 assert.equal((await post('admin',{action:'hard-delete-thread',id:childId,confirm:'DELETE #'+childId},s)).status,200);assert.equal((await get('thread?id='+childId)).status,404);assert.equal(store.handle('thread',{id:2}).thread.nextDeleted,true);
 readDb(d=>{const t=d.prepare('SELECT title,state,permanent_deleted,removed,previous_thread_id FROM board_threads WHERE id=?').get(childId);assert.equal(t.title,'');assert.equal(t.state,'deleted');assert.equal(t.permanent_deleted,1);assert.equal(t.removed,1);assert.equal(t.previous_thread_id,2);assert.equal(d.prepare('SELECT count(*) n FROM board_posts WHERE thread_id=?').get(childId).n,0)});
 assert.equal((await (await get('admin')).json()).threads.some(t=>t.id===childId),false);
 assert.throws(()=>store.handle('new',{category:'talk',title:'重複次スレ',body:'拒否',previousThreadId:2,...b}),e=>e.status===409);
 store.close();open(old);assert.throws(()=>store.handle('thread',{id:childId}),e=>e.status===404);assert.throws(()=>store.handle('new',{category:'talk',title:'旧版重複',body:'拒否',previousThreadId:2,...b}));store.close();open(mod);
 assert.equal(store.handle('thread',{id:2}).thread.nextDeleted,true);assert.equal((await post('admin',{action:'restore-thread',id:childId},s)).status,409);
 console.log('Hard deletion: admin and typed ID, old cap blocked, posts/reports physically removed, unrelated thread preserved, minimal successor tombstone, rollback and no restoration PASS');
}finally{store.close();fs.rmSync(temp,{recursive:true,force:true});}
