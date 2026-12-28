import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {Worker} from 'node:worker_threads';
const require=createRequire(import.meta.url),{DatabaseSync}=require('node:sqlite'),old=require('../rankings/board-home-600.cjs'),newmod=require('../rankings/board-home-653.cjs');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'board-1000-')),filename=path.join(temp,'board.sqlite'),DAY=86400000,now=Date.now(),then=now-8*DAY;
const actor=i=>({actor:i.toString(16).padStart(64,'0'),bucket:(i+100).toString(16).padStart(64,'0')});
let store;
try{
 // An existing 1.2-format database migrates without losing its content or old boards.
 store=old.createBoard600({filename,clock:()=>then});
 store.handle('new',{category:'talk',title:'元スレ',body:'最初のレス',...actor(1)});store.handle('admin',{admin:true,action:'approve',id:1});
 store.handle('new',{category:'nico',title:'旧板の保存履歴',body:'残す内容',...actor(2)});store.handle('admin',{admin:true,action:'approve',id:2});
 store.close();store=null;
 const db=new DatabaseSync(filename);db.exec('BEGIN');
 const ins=db.prepare("INSERT INTO board_posts(thread_id,num,name,body,created,state) VALUES(1,?,?,?,?,?)");
 for(let i=2;i<=999;i++)ins.run(i,' fixture','試験本文',then,i===999?'pending':'public');db.exec('COMMIT');db.close();
 store=newmod.createBoard600({filename,clock:()=>now});
 assert.deepEqual(store.handle('health'),{state:'ready',schema:1,perThread:1000,nextThreads:true});
 const before=store.handle('thread',{id:1,offset:900});assert.equal(before.thread.maxNumber,999);assert.equal(before.thread.ended,false);assert.equal(before.posts.at(-1).number,999);assert.equal(before.posts.at(-1).state,'deleted','expired pending number retained without content');
 assert.equal(store.handle('thread',{id:2}).posts[0].body,'残す内容');assert.throws(()=>store.handle('reply',{id:2,body:'旧板への投稿',...actor(5)}),e=>e.status===423);
 assert.throws(()=>store.handle('new',{category:'nico',title:'旧板作成',body:'試験',...actor(6)}),e=>e.status===400);
 assert.throws(()=>store.handle('new',{category:'talk',title:'早い次スレ',body:'試験',previousThreadId:1,...actor(6)}),e=>e.status===409);
 // Two separate SQLite connections compete for the final reserved number.
 const sab=new SharedArrayBuffer(4),signal=new Int32Array(sab),workerSource="const {parentPort,workerData}=require('node:worker_threads'),{createBoard600}=require(workerData.mod);const s=createBoard600({filename:workerData.filename,clock:()=>workerData.now}),sig=new Int32Array(workerData.sab);parentPort.postMessage({ready:true});Atomics.wait(sig,0,0,10000);try{s.handle('reply',{id:1,body:'同時試験',...workerData.auth});parentPort.postMessage({ok:true});}catch(e){parentPort.postMessage({ok:false,status:e.status??null,code:e.code??null});}finally{s.close();}";
 const workers=[11,12].map(i=>new Worker(workerSource,{eval:true,workerData:{mod:require.resolve('../rankings/board-home-653.cjs'),filename,now,sab,auth:actor(i)}}));
 let ready=0;const results=await Promise.all(workers.map(w=>new Promise((resolve,reject)=>{w.on('error',reject);w.on('message',m=>{if(m.ready){if(++ready===2){Atomics.store(signal,0,1);Atomics.notify(signal,0,2);}}else resolve(m)});w.on('exit',code=>{if(code)reject(Error('worker '+code))})})));
 assert.equal(results.filter(r=>r.ok).length,1,'exactly one final slot');assert.ok(results.some(r=>!r.ok&&r.status===423),JSON.stringify(results));
 assert.throws(()=>store.handle('reply',{id:1,body:'1001は禁止',...actor(13)}),e=>e.status===423);
 let ended=store.handle('thread',{id:1});assert.equal(ended.thread.maxNumber,1000);assert.equal(ended.thread.ended,true);
 const pending=store.handle('admin',{admin:true,action:'queue'}).pending.find(x=>x.thread_id===1&&x.num===1000);assert.ok(pending);
 store.handle('admin',{admin:true,action:'approve',id:pending.id});let tail=store.handle('thread',{id:1,offset:900});assert.equal(tail.posts.at(-1).number,1000);
 store.handle('admin',{admin:true,action:'delete',id:pending.id});tail=store.handle('thread',{id:1,offset:900});assert.equal(tail.posts.at(-1).state,'deleted');assert.equal(tail.thread.maxNumber,1000);
 assert.throws(()=>store.handle('admin',{admin:true,action:'unlock',id:1}),e=>e.status===423);
 store.close();store=newmod.createBoard600({filename,clock:()=>now+1000});assert.equal(store.handle('thread',{id:1}).thread.maxNumber,1000);assert.throws(()=>store.handle('reply',{id:1,body:'再起動後も禁止',...actor(14)}),e=>e.status===423);
 store.handle('new',{category:'talk',title:'次スレ',body:'ユーザーが新規作成',previousThreadId:1,...actor(20)});assert.equal(store.handle('thread',{id:1}).thread.nextPending,true);assert.equal(store.handle('thread',{id:1}).thread.nextThreadId,null);
 assert.throws(()=>store.handle('new',{category:'talk',title:'重複',body:'試験',previousThreadId:1,...actor(21)}),e=>e.status===409);
 const child=store.handle('admin',{admin:true,action:'queue'}).pending.find(x=>x.title==='次スレ');store.handle('admin',{admin:true,action:'approve',id:child.id});
 assert.equal(store.handle('thread',{id:1}).thread.nextThreadId,child.thread_id);assert.equal(store.handle('thread',{id:child.thread_id}).thread.previousThreadId,1);
 assert.equal(store.handle('thread',{id:child.thread_id}).thread.maxNumber,1);assert.equal(store.handle('thread',{id:child.thread_id}).posts[0].body,'ユーザーが新規作成');
 assert.throws(()=>store.handle('new',{category:'talk',title:'重複後',body:'試験',previousThreadId:1,...actor(22)}),e=>e.status===409);
 assert.throws(()=>store.handle('new',{category:'talk',title:'早すぎる',body:'試験',previousThreadId:child.thread_id,...actor(23)}),e=>e.status===409);
 console.log('board 1000: non-destructive old migration, pending expiry tombstone, atomic concurrent cap, restart/deletion/unlock, one successor, archived old boards PASS');
}finally{store?.close();fs.rmSync(temp,{recursive:true,force:true})}
