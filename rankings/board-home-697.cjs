'use strict';
const {DatabaseSync}=require('node:sqlite');
const crypto=require('node:crypto');
const DAY=86400000, RETENTION=90*DAY, LIMITS={threads:1000,posts:20000,pending:300,perThread:1000,reports:1000};
const CATEGORIES=['nico','kick','talk','site'];
const ID=/^[a-f0-9]{64}$/;
const reasons=['spam','privacy','abuse','other'];
const err=(status,message)=>Object.assign(Error(message),{status});
const n=(v,min=1,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max?v:null;
function clean(v,max,{optional=false,lines=false}={}){
 if(typeof v!=='string')throw err(400,'入力形式が不正です');
 v=v.normalize('NFKC').replace(/\r\n?/g,'\n').trim();
 if((!optional&&!v)||[...v].length>max||/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(v)||(!lines&&v.includes('\n')))throw err(400,'入力文字数・形式を確認してください');
 // No links, e-mail, telephone-like strings or obvious targeting identifiers in submissions.
 if(/(?:https?:|www\.|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|(?:\+?81[- ]?)?0\d{1,3}[- ]\d{2,4}[- ]\d{3,4}|(?:\+81|0)\d{9,10})/i.test(v))throw err(400,'URL・連絡先等の個人情報は投稿できません');
 return v;
}
function createBoard600({filename,clock=Date.now,allowScheduledDeletion=null,allowCategoryPosting=null}){
 if(typeof filename!=='string'||!filename)throw Error('explicit board file path required');
 const db=new DatabaseSync(filename);
 db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=200; PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA max_page_count=32768; PRAGMA journal_size_limit=4194304; PRAGMA wal_autocheckpoint=100;');
 db.exec(`CREATE TABLE IF NOT EXISTS board_threads (id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT NOT NULL, title TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL, state TEXT NOT NULL, locked INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS board_posts (id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id INTEGER NOT NULL REFERENCES board_threads(id) ON DELETE CASCADE, num INTEGER NOT NULL, name TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL, state TEXT NOT NULL, UNIQUE(thread_id,num));
 CREATE TABLE IF NOT EXISTS board_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL REFERENCES board_posts(id) ON DELETE CASCADE, reason TEXT NOT NULL, created INTEGER NOT NULL, bucket TEXT NOT NULL, UNIQUE(post_id,bucket));
 CREATE TABLE IF NOT EXISTS board_nonces (nonce TEXT PRIMARY KEY, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS board_limits (bucket TEXT NOT NULL, kind TEXT NOT NULL, period INTEGER NOT NULL, expires INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(bucket,kind,period));
 CREATE INDEX IF NOT EXISTS board_threads_public ON board_threads(state,category,updated DESC);
 CREATE INDEX IF NOT EXISTS board_posts_state ON board_posts(state,created);
 CREATE INDEX IF NOT EXISTS board_limits_exp ON board_limits(expires);`);
 const q=s=>db.prepare(s),one=(s,...a)=>q(s).get(...a),all=(s,...a)=>q(s).all(...a),run=(s,...a)=>q(s).run(...a);
 // Monotonic floor and at most one pending/public successor. Migrate non-destructively.
 db.exec('BEGIN IMMEDIATE');
 try {
  const cols=new Set(all('PRAGMA table_info(board_threads)').map(x=>x.name));
  if(!cols.has('last_num'))db.exec('ALTER TABLE board_threads ADD COLUMN last_num INTEGER NOT NULL DEFAULT 0');
  if(!cols.has('previous_thread_id'))db.exec('ALTER TABLE board_threads ADD COLUMN previous_thread_id INTEGER');
  if(!cols.has('removed'))db.exec('ALTER TABLE board_threads ADD COLUMN removed INTEGER NOT NULL DEFAULT 0');
  if(!cols.has('category_write_v1'))db.exec('ALTER TABLE board_threads ADD COLUMN category_write_v1 INTEGER NOT NULL DEFAULT 0 CHECK(category_write_v1 IN (0,1))');
  if(!cols.has('scheduled_delete_at'))db.exec('ALTER TABLE board_threads ADD COLUMN scheduled_delete_at INTEGER');
  if(!cols.has('permanent_deleted'))db.exec('ALTER TABLE board_threads ADD COLUMN permanent_deleted INTEGER NOT NULL DEFAULT 0');
  if(!all('PRAGMA table_info(board_posts)').some(x=>x.name==='poster_id'))db.exec('ALTER TABLE board_posts ADD COLUMN poster_id TEXT');
  if(!all('PRAGMA table_info(board_posts)').some(x=>x.name==='author_role'))db.exec('ALTER TABLE board_posts ADD COLUMN author_role TEXT');
  if(!all('PRAGMA table_info(board_posts)').some(x=>x.name==='trip_token'))db.exec('ALTER TABLE board_posts ADD COLUMN trip_token TEXT');
  db.exec("UPDATE board_posts SET trip_token=NULL WHERE state='deleted' AND trip_token IS NOT NULL");
  db.exec("UPDATE board_threads SET last_num=MAX(last_num,COALESCE((SELECT MAX(num) FROM board_posts WHERE thread_id=board_threads.id),0)) WHERE last_num<COALESCE((SELECT MAX(num) FROM board_posts WHERE thread_id=board_threads.id),0)");
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS board_next_active653 ON board_threads(previous_thread_id) WHERE previous_thread_id IS NOT NULL AND state IN ('pending','public')");
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS board_next_reserved684 ON board_threads(previous_thread_id) WHERE previous_thread_id IS NOT NULL AND (state IN ('pending','public') OR removed=1)");
  // Compatibility: old module restore/remove or legacy hide cannot leave a stale schedule.
  db.exec(`CREATE INDEX IF NOT EXISTS board_scheduled_delete710 ON board_threads(scheduled_delete_at) WHERE scheduled_delete_at IS NOT NULL;
  CREATE TRIGGER IF NOT EXISTS board_cancel_schedule710 AFTER UPDATE OF state,removed,permanent_deleted ON board_threads
  WHEN OLD.scheduled_delete_at IS NOT NULL AND (NEW.state IS NOT OLD.state OR NEW.removed IS NOT OLD.removed OR NEW.permanent_deleted IS NOT OLD.permanent_deleted)
  BEGIN UPDATE board_threads SET scheduled_delete_at=NULL WHERE id=NEW.id; END;`);
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
 let lastPurge=0,readMinute=-1,reads=0,searches=0;
 function readBudget(action,p,now){const minute=Math.floor(now/60000);if(readMinute!==minute){readMinute=minute;reads=searches=0;}if(++reads>240)throw err(429,'掲示板の閲覧が混雑しています');if(action==='list'&&typeof p.search==='string'&&p.search.trim()&&++searches>30)throw err(429,'検索回数の上限です。時間をおいてください');}
 function categoryReady(){try{return typeof allowCategoryPosting==='function'&&allowCategoryPosting()===true}catch{return false}}
 function categoryWritable(t){return !!t&&(t.category==='talk'||CATEGORIES.includes(t.category)&&t.category_write_v1===1&&categoryReady());}
 function scheduledReady(){try{return typeof allowScheduledDeletion==='function'&&allowScheduledDeletion()===true}catch{return false}}
 function hardDelete(t){
  const linked=t.previous_thread_id!=null||!!one('SELECT id FROM board_threads WHERE previous_thread_id=? LIMIT 1',t.id);
  if(linked){run('DELETE FROM board_posts WHERE thread_id=?',t.id);run("UPDATE board_threads SET title='',state='deleted',locked=1,removed=1,permanent_deleted=1,scheduled_delete_at=NULL WHERE id=?",t.id);}
  else run('DELETE FROM board_threads WHERE id=?',t.id);
 }
 function scheduledPurge(now){
  if(!scheduledReady()||!Number.isSafeInteger(now)||now<DAY)return;
  // May run inside the nonce transaction or independently; savepoint is atomic in both.
  db.exec('SAVEPOINT board_due710');try{
   const due=all("SELECT id,previous_thread_id FROM board_threads WHERE scheduled_delete_at<=? AND scheduled_delete_at IS NOT NULL AND state='hidden' AND removed=1 AND permanent_deleted=0 ORDER BY scheduled_delete_at,id LIMIT 100",now);
   for(const t of due){if(!scheduledReady())throw Error('scheduled deletion gate closed');hardDelete(t);}
   db.exec('RELEASE board_due710');
  }catch(e){db.exec('ROLLBACK TO board_due710; RELEASE board_due710');throw e}
 }
 function purge(now){
  scheduledPurge(now);
  if(lastPurge&&now-lastPurge<60000)return;
  run('DELETE FROM board_limits WHERE expires<=?',now);
  run('DELETE FROM board_nonces WHERE expires<=?',now);
  run('DELETE FROM board_reports WHERE created<=?',now-7*DAY);
  // Expiry is from creation, not activity: no unlimited retention through bumps.
  run('DELETE FROM board_threads WHERE created<=? AND scheduled_delete_at IS NULL',now-RETENTION);
  run("UPDATE board_posts SET state='deleted',name='',body='',poster_id=NULL,author_role=NULL,trip_token=NULL WHERE state='pending' AND created<=? AND num>1",now-7*DAY);
  run("DELETE FROM board_threads WHERE state='pending' AND created<=?",now-7*DAY);
  lastPurge=now;
 }
 const count=(table,where='')=>one('SELECT count(*) AS n FROM '+table+(where?' WHERE '+where:'')).n;
 function tx(fn){db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
 function rate(actor,bucket,kind,limit,interval,now){
  if(!ID.test(actor)||!ID.test(bucket))throw err(403,'署名済み投稿セッションが必要です');
  const period=Math.floor(now/interval),expires=(period+1)*interval;
  for(const key of [actor,bucket]){
   const r=one('SELECT count FROM board_limits WHERE bucket=? AND kind=? AND period=?',key,kind,period);
   if((r?.count||0)>=limit)throw err(429,'連続投稿を制限しました。時間をおいてください');
   run('INSERT INTO board_limits(bucket,kind,period,expires,count) VALUES(?,?,?,?,1) ON CONFLICT(bucket,kind,period) DO UPDATE SET count=count+1',key,kind,period,expires);
  }
  const global='0'.repeat(64),span=60000,p=Math.floor(now/span);
  if((one('SELECT count FROM board_limits WHERE bucket=? AND kind=? AND period=?',global,'global',p)?.count||0)>=100)throw err(429,'ただいま投稿受付が混雑しています');
  run('INSERT INTO board_limits(bucket,kind,period,expires,count) VALUES(?,?,?,?,1) ON CONFLICT(bucket,kind,period) DO UPDATE SET count=count+1',global,'global',p,(p+1)*span);
 }
 const threadPublic=r=>({id:r.id,category:r.category,title:r.title,createdAt:r.created,updatedAt:r.updated,locked:!!r.locked||!categoryWritable(r),categoryWritable:categoryWritable(r),posts:r.posts??0,maxNumber:r.last_num,perThread:LIMITS.perThread,ended:r.last_num>=LIMITS.perThread});
 function list(p){
  const category=CATEGORIES.includes(p.category)?p.category:null,search=typeof p.search==='string'?p.search.normalize('NFKC').trim().slice(0,80):'',offset=n(p.offset,0,1000)||0;
  const term='%'+search.replace(/[\\%_]/g,'\\$&')+'%';
  const rows=all(`SELECT t.*, (SELECT COUNT(*) FROM board_posts p WHERE p.thread_id=t.id AND p.state='public') posts FROM board_threads t WHERE t.state='public' AND t.removed=0 AND (? IS NULL OR t.category=?) AND (?='' OR t.title LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM board_posts p WHERE p.thread_id=t.id AND p.state='public' AND p.body LIKE ? ESCAPE '\\')) ORDER BY t.updated DESC,t.id DESC LIMIT 51 OFFSET ?`,category,category,search,term,term,offset);
  return {threads:rows.slice(0,50).map(threadPublic),next:rows.length>50?offset+50:null,retentionDays:90};
 }
 function thread(p){
  const id=n(p.id),offset=n(p.offset,0,LIMITS.perThread)||0;
  const t=id&&one("SELECT * FROM board_threads WHERE id=? AND state='public' AND removed=0",id);
  if(!t)throw err(404,'スレッドが見つかりません');
  const rows=all("SELECT id,num,name,body,created,state,poster_id,author_role,trip_token FROM board_posts WHERE thread_id=? AND state IN ('public','hidden','deleted') ORDER BY num LIMIT 101 OFFSET ?",id,offset);
  const previous=t.previous_thread_id?one("SELECT id FROM board_threads WHERE id=? AND state='public' AND removed=0",t.previous_thread_id):null;
  const nextThread=one("SELECT id,state,removed,permanent_deleted FROM board_threads WHERE previous_thread_id=? AND (state IN ('pending','public') OR removed=1)",id);
  const info=threadPublic({...t,posts:one("SELECT count(*) AS n FROM board_posts WHERE thread_id=? AND state='public'",id).n});
  return{thread:{...info,previousThreadId:previous?.id??null,nextThreadId:nextThread?.state==='public'&&!nextThread.removed?nextThread.id:null,nextPending:nextThread?.state==='pending'&&!nextThread.removed,nextBlocked:!!nextThread?.removed&&!nextThread.permanent_deleted,nextDeleted:nextThread?.permanent_deleted===1},posts:rows.slice(0,100).map(r=>r.state==='public'?{id:r.id,number:r.num,name:r.name,body:r.body,createdAt:r.created,posterId:r.author_role==='admin'?null:/^[a-f0-9]{16}$/.test(r.poster_id||'')?r.poster_id:null,...(r.author_role==='admin'?{authorRole:'admin'}:{...(typeof r.trip_token==='string'&&/^[a-f0-9]{16}$/.test(r.trip_token)?{tripToken:r.trip_token}:{})})}:{number:r.num,state:r.state}),next:rows.length>100?offset+100:null};
 }
 function submit(p,now,create){
  const adminPost=p.verifiedAdminPost===true,typedName=adminPost?'':clean(p.name??'',40,{optional:true});
  if(!adminPost&&/[#＃◆◇◈◊⬥⬦♦♢]/u.test(typedName))throw err(400,'名前に識別用の記号を直接入力できません');
  const tripToken=!adminPost&&typeof p.tripToken==='string'&&/^[a-f0-9]{16}$/.test(p.tripToken)?p.tripToken:null;
  if(!adminPost&&p.tripToken!=null&&!tripToken)throw err(400,'識別文字列が不正です');
  const name=adminPost?'管理者':typedName||'名無しさん',body=clean(p.body,1000,{lines:true}),title=create?clean(p.title,80):null;
  if(!adminPost&&/^(?:公式[・:： ]*)?(?:管理者(?:ID)?|admin|administrator)$/iu.test(name))throw err(400,'管理者専用の名前は使用できません');
  if(create&&!CATEGORIES.includes(p.category))throw err(400,'カテゴリが不正です');if(create&&p.category!=='talk'&&!categoryReady())throw err(503,'カテゴリ投稿は準備中です');
  const posterId=!adminPost&&typeof p.posterId==='string'&&/^[a-f0-9]{16}$/.test(p.posterId)?p.posterId:null;
  const previous=create&&p.previousThreadId!=null?n(p.previousThreadId):null;if(create&&p.previousThreadId!=null&&!previous)throw err(400,'前スレッドIDが不正です');
  return tx(()=>{
   rate(p.actor,p.bucket,create?'thread':'reply',create?3:6,create?DAY:300000,now);
   if(count('board_posts')>=LIMITS.posts||count('board_posts',"state='pending'")>=LIMITS.pending)throw err(503,'投稿受付上限です。管理者確認をお待ちください');
   let id,num;
   if(create){
    if(p.category!=='talk'&&!categoryReady())throw err(503,'カテゴリ投稿は準備中です');
    if(count('board_threads')>=LIMITS.threads)throw err(503,'スレッド数上限に達しました');
    if(previous){
     const parent=one("SELECT id,category,last_num,category_write_v1 FROM board_threads WHERE id=? AND state='public' AND removed=0",previous);if(!parent||parent.category!==p.category||!categoryWritable(parent)||parent.last_num<LIMITS.perThread)throw err(409,'終了済みの掲示板スレッドのみ次スレ作成可能です');
     const existing=one("SELECT state FROM board_threads WHERE previous_thread_id=? AND (state IN ('pending','public') OR removed=1)",previous);if(existing)throw err(409,existing.state==='pending'?'次スレは管理者確認待ちです':'次スレは作成済みです');
    }
    id=Number(run("INSERT INTO board_threads(category,title,created,updated,state,last_num,previous_thread_id,category_write_v1) VALUES(?,?,?,?,'pending',1,?,?)",p.category,title,now,now,previous,p.category==='talk'?0:1).lastInsertRowid);num=1;
   }else{
    id=n(p.id);const t=id&&one("SELECT * FROM board_threads WHERE id=? AND state='public' AND removed=0",id);
    if(!t)throw err(404,'スレッドが見つかりません');if(!categoryWritable(t)||t.locked)throw err(423,'スレッドは書き込み停止中です');
    const last=t.last_num;if(!Number.isSafeInteger(last)||last<1)throw err(503,'レス番号を確認できません');if(last>=LIMITS.perThread)throw err(423,'1000件到達・受付終了です');num=last+1;
    if(!run("UPDATE board_threads SET last_num=? WHERE id=? AND last_num=? AND locked=0 AND state='public' AND removed=0",num,id,last).changes)throw err(409,'レス番号が更新されました。再確認してください');
   }
   run("INSERT INTO board_posts(thread_id,num,name,body,created,state,poster_id,author_role,trip_token) VALUES(?,?,?,?,?,'pending',?,?,?)",id,num,name,body,now,posterId,adminPost?'admin':null,tripToken);
   return {state:'pending',message:'管理者確認後に公開されます'};
  });
 }
 function report(p,now){
  if(!n(p.id)||!reasons.includes(p.reason))throw err(400,'通報形式が不正です');
  return tx(()=>{rate(p.actor,p.bucket,'report',5,3600000,now);
   if(count('board_reports')>=LIMITS.reports)throw err(503,'通報受付上限です');
   if(!one("SELECT p.id FROM board_posts p JOIN board_threads t ON t.id=p.thread_id WHERE p.id=? AND p.state='public' AND t.state='public' AND t.removed=0",p.id))throw err(404,'対象がありません');
   run('INSERT OR IGNORE INTO board_reports(post_id,reason,created,bucket) VALUES(?,?,?,?)',p.id,p.reason,now,p.bucket);
   return {state:'accepted'};
  });
 }
 function admin(p,now){
  if(p.admin!==true)throw err(403,'管理者専用です');
  if(p.action==='thread-posts'){
   readBudget('admin',p,now);
   const id=n(p.id),offset=n(p.offset,0,LIMITS.perThread)||0,t=id&&one('SELECT id,title,category,state,locked,removed,last_num,scheduled_delete_at FROM board_threads WHERE id=? AND permanent_deleted=0',id);if(!t)throw err(404,'対象スレッドがありません');
   const rows=all('SELECT id,num,name,body,created,state,poster_id,author_role,trip_token FROM board_posts WHERE thread_id=? ORDER BY num LIMIT 101 OFFSET ?',id,offset);
   return {thread:{id:t.id,title:t.title,category:t.category,state:t.state,locked:!!t.locked,removed:!!t.removed,maxNumber:t.last_num,scheduledDeletionAt:t.scheduled_delete_at??null},posts:rows.slice(0,100).map(r=>r.state==='deleted'?{number:r.num,state:'deleted'}:{id:r.id,number:r.num,state:r.state,name:r.name,body:r.body,createdAt:r.created,posterId:r.author_role==='admin'?null:/^[a-f0-9]{16}$/.test(r.poster_id||'')?r.poster_id:null,...(r.author_role==='admin'?{authorRole:'admin'}:{...(typeof r.trip_token==='string'&&/^[a-f0-9]{16}$/.test(r.trip_token)?{tripToken:r.trip_token}:{})})}),next:rows.length>100?offset+100:null};
  }
  if(p.action==='queue'){
   const threadOffset=n(p.threadOffset,0,LIMITS.threads)||0,threads=all('SELECT id,category,title,state,locked,updated,last_num,removed,category_write_v1,scheduled_delete_at AS scheduledDeletionAt FROM board_threads WHERE permanent_deleted=0 ORDER BY updated DESC,id DESC LIMIT 51 OFFSET ?',threadOffset);
   return{
   pending:all("SELECT p.id,p.thread_id,p.num,p.name,p.body,p.created,p.author_role,p.trip_token,t.title,t.category FROM board_posts p JOIN board_threads t ON t.id=p.thread_id WHERE p.state='pending' AND t.removed=0 ORDER BY p.created,p.id LIMIT 30"),
   reports:all("SELECT r.id,r.post_id,r.reason,r.created,p.thread_id,p.num,p.body FROM board_reports r JOIN board_posts p ON p.id=r.post_id ORDER BY r.created LIMIT 30"),
   threads:threads.slice(0,50).map(({category_write_v1,...t})=>({...t,categoryWritable:categoryWritable({...t,category_write_v1}),ended:t.last_num>=LIMITS.perThread})),threadOffset,threadsNext:threads.length>50?threadOffset+50:null
  };}
  if(!n(p.id))throw err(400,'対象IDが不正です');
  return tx(()=>{
   if(p.action==='delete-individual-post'){
    if(!n(p.threadId)||!n(p.number,1,LIMITS.perThread)||p.confirm!=='DELETE #'+p.threadId+'/'+p.number)throw err(400,'削除対象レスの再確認が必要です');
    const r=one('SELECT p.id,p.thread_id,p.num,p.state,t.permanent_deleted FROM board_posts p JOIN board_threads t ON t.id=p.thread_id WHERE p.id=?',p.id);
    if(!r||r.permanent_deleted||r.thread_id!==p.threadId||r.num!==p.number)throw err(404,'対象レスがありません');
    if(r.state==='deleted')throw err(409,'削除済みのレスです');
    // Preserve thread, title, original response number and successor relation; erase only selected response content.
    run("UPDATE board_posts SET state='deleted',body='',name='',poster_id=NULL,author_role=NULL,trip_token=NULL WHERE id=?",p.id);
    run('DELETE FROM board_reports WHERE post_id=?',p.id);return {state:'ok'};
   }
   if(p.action==='hard-delete-thread'){
    if(p.confirm!=='DELETE #'+p.id)throw err(400,'削除対象IDの再確認が必要です');
    const t=one('SELECT id,previous_thread_id,permanent_deleted FROM board_threads WHERE id=?',p.id);if(!t||t.permanent_deleted)throw err(404,'対象がありません');
    hardDelete(t);
    return {state:'ok'};
   }
   if(['remove-thread','restore-thread'].includes(p.action)){
    const t=one('SELECT state,removed,created,scheduled_delete_at FROM board_threads WHERE id=?',p.id);if(!t)throw err(404,'対象がありません');
    if(p.action==='remove-thread'){
     if(t.state!=='public'||t.removed)throw err(409,'公開済みスレッドのみ対象です');
     const schedule=p.confirm==='SCHEDULE DELETE #'+p.id;
     if(p.confirm!=null&&!schedule)throw err(400,'削除予定対象IDの確認が必要です');
     if(schedule&&!scheduledReady())throw err(503,'24時間削除は準備中です');
     if(schedule&&t.created+RETENTION<now+DAY)throw err(409,'既存の90日保存期限が先に到来するため、24時間の復元期間を保証できません');
     run("UPDATE board_threads SET removed=1,state='hidden',scheduled_delete_at=NULL WHERE id=?",p.id);
     if(schedule){if(!Number.isSafeInteger(now)||now<DAY||!Number.isSafeInteger(now+DAY))throw err(503,'サーバー時刻を確認できません');run('UPDATE board_threads SET scheduled_delete_at=? WHERE id=?',now+DAY,p.id);return {state:'ok',scheduledDeletionAt:now+DAY};}
    }else{
     if(t.scheduled_delete_at!=null&&t.scheduled_delete_at<=now&&scheduledReady())throw err(409,'24時間の復元期限を過ぎています');
     if(t.state!=='hidden'||!t.removed||!one("SELECT id FROM board_posts WHERE thread_id=? AND num=1 AND state IN ('public','deleted')",p.id))throw err(409,'復元できるスレッドではありません');
     run("UPDATE board_threads SET removed=0,state='public',scheduled_delete_at=NULL WHERE id=?",p.id);
    }return {state:'ok'};
   }
   if(['lock','unlock'].includes(p.action)){const t=one('SELECT last_num,category,category_write_v1 FROM board_threads WHERE id=?',p.id);if(!t)throw err(404,'対象がありません');if(p.action==='unlock'&&(t.last_num>=LIMITS.perThread||!categoryWritable(t)))throw err(423,'終了・旧保存スレは再開できません');run('UPDATE board_threads SET locked=? WHERE id=?',p.action==='lock'?1:0,p.id);return {state:'ok'};}
   if(p.action==='dismiss-report'){run('DELETE FROM board_reports WHERE id=?',p.id);return {state:'ok'};}
   const r=one('SELECT * FROM board_posts WHERE id=?',p.id);if(!r)throw err(404,'対象がありません');
   if(p.action==='approve'){
    if(r.state!=='pending')throw err(409,'未承認の投稿だけ承認できます');
    if(!one('SELECT id FROM board_threads WHERE id=? AND removed=0',r.thread_id))throw err(409,'スレッドは非公開です');
    if(r.num>1&&!one("SELECT id FROM board_threads WHERE id=? AND state='public' AND removed=0",r.thread_id))throw err(409,'スレッドは非公開です');
    run("UPDATE board_posts SET state='public' WHERE id=?",p.id);
    if(r.num===1)run("UPDATE board_threads SET state='public',updated=? WHERE id=?",now,r.thread_id);
    else run('UPDATE board_threads SET updated=? WHERE id=?',now,r.thread_id);
   }else if(p.action==='hide'||p.action==='delete'){
    const deleted=p.action==='delete',state=deleted?'deleted':'hidden';
    if(deleted)run("UPDATE board_posts SET state=?,body='',name='',poster_id=NULL,author_role=NULL,trip_token=NULL WHERE id=?",state,p.id);
    else run("UPDATE board_posts SET state=? WHERE id=?",state,p.id);
    if(r.num===1){run("UPDATE board_threads SET state=?,removed=0,locked=1,title=CASE WHEN ? THEN '' ELSE title END WHERE id=?",state,deleted?1:0,r.thread_id);if(deleted){run("UPDATE board_posts SET state='deleted',body='',name='',poster_id=NULL,author_role=NULL,trip_token=NULL WHERE thread_id=?",r.thread_id);}}
    if(r.num===1&&deleted)run('DELETE FROM board_reports WHERE post_id IN (SELECT id FROM board_posts WHERE thread_id=?)',r.thread_id);
    else run('DELETE FROM board_reports WHERE post_id=?',p.id);
   }else throw err(400,'管理操作が不正です');
   return {state:'ok'};
  });
 }
 function handle(action,p={}){
  const now=clock();purge(now);
  if(action==='list'||action==='thread'){readBudget(action,p,now);return action==='list'?list(p):thread(p);}
  if(action==='new')return submit(p,now,true);if(action==='reply')return submit(p,now,false);
  if(action==='report')return report(p,now);
  if(action==='admin')return admin(p,now);
  if(action==='health')return {state:'ready',schema:1,perThread:LIMITS.perThread,nextThreads:true,persistentPosterId:true,reversibleThreadRemoval:true,verifiedAdminPosting:true,hardThreadDeletion:true,adminPostModeration:true,tripcode:true,...(scheduledReady()?{scheduledThreadDeletion:true}:{}),...(categoryReady()?{activeCategoryPosting:true}:{})};
  throw err(400,'操作が不正です');
 }
 // Runtime owner must provide a committed writer gate. No automatic destructive
 // work is enabled by old, trial, preflight or unconfigured callers.
 const scheduledTimer=typeof allowScheduledDeletion==='function'?setInterval(()=>{try{scheduledPurge(clock())}catch{/* Retry on next request or timer; transaction rolled back. */}},60000):null;
 scheduledTimer?.unref();
 return {handle,purgeExpired:()=>purge(clock()),consumeNonce:(nonce,now)=>tx(()=>{purge(now);if(count('board_nonces')>=5000)return false;return !!run('INSERT OR IGNORE INTO board_nonces(nonce,expires) VALUES(?,?)',nonce,now+121000).changes}),close:()=>{if(scheduledTimer)clearInterval(scheduledTimer);db.close()}};
}
const DOMAIN='kanachin:board-relay:v1:';
function createBoardRelay600({store,secret,clock=Date.now}){
 if(typeof secret!=='string'||secret.length<32)throw Error('dedicated board link key required');
 return function accept(headers,body){
  if(typeof body!=='string'||Buffer.byteLength(body)>8192)throw err(413,'request too large');
  const time=headers['x-board-time'],nonce=headers['x-board-nonce'],sig=headers['x-board-signature'],now=clock();
  if(typeof time!=='string'||!/^\d{13}$/.test(time)||Math.abs(now-Number(time))>60000||typeof nonce!=='string'||!/^[a-f0-9-]{36}$/.test(nonce)||typeof sig!=='string'||!ID.test(sig))throw err(401,'invalid signature');
  const expected=crypto.createHmac('sha256',DOMAIN+secret).update(time+'\n'+nonce+'\n'+body).digest();
  if(!crypto.timingSafeEqual(expected,Buffer.from(sig,'hex')))throw err(401,'invalid signature');
  if(!store.consumeNonce(nonce,now))throw err(429,'replay or busy');
  let v;try{v=JSON.parse(body)}catch{throw err(400,'invalid JSON')}
  if(!v||typeof v!=='object'||typeof v.action!=='string'||!v.payload||typeof v.payload!=='object'||Array.isArray(v.payload))throw err(400,'invalid request');
  return store.handle(v.action,v.payload);
 };
}
async function boardHttp600(req,res,accept){
 const url=new URL(req.url,'http://localhost');
 if(url.pathname!=='/api/internal/board-v1')return false;
 const send=(status,value)=>{if(res.headersSent||res.destroyed)return;res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','connection':'close','x-content-type-options':'nosniff'});res.end(JSON.stringify(value));};
 if(req.method!=='POST'||url.search||!accept||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){send(405,{error:'method not allowed'});return true}
 if(!/^\d{13}$/.test(req.headers['x-board-time']||'')||!/^[a-f0-9-]{36}$/.test(req.headers['x-board-nonce']||'')||!ID.test(req.headers['x-board-signature']||'')){send(401,{error:'invalid signature'});req.resume();return true}
 if(Number(req.headers['content-length']||0)>8192){send(413,{error:'request too large'});req.resume();return true}
 const timer=setTimeout(()=>req.destroy(),8000);timer.unref();req.setTimeout(5000,()=>req.destroy());
 try{const chunks=[];let total=0;for await(const chunk of req){total+=chunk.length;if(total>8192){send(413,{error:'request too large'});req.destroy();return true}chunks.push(chunk)}
 const body=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));send(200,accept(req.headers,body));}
 catch(e){send([400,401,403,404,409,413,423,429,503].includes(e.status)?e.status:503,{error:e.status?e.message:'storage unavailable'});}
 finally{clearTimeout(timer)}
 return true;
}
module.exports={createBoard600,createBoardRelay600,boardHttp600,CATEGORIES,LIMITS};