'use strict';
const {DatabaseSync}=require('node:sqlite');
const crypto=require('node:crypto');
const DAY=86400000, RETENTION=90*DAY, LIMITS={threads:1000,posts:20000,pending:300,perThread:500,reports:1000};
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
function createBoard600({filename,clock=Date.now}){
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
 let lastPurge=0,readMinute=-1,reads=0,searches=0;
 function readBudget(action,p,now){const minute=Math.floor(now/60000);if(readMinute!==minute){readMinute=minute;reads=searches=0;}if(++reads>240)throw err(429,'掲示板の閲覧が混雑しています');if(action==='list'&&typeof p.search==='string'&&p.search.trim()&&++searches>30)throw err(429,'検索回数の上限です。時間をおいてください');}
 function purge(now){
  if(lastPurge&&now-lastPurge<60000)return;
  run('DELETE FROM board_limits WHERE expires<=?',now);
  run('DELETE FROM board_nonces WHERE expires<=?',now);
  run('DELETE FROM board_reports WHERE created<=?',now-7*DAY);
  // Expiry is from creation, not activity: no unlimited retention through bumps.
  run('DELETE FROM board_threads WHERE created<=?',now-RETENTION);
  run("DELETE FROM board_posts WHERE state='pending' AND created<=? AND num>1",now-7*DAY);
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
 const threadPublic=r=>({id:r.id,category:r.category,title:r.title,createdAt:r.created,updatedAt:r.updated,locked:!!r.locked,posts:r.posts??0});
 function list(p){
  const category=CATEGORIES.includes(p.category)?p.category:null,search=typeof p.search==='string'?p.search.normalize('NFKC').trim().slice(0,80):'',offset=n(p.offset,0,1000)||0;
  const term='%'+search.replace(/[\\%_]/g,'\\$&')+'%';
  const rows=all(`SELECT t.*, (SELECT COUNT(*) FROM board_posts p WHERE p.thread_id=t.id AND p.state='public') posts FROM board_threads t WHERE t.state='public' AND (? IS NULL OR t.category=?) AND (?='' OR t.title LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM board_posts p WHERE p.thread_id=t.id AND p.state='public' AND p.body LIKE ? ESCAPE '\\')) ORDER BY t.updated DESC,t.id DESC LIMIT 51 OFFSET ?`,category,category,search,term,term,offset);
  return {threads:rows.slice(0,50).map(threadPublic),next:rows.length>50?offset+50:null,retentionDays:90};
 }
 function thread(p){
  const id=n(p.id),offset=n(p.offset,0,500)||0;
  const t=id&&one("SELECT * FROM board_threads WHERE id=? AND state='public'",id);
  if(!t)throw err(404,'スレッドが見つかりません');
  const rows=all("SELECT id,num,name,body,created,state FROM board_posts WHERE thread_id=? AND state IN ('public','hidden','deleted') ORDER BY num LIMIT 101 OFFSET ?",id,offset);
  return{thread:threadPublic({...t,posts:one("SELECT count(*) AS n FROM board_posts WHERE thread_id=? AND state='public'",id).n}),posts:rows.slice(0,100).map(r=>r.state==='public'?{id:r.id,number:r.num,name:r.name,body:r.body,createdAt:r.created}:{number:r.num,state:r.state}),next:rows.length>100?offset+100:null};
 }
 function submit(p,now,create){
  const name=clean(p.name??'',40,{optional:true})||'名無しさん',body=clean(p.body,1000,{lines:true}),title=create?clean(p.title,80):null;
  if(create&&!CATEGORIES.includes(p.category))throw err(400,'板を選択してください');
  return tx(()=>{
   rate(p.actor,p.bucket,create?'thread':'reply',create?3:6,create?DAY:300000,now);
   if(count('board_posts')>=LIMITS.posts||count('board_posts',"state='pending'")>=LIMITS.pending)throw err(503,'投稿受付上限です。管理者確認をお待ちください');
   let id,num;
   if(create){
    if(count('board_threads')>=LIMITS.threads)throw err(503,'スレッド数上限に達しました');
    id=Number(run("INSERT INTO board_threads(category,title,created,updated,state) VALUES(?,?,?,?,'pending')",p.category,title,now,now).lastInsertRowid);num=1;
   }else{
    id=n(p.id);const t=id&&one("SELECT * FROM board_threads WHERE id=? AND state='public'",id);
    if(!t)throw err(404,'スレッドが見つかりません');if(t.locked)throw err(423,'スレッドは書き込み停止中です');
    const last=one('SELECT max(num) AS n FROM board_posts WHERE thread_id=?',id).n||0;if(last>=LIMITS.perThread)throw err(423,'レス数上限です');num=last+1;
   }
   run("INSERT INTO board_posts(thread_id,num,name,body,created,state) VALUES(?,?,?,?,?,'pending')",id,num,name,body,now);
   return {state:'pending',message:'管理者確認後に公開されます'};
  });
 }
 function report(p,now){
  if(!n(p.id)||!reasons.includes(p.reason))throw err(400,'通報形式が不正です');
  return tx(()=>{rate(p.actor,p.bucket,'report',5,3600000,now);
   if(count('board_reports')>=LIMITS.reports)throw err(503,'通報受付上限です');
   if(!one("SELECT p.id FROM board_posts p JOIN board_threads t ON t.id=p.thread_id WHERE p.id=? AND p.state='public' AND t.state='public'",p.id))throw err(404,'対象がありません');
   run('INSERT OR IGNORE INTO board_reports(post_id,reason,created,bucket) VALUES(?,?,?,?)',p.id,p.reason,now,p.bucket);
   return {state:'accepted'};
  });
 }
 function admin(p,now){
  if(p.admin!==true)throw err(403,'管理者専用です');
  if(p.action==='queue')return{
   pending:all("SELECT p.id,p.thread_id,p.num,p.name,p.body,p.created,t.title,t.category FROM board_posts p JOIN board_threads t ON t.id=p.thread_id WHERE p.state='pending' ORDER BY p.created,p.id LIMIT 30"),
   reports:all("SELECT r.id,r.post_id,r.reason,r.created,p.thread_id,p.num,p.body FROM board_reports r JOIN board_posts p ON p.id=r.post_id ORDER BY r.created LIMIT 30"),
   threads:all("SELECT id,category,title,state,locked,updated FROM board_threads ORDER BY updated DESC LIMIT 50")
  };
  if(!n(p.id))throw err(400,'対象IDが不正です');
  return tx(()=>{
   if(['lock','unlock'].includes(p.action)){if(!run('UPDATE board_threads SET locked=? WHERE id=?',p.action==='lock'?1:0,p.id).changes)throw err(404,'対象がありません');return {state:'ok'};}
   if(p.action==='dismiss-report'){run('DELETE FROM board_reports WHERE id=?',p.id);return {state:'ok'};}
   const r=one('SELECT * FROM board_posts WHERE id=?',p.id);if(!r)throw err(404,'対象がありません');
   if(p.action==='approve'){
    if(r.state!=='pending')throw err(409,'未承認の投稿だけ承認できます');
    if(r.num>1&&!one("SELECT id FROM board_threads WHERE id=? AND state='public'",r.thread_id))throw err(409,'スレッドは非公開です');
    run("UPDATE board_posts SET state='public' WHERE id=?",p.id);
    if(r.num===1)run("UPDATE board_threads SET state='public',updated=? WHERE id=?",now,r.thread_id);
    else run('UPDATE board_threads SET updated=? WHERE id=?',now,r.thread_id);
   }else if(p.action==='hide'||p.action==='delete'){
    const deleted=p.action==='delete',state=deleted?'deleted':'hidden';
    if(deleted)run("UPDATE board_posts SET state=?,body='',name='' WHERE id=?",state,p.id);
    else run("UPDATE board_posts SET state=? WHERE id=?",state,p.id);
    if(r.num===1){run("UPDATE board_threads SET state=?,locked=1,title=CASE WHEN ? THEN '' ELSE title END WHERE id=?",state,deleted?1:0,r.thread_id);if(deleted){run("UPDATE board_posts SET state='deleted',body='',name='' WHERE thread_id=?",r.thread_id);}}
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
  if(action==='health')return {state:'ready',schema:1};
  throw err(400,'操作が不正です');
 }
 return {handle,purgeExpired:()=>purge(clock()),consumeNonce:(nonce,now)=>tx(()=>{purge(now);if(count('board_nonces')>=5000)return false;return !!run('INSERT OR IGNORE INTO board_nonces(nonce,expires) VALUES(?,?)',nonce,now+121000).changes}),close:()=>db.close()};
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