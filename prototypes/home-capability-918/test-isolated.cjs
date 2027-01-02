'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const original=require('./modules/board-original.cjs'),candidate=require('./modules/board-candidate.cjs'),chat=require('./modules/chat-candidate.cjs');
(async()=>{
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kanachin-home-146-fixture-'));const filename=path.join(dir,'board-test.sqlite');let now=Date.now(),committed=false,category=true,auto=true;
const p=(category,i)=>({category,title:'テスト '+i,body:'fixture '+i,actor:crypto.createHash('sha256').update('actor'+i).digest('hex'),bucket:crypto.createHash('sha256').update('bucket'+i).digest('hex')});
let old=original.createBoard600({filename,clock:()=>now});assert.equal(old.handle('new',p('talk',1)).state,'pending');old.close();
const db=new DatabaseSync(filename);const archival=Number(db.prepare("INSERT INTO board_threads(category,title,created,updated,state,last_num) VALUES('nico','旧保存',?,?, 'public',1)").run(now,now).lastInsertRowid);db.prepare("INSERT INTO board_posts(thread_id,num,name,body,created,state) VALUES(?,1,'名無しさん','旧保存本文',?,'public')").run(archival,now);db.close();
let store=candidate.createBoard600({filename,clock:()=>now,committedWriter:()=>committed,allowCategoryPosting:()=>category,allowNewThreadAutoPublish:()=>auto});
assert.equal(store.handle('health',{}).activeCategoryPosting,undefined);assert.equal(store.handle('health',{}).autoPublishNewThreads,undefined);
assert.throws(()=>store.handle('new',p('nico',2)),e=>e.status===400);
assert.equal(store.handle('thread',{id:archival}).thread.locked,true);assert.equal(store.handle('thread',{id:archival}).posts[0].body,'旧保存本文');const checkPending=new DatabaseSync(filename,{readOnly:true});assert.equal(checkPending.prepare("SELECT state FROM board_posts WHERE body='fixture 1'").get().state,'pending');checkPending.close();
committed=true;assert.equal(store.handle('health',{}).activeCategoryPosting,true);assert.equal(store.handle('health',{}).autoPublishNewThreads,true);
for(const [i,c] of ['nico','kick','site','talk'].entries()){const x=store.handle('new',p(c,10+i));assert.equal(x.state,'public');const thread=store.handle('thread',{id:x.threadId});assert.equal(thread.thread.category,c);assert.equal(thread.thread.locked,false);assert.equal(thread.posts[0].body,'fixture '+(10+i));assert.equal(store.handle('reply',{...p(c,20+i),id:x.threadId}).state,'pending');}
assert.equal(store.handle('thread',{id:archival}).thread.locked,true);assert.throws(()=>store.handle('reply',{...p('nico',30),id:archival}),e=>e.status===423);
category=false;assert.equal(store.handle('health',{}).activeCategoryPosting,undefined);assert.throws(()=>store.handle('new',p('nico',31)),e=>e.status===400);
auto=false;assert.equal(store.handle('health',{}).autoPublishNewThreads,undefined);assert.equal(store.handle('new',p('talk',32)).state,'pending');
committed=false;category=auto=true;assert.equal(store.handle('health',{}).autoPublishNewThreads,undefined);
store.close();old=original.createBoard600({filename,clock:()=>now});assert.equal(old.handle('thread',{id:archival}).posts[0].body,'旧保存本文');old.close();
console.log('1.4.6 board migration, old archival read-only, pending preserved, atomic category/thread auto-public, reply moderation, revoke, reopen old version PASS');
const link='ab'.repeat(32),chatDb=path.join(dir,'tv-shared-chat-v1.sqlite');let allow=false;
const service=chat.makeTvChatHttp770({directory:dir,secret:link,enabled:true,committedWriter:()=>allow,clock:()=>now});const server=http.createServer((req,res)=>void service.http(req,res));await new Promise(r=>server.listen(0,'127.0.0.1',r));const target='http://127.0.0.1:'+server.address().port+'/api/internal/tv-shared-chat-v1';
const call=async(action,payload)=>{const body=JSON.stringify({action,payload}),at=String(now),nonce=crypto.randomBytes(16).toString('hex');return fetch(target,{method:'POST',headers:{'content-type':'application/json','x-tv-home-time':at,'x-tv-home-nonce':nonce,'x-tv-home-signature':chat.relaySignature770(link,at,nonce,body)},body});};
try{
assert.equal((await call('init',{confirm:'TV_CHAT_HOME'})).status,503);assert.equal(fs.existsSync(chatDb),false);
allow=true;assert.equal((await call('init',{confirm:'TV_CHAT_HOME'})).status,200);assert.ok(fs.existsSync(chatDb));
allow=false;assert.equal((await call('health',{})).status,503);allow=true;service.close();assert.equal((await call('health',{})).status,503);console.log('Home chat: blocked before committed proof, explicit signed init only, revocation/drain fail closed PASS');
}finally{service.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
