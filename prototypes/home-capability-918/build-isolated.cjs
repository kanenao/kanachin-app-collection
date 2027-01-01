'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const [bundleFile,chatFile,outDir]=process.argv.slice(2);
const raw=fs.readFileSync(bundleFile);
assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),'e292f47bfe812993194908fa1e182345cc6f50d325c874c4219659410360dd06','exact current stable 1.4.6');
const bundle=JSON.parse(raw);assert.equal(bundle.version,'1.4.6');
const live=bundle.files['live-stats.cjs'],start=live.indexOf("const moduleBoard600=(()=>{const module={exports:{}};"),end=live.indexOf('return module.exports})();',start);
assert.ok(start>=0&&end>start);
let board=live.slice(start+"const moduleBoard600=(()=>{const module={exports:{}};".length,end);
const chatRaw=fs.readFileSync(chatFile,'utf8');
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(chatRaw)+'\0').update(chatRaw).digest('hex'),'fcfccc7f961ebeec28bd216aebb5412b23bc9ecc');
function rep(s,a,b){assert.equal(s.split(a).length,2,'anchor '+a.slice(0,100));return s.replace(a,()=>b)}
board=rep(board,'function createBoard600({filename,clock=Date.now}){','function createBoard600({filename,clock=Date.now,committedWriter=()=>false,allowCategoryPosting=()=>false,allowNewThreadAutoPublish=()=>false}){\n const proven=fn=>{try{return committedWriter()===true&&fn()===true}catch{return false}};const categoryReady=()=>proven(allowCategoryPosting),autoReady=()=>proven(allowNewThreadAutoPublish);');
board=rep(board,"  if(!cols.has('removed'))db.exec('ALTER TABLE board_threads ADD COLUMN removed INTEGER NOT NULL DEFAULT 0');","  if(!cols.has('removed'))db.exec('ALTER TABLE board_threads ADD COLUMN removed INTEGER NOT NULL DEFAULT 0');\n  if(!cols.has('active_category'))db.exec('ALTER TABLE board_threads ADD COLUMN active_category INTEGER NOT NULL DEFAULT 0');");
board=rep(board," const threadPublic=r=>"," const categoryWritable=r=>r.category==='talk'||categoryReady()&&CATEGORIES.includes(r.category)&&r.active_category===1;\n const threadPublic=r=>");
board=rep(board,"locked:!!r.locked||r.category!=='talk'","locked:!!r.locked||!categoryWritable(r)");
board=rep(board,"if(create&&p.category!=='talk')","if(create&&(!CATEGORIES.includes(p.category)||p.category!=='talk'&&!categoryReady()))");
board=rep(board,"   let id,num;","   const autoPublic=create&&autoReady(),submissionState=autoPublic?'public':'pending';let id,num;");
board=rep(board,"SELECT id,category,last_num FROM board_threads WHERE id=? AND state='public' AND removed=0","SELECT id,category,last_num,active_category FROM board_threads WHERE id=? AND state='public' AND removed=0");
board=rep(board,"parent.category!=='talk'||parent.last_num<LIMITS.perThread","parent.category!==p.category||!categoryWritable(parent)||parent.last_num<LIMITS.perThread");
board=rep(board,"INSERT INTO board_threads(category,title,created,updated,state,last_num,previous_thread_id) VALUES(?,?,?,?,'pending',1,?)\",p.category,title,now,now,previous","INSERT INTO board_threads(category,title,created,updated,state,last_num,previous_thread_id,active_category) VALUES(?,?,?,?,?,1,?,?)\",p.category,title,now,now,submissionState,previous,p.category==='talk'?0:1");
board=rep(board,"if(t.category!=='talk'||t.locked)","if(!categoryWritable(t)||t.locked)");
board=rep(board,"INSERT INTO board_posts(thread_id,num,name,body,created,state,poster_id,author_role) VALUES(?,?,?,?,?,'pending',?,?)\",id,num,name,body,now,posterId,adminPost?'admin':null","INSERT INTO board_posts(thread_id,num,name,body,created,state,poster_id,author_role) VALUES(?,?,?,?,?,?,?,?)\",id,num,name,body,now,submissionState,posterId,adminPost?'admin':null");
board=rep(board,"return {state:'pending',message:'管理者確認後に公開されます'};","return autoPublic?{state:'public',threadId:id,message:'新しいスレッドを公開しました'}:{state:'pending',message:'管理者確認後に公開されます'};");
board=rep(board,"SELECT last_num,category FROM board_threads WHERE id=?","SELECT last_num,category,active_category FROM board_threads WHERE id=?");
board=rep(board,"t.last_num>=LIMITS.perThread||t.category!=='talk'","t.last_num>=LIMITS.perThread||!categoryWritable(t)");
board=rep(board,"reversibleThreadRemoval:true,verifiedAdminPosting:true};","reversibleThreadRemoval:true,verifiedAdminPosting:true,...(categoryReady()?{activeCategoryPosting:true}:{}),...(autoReady()?{autoPublishNewThreads:true}:{})};");
let chat=chatRaw;
chat=rep(chat,'function makeTvChatHttp770({directory,secret,enabled,clock=Date.now}){','function makeTvChatHttp770({directory,secret,enabled,clock=Date.now,committedWriter=()=>false}){');
chat=rep(chat,'let store=null,busy=0,timer=null;','let store=null,busy=0,timer=null,closed=false;const open=()=>{try{return !closed&&enabled&&committedWriter()===true}catch{return false}};');
chat=rep(chat,'const getStore=initialize=>{if(!store){','const getStore=initialize=>{if(!open())throw fail(503,\'unavailable\');if(!store){');
chat=rep(chat,'try{store?.purge()}catch{}','try{if(open())store?.purge()}catch{}');
chat=rep(chat,'if(!enabled||!tag(secret)){','if(!open()||!tag(secret)){');
chat=rep(chat,"if(d.action==='init'){","if(!open())throw fail(503,'unavailable');\n   if(d.action==='init'){");
chat=rep(chat,'close(){clearInterval(timer);store?.close();store=null;}','close(){closed=true;clearInterval(timer);store?.close();store=null;}');
// Only return the two isolated modules. Deliberately do not produce a runnable
// production package: no installed supervisor's committed-writer callback has
// been validated. The default callback fails closed.
fs.mkdirSync(outDir,{recursive:true});
fs.writeFileSync(path.join(outDir,'board-original.cjs'),live.slice(start+"const moduleBoard600=(()=>{const module={exports:{}};".length,end));
fs.writeFileSync(path.join(outDir,'board-candidate.cjs'),board);
fs.writeFileSync(path.join(outDir,'chat-candidate.cjs'),chat);
console.log('Exact 1.4.6 isolated source generation PASS',Buffer.byteLength(board),Buffer.byteLength(chat));
