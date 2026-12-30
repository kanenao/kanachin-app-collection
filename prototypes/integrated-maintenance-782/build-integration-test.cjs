'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [input,out]=process.argv.slice(2);let s=fs.readFileSync(input,'utf8').replace(/\r\n/g,'\n');
const blob=t=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(t)+'\0').update(t).digest('hex');
assert.equal(blob(s),'7ba25203f4889aa6b6dedf66eb4971f5b523418e','exact #721 fixture test');
const rep=(a,b)=>{assert.equal(s.split(a).length,2,a.slice(0,120));s=s.replace(a,()=>b)};
rep("finish=require('./installer-fixture.cjs')","finish=require('../final-signed-maintenance/installer-fixture.cjs')");
rep("const finalBytes=fs.readFileSync(process.argv[11]);assert.equal(JSON.parse(finalBytes).version,'1.4.3');","const finalBytes=fs.readFileSync(process.argv[11]);assert.equal(sha(finalBytes),'b8fe29548efdd46387e491b10740759aff64a5bf944084e1df861e726825312d');assert.equal(JSON.parse(finalBytes).version,'1.4.3');");
rep('c4a04b107596fd44ba7a59227de8c8804fd7fb26','e92c7086d4e13c172c750a748aa78b3e32407d9f');
rep("const boardDb=path.join(data,'board-v1.sqlite');",`const boardDb=path.join(data,'board-v1.sqlite'),tvDb=path.join(data,'tv-shared-chat-v1.sqlite'),tvSecret=crypto.randomBytes(32).toString('hex');
let historicCategoryId,oldPendingId,createdCategoryId;
function tvRequest(action,payload={}){const body=JSON.stringify({action,payload}),at=String(Date.now()),nonce=crypto.randomBytes(16).toString('hex');return {method:'POST',headers:{connection:'close','content-type':'application/json','x-tv-home-time':at,'x-tv-home-nonce':nonce,'x-tv-home-signature':crypto.createHmac('sha256',tvSecret).update('kanachin-tv-home-chat-v1\\n'+at+'\\n'+nonce+'\\n'+body,'utf8').digest('hex')},body}}
async function tvRaw(req){const r=await fetch(url+'/api/internal/tv-shared-chat-v1',{...req,signal:AbortSignal.timeout(10000)});return {status:r.status,data:await r.json().catch(()=>null)}}
async function tvCall(a,p){const r=await tvRaw(tvRequest(a,p));assert.equal(r.status,200,a+': '+JSON.stringify(r.data));return r.data}
const boardActor=i=>({actor:i.toString(16).padStart(64,'0'),bucket:(i+20000).toString(16).padStart(64,'0')});
`);
rep("d.exec('UPDATE board_threads SET last_num=1000 WHERE id=2; COMMIT')",`d.exec('UPDATE board_threads SET last_num=1000 WHERE id=2');
 const insert=d.prepare("INSERT INTO board_threads(category,title,created,updated,state,last_num) VALUES(?,?,?,?,?,1)"),first=d.prepare("INSERT INTO board_posts(thread_id,num,name,body,created,state) VALUES(?,1,'fixture',?,?,?)");
 historicCategoryId=Number(insert.run('nico','historic archived category',Date.now(),Date.now(),'public').lastInsertRowid);first.run(historicCategoryId,'historic body',Date.now(),'public');
 oldPendingId=Number(insert.run('talk','old pending fixture',Date.now(),Date.now(),'pending').lastInsertRowid);first.run(oldPendingId,'old pending body',Date.now(),'pending');d.exec('COMMIT')`);
