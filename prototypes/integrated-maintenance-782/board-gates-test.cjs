'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const newer=require(path.resolve(process.argv[2])),old=require(path.resolve(process.argv[3])),dir=fs.mkdtempSync(path.join(os.tmpdir(),'committed-board-fixture-')),filename=path.join(dir,'board.sqlite');
let c=false,a=false,store,now=Date.now();const actor=i=>({actor:i.toString(16).padStart(64,'0'),bucket:(i+100).toString(16).padStart(64,'0')});const fail=(fn,status)=>assert.throws(fn,e=>e.status===status);
const open=m=>store=m.createBoard600({filename,clock:()=>now,allowCategoryPosting:()=>c,allowNewThreadAutoPublish:()=>a}),close=()=>{store?.close();store=null;},db=fn=>{const d=new DatabaseSync(filename);try{return fn(d)}finally{d.close()}};
const admin=(action,p={})=>store.handle('admin',{admin:true,action,...p});
const submit=(n,category,previousThreadId)=>store.handle('new',{category,title:'fixture-'+n,body:'body-'+n,...actor(n),...(previousThreadId?{previousThreadId}:{})});
try{
 open(old);assert.equal(submit(1,'talk').state,'pending');const pending=admin('queue').pending[0];const historical=db(d=>{const t=d.prepare("INSERT INTO board_threads(category,title,created,updated,state,last_num) VALUES('nico','historic archived',?,?,'public',1)").run(now,now);d.prepare("INSERT INTO board_posts(thread_id,num,name,body,created,state) VALUES(?,1,'fixture','historic body',?,'public')").run(t.lastInsertRowid,now);return Number(t.lastInsertRowid)});close();
 open(newer);assert.equal(store.handle('health').activeCategoryPosting,undefined);assert.equal(store.handle('health').autoPublishNewThreads,undefined);assert.equal(submit(2,'talk').state,'pending');fail(()=>submit(3,'nico'),503);
 c=true;assert.equal(store.handle('health').activeCategoryPosting,true);assert.equal(submit(4,'nico').state,'pending');a=true;assert.equal(store.handle('health').autoPublishNewThreads,true);
 const ids={};for(const [i,category] of ['talk','nico','kick','site'].entries()){const r=submit(10+i,category);assert.equal(r.state,'public');assert.ok(Number.isSafeInteger(r.threadId));ids[category]=r.threadId;const t=store.handle('thread',{id:r.threadId});assert.equal(t.thread.category,category);assert.equal(t.posts.length,1);assert.equal(t.posts[0].number,1);assert.equal(t.posts[0].body,'body-'+(10+i));}
 assert.equal(admin('queue').pending.find(p=>p.id===pending.id).title,'fixture-1');assert.equal(store.handle('thread',{id:historical}).thread.locked,true);assert.equal(store.handle('thread',{id:historical}).posts[0].body,'historic body');fail(()=>store.handle('reply',{id:historical,body:'block',...actor(20)}),423);
 const r=store.handle('reply',{id:ids.nico,body:'moderated reply',...actor(21)});assert.equal(r.state,'pending');assert.equal(store.handle('thread',{id:ids.nico}).posts.length,1);assert.equal(admin('queue').pending.find(p=>p.body==='moderated reply').num,2);
 assert.equal(store.handle('report',{id:store.handle('thread',{id:ids.nico}).posts[0].id,reason:'abuse',...actor(22)}).state,'accepted');
 db(d=>d.prepare('UPDATE board_threads SET last_num=1000 WHERE id=?').run(ids.kick));fail(()=>submit(24,'nico',ids.kick),409);const next=submit(25,'kick',ids.kick);assert.equal(next.state,'public');assert.equal(store.handle('thread',{id:next.threadId}).thread.previousThreadId,ids.kick);
 a=false;c=false;assert.equal(store.handle('health').autoPublishNewThreads,undefined);assert.equal(submit(26,'talk').state,'pending');fail(()=>submit(27,'site'),503);close();
 open(old);assert.equal(store.handle('thread',{id:ids.nico}).thread.locked,true);assert.equal(store.handle('thread',{id:ids.nico}).posts[0].body,'body-11');assert.equal(admin('queue').pending.find(p=>p.id===pending.id).title,'fixture-1');close();
 console.log('PASS board gated category + atomic first-post auto-public; old pending archive reply report and rollback remain');
}finally{close();fs.rmSync(dir,{recursive:true,force:true});}
