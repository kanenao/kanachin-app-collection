'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const mod=require('../rankings/board-home-697.cjs'),old=require(path.resolve(process.argv[2]));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'board-scheduled-')),filename=path.join(tmp,'board.sqlite'),DAY=86400000;
let now=Date.parse('2026-12-30T08:00:00Z'),allowed=true,store;
function open(module=mod,gate=true){store=module.createBoard600({filename,clock:()=>now,...(gate?{allowScheduledDeletion:()=>allowed}:{})})}
function close(){store?.close();store=null}
const admin=(action,p={})=>store.handle('admin',{admin:true,action,...p}),auth=i=>({actor:i.toString(16).padStart(64,'0'),bucket:(i+100).toString(16).padStart(64,'0')});
const fail=(f,status)=>assert.throws(f,e=>e.status===status);
function create(i,previousThreadId){store.handle('new',{category:'talk',title:'fixture-'+i,body:'body-'+i,...auth(i),...(previousThreadId?{previousThreadId}:{})});const p=admin('queue').pending.find(r=>r.title==='fixture-'+i);admin('approve',{id:p.id});return p.thread_id}
function schedule(id){return admin('remove-thread',{id,confirm:'SCHEDULE DELETE #'+id}).scheduledDeletionAt}
function row(id){return admin('queue').threads.find(t=>t.id===id)}
function db(f){const d=new DatabaseSync(filename);try{return f(d)}finally{d.close()}}
(async()=>{try{
 open(old,false);const oldHidden=create(1);admin('remove-thread',{id:oldHidden});const legacyHide=create(2);admin('hide',{id:2});close();open();
 assert.equal(store.handle('health').scheduledThreadDeletion,true);assert.equal(row(oldHidden).scheduledDeletionAt,null);assert.equal(row(legacyHide).scheduledDeletionAt,null);
 const id=create(3);fail(()=>store.handle('admin',{action:'remove-thread',id,confirm:'SCHEDULE DELETE #'+id}),403);fail(()=>admin('remove-thread',{id,confirm:'SCHEDULE DELETE #999'}),400);
 allowed=false;fail(()=>schedule(id),503);assert.equal(row(id).state,'public');allowed=true;const first=schedule(id);assert.equal(first,now+DAY);assert.equal(row(id).scheduledDeletionAt,first);
 now=first-1;close();open();assert.equal(row(id).removed,1);assert.equal(row(id).scheduledDeletionAt,first);assert.equal(admin('thread-posts',{id}).posts[0].body,'body-3');
 admin('restore-thread',{id});assert.equal(row(id).scheduledDeletionAt,null);const second=schedule(id);assert.equal(second,now+DAY);now=first;assert.equal(row(id).scheduledDeletionAt,second);
 // Old module may restore then re-remove; trigger cancels original schedule, not reschedules.
 close();open(old,false);admin('restore-thread',{id});admin('remove-thread',{id});close();open();now=second+1;store.purgeExpired();assert.equal(row(id).scheduledDeletionAt,null);assert.equal(row(id).removed,1);assert.equal(row(oldHidden).removed,1);assert.equal(row(legacyHide).state,'hidden');
 admin('restore-thread',{id});let due=schedule(id);const id2=create(4);assert.equal(schedule(id2),due);
 close();allowed=false;open();now=due;store.purgeExpired();assert.ok(row(id)&&row(id2));assert.equal(store.handle('health').scheduledThreadDeletion,undefined);
 close();open(mod,false);store.purgeExpired();assert.ok(row(id)&&row(id2));close();allowed=true;open();
 // Failure in second deletion rolls back entire atomic due batch.
 db(d=>d.exec("CREATE TRIGGER fixture_fail BEFORE DELETE ON board_threads WHEN OLD.id="+id2+" BEGIN SELECT RAISE(ABORT,'fixture failure'); END"));
 assert.throws(()=>store.purgeExpired(),/fixture failure/);db(d=>{assert.equal(d.prepare('SELECT count(*) n FROM board_threads WHERE id IN (?,?)').get(id,id2).n,2);d.exec('DROP TRIGGER fixture_fail')});
 store.purgeExpired();assert.equal(row(id),undefined);assert.equal(row(id2),undefined);fail(()=>admin('restore-thread',{id}),404);assert.ok(row(oldHidden)&&row(legacyHide));
 const parent=create(5);db(d=>d.prepare('UPDATE board_threads SET last_num=1000 WHERE id=?').run(parent));const successor=create(6,parent);const linkedDue=schedule(successor);now=linkedDue;store.purgeExpired();assert.equal(store.handle('thread',{id:parent}).thread.nextDeleted,true);db(d=>{const t=d.prepare('SELECT title,permanent_deleted,scheduled_delete_at FROM board_threads WHERE id=?').get(successor);assert.deepEqual({...t},{title:'',permanent_deleted:1,scheduled_delete_at:null});assert.equal(d.prepare('SELECT count(*) n FROM board_posts WHERE thread_id=?').get(successor).n,0)});
 const manual=create(7);schedule(manual);admin('hard-delete-thread',{id:manual,confirm:'DELETE #'+manual});assert.equal(row(manual),undefined);
 const signed=create(8),secret='offline-fixture-deletion-secret-not-real',accept=mod.createBoardRelay600({store,secret,clock:()=>now}),body=JSON.stringify({action:'admin',payload:{admin:true,action:'remove-thread',id:signed,confirm:'SCHEDULE DELETE #'+signed}}),nonce=crypto.randomUUID(),stamp=String(now),headers={'x-board-time':stamp,'x-board-nonce':nonce,'x-board-signature':crypto.createHmac('sha256','kanachin:board-relay:v1:'+secret).update(stamp+'\n'+nonce+'\n'+body).digest('hex')};assert.equal(accept(headers,body).scheduledDeletionAt,now+DAY);fail(()=>accept(headers,body),429);
 // No board requests or scheduledPurge call: committed writer timer must remove due row.
 now+=DAY;await new Promise(r=>setTimeout(r,62000));db(d=>assert.equal(d.prepare('SELECT count(*) n FROM board_threads WHERE id=?').get(signed).n,0));
 console.log('Scheduled deletion: timer without traffic, authorization, exact 24h, restart, old rollback cancellation, trial block, atomic failure/rollback, successor, manual and HMAC replay PASS');
}finally{close();fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}})().catch(e=>{console.error(e);process.exitCode=1});