rep("RANKING_BAN_SHARED_FIXTURE:'1'};url=", "RANKING_BAN_SHARED_FIXTURE:'1',RANKING_TV_CHAT_ENABLED:'1',TV_CHAT_HOME_LINK_SECRET:tvSecret,RANKING_BOARD_ACTIVE_CATEGORIES_ENABLED:'1',RANKING_BOARD_AUTO_PUBLISH_NEW_THREADS:'1'};url=");
rep("assert.equal(b.scheduledThreadDeletion,undefined);assert.equal(await tick(),false);", "assert.equal(b.scheduledThreadDeletion,undefined);assert.equal(b.activeCategoryPosting,undefined);assert.equal(b.autoPublishNewThreads,undefined);assert.equal((await tvRaw(tvRequest('init',{confirm:'TV_CHAT_HOME'}))).status,503);assert.equal(fs.existsSync(tvDb),false);assert.equal(await tick(),false);");
rep("assert.equal((await call('health')).scheduledThreadDeletion,undefined);console.log('FINAL fixture rollback", "assert.equal((await call('health')).scheduledThreadDeletion,undefined);assert.equal((await call('health')).activeCategoryPosting,undefined);assert.equal((await call('health')).autoPublishNewThreads,undefined);assert.equal(fs.existsSync(tvDb),false);console.log('FINAL fixture rollback");
rep("assert.equal(h.boardModule.sequence,1);assert.equal(await tick(),true);",`assert.equal(h.boardModule.sequence,1);assert.equal(h.activeCategoryPosting,true);assert.equal(h.autoPublishNewThreads,true);
 assert.equal((await call('thread',{id:historicCategoryId})).thread.locked,true);assert.ok((await call('admin',{admin:true,action:'queue'})).pending.some(p=>p.thread_id===oldPendingId));
 for(const [i,category] of ['talk','nico','kick','site'].entries()){const result=await call('new',{category,title:'auto public '+category,body:'synthetic first '+category,...boardActor(1000+i)});assert.equal(result.state,'public');assert.ok(Number.isSafeInteger(result.threadId));const t=await call('thread',{id:result.threadId});assert.equal(t.thread.category,category);assert.equal(t.posts.length,1);assert.equal(t.posts[0].body,'synthetic first '+category);if(category==='nico'){createdCategoryId=result.threadId;assert.equal((await call('reply',{id:createdCategoryId,body:'moderated reply',...boardActor(1050)})).state,'pending');assert.equal((await call('thread',{id:createdCategoryId})).posts.length,1);assert.equal((await call('report',{id:t.posts[0].id,reason:'abuse',...boardActor(1051)})).state,'accepted');}}
 assert.equal((await raw(request('reply',{id:historicCategoryId,body:'blocked archive',...boardActor(1060)}))).status,423);
 assert.equal((await tvRaw({method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status,401);
 assert.equal((await tvCall('init',{confirm:'TV_CHAT_HOME'})).status,'ok');assert.ok(fs.existsSync(tvDb));
 const chatPayload={room:'nico:u123',actor:'11'.repeat(32),net:'22'.repeat(32),alias:'視聴者 01010101',body:'synthetic shared fixture'};const signedChat=tvRequest('post',chatPayload);
 assert.equal((await tvRaw(signedChat)).status,200);assert.equal((await tvRaw(signedChat)).status,409);assert.equal((await tvCall('read',{room:'nico:u123',actor:'33'.repeat(32)})).rows[0].body,'synthetic shared fixture');assert.equal((await tvCall('read',{room:'nico:u124',actor:'44'.repeat(32)})).rows.length,0);
 assert.equal(await tick(),true);`);
rep("assert.equal(dueRow(legacyHiddenId).removed,1);\n console.log('FINAL fixture commit",`assert.equal(dueRow(legacyHiddenId).removed,1);assert.equal((await tvCall('read',{room:'nico:u123',actor:'33'.repeat(32)})).rows[0].body,'synthetic shared fixture');
 // Exact old version compatibility with the new database files, after a closed committed writer.
 await c.close();c=null;const chatDigest=sha(fs.readFileSync(tvDb));
 legacyChild=childProcess.spawn(process.execPath,[path.join(root,'.updates','v1.4.2','server.cjs')],{cwd:root,env:{...env,RANKING_DATA_DIR:data,RANKING_AUTO_UPDATE:'0',RANKING_BOARD_MODULAR_STAGE_TEST:'0'},stdio:['ignore','ignore','ignore','ipc']});
 let recovered=false;for(const end=Date.now()+15000;Date.now()<end;){try{await health('1.4.2');recovered=true;break}catch{}await sleep(100)}assert.ok(recovered);
 const legacyHealth=await call('health');assert.equal(legacyHealth.activeCategoryPosting,undefined);assert.equal(legacyHealth.autoPublishNewThreads,undefined);
 assert.equal((await call('thread',{id:createdCategoryId})).thread.locked,true);assert.equal((await call('thread',{id:createdCategoryId})).posts[0].body,'synthetic first nico');assert.ok((await call('admin',{admin:true,action:'queue'})).pending.some(p=>p.thread_id===oldPendingId));assert.notEqual((await tvRaw(tvRequest('read',{room:'nico:u123',actor:'33'.repeat(32)}))).status,200);assert.equal(sha(fs.readFileSync(tvDb)),chatDigest);
 console.log('INTEGRATED fixture: committed categories/atomic new thread/old pending and archive, signed shared chat, old version data compatibility');
 console.log('FINAL fixture commit`);
fs.writeFileSync(out,s,{flag:'wx'});
