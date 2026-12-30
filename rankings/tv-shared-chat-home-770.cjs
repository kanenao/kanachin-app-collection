'use strict';
// Dedicated TV chat bridge/store. This file is embedded into the existing
// live-stats bundle, not an additional updater file. No ranking/board DB use.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const DAY=86400000,NONCE_TTL=120000,MAX=8192,EVENT_ROOM='event:kick-walking-2026',EVENT_START=Date.parse('2026-12-31T00:00:00+09:00'),EVENT_END=Date.parse('2027-01-02T00:00:00+09:00');
const SCHEMA=[
 'CREATE TABLE IF NOT EXISTS tv_chat_messages770(id TEXT PRIMARY KEY,room TEXT NOT NULL,at INTEGER NOT NULL,actor TEXT NOT NULL,net TEXT NOT NULL,alias TEXT NOT NULL,body TEXT NOT NULL,removed INTEGER NOT NULL DEFAULT 0)',
 'CREATE INDEX IF NOT EXISTS tv_chat_messages770_room ON tv_chat_messages770(room,at)',
 'CREATE INDEX IF NOT EXISTS tv_chat_messages770_actor ON tv_chat_messages770(actor,at)',
 'CREATE INDEX IF NOT EXISTS tv_chat_messages770_net ON tv_chat_messages770(net,at)',
 'CREATE INDEX IF NOT EXISTS tv_chat_messages770_at ON tv_chat_messages770(at)',
 'CREATE TABLE IF NOT EXISTS tv_chat_reports770(id TEXT NOT NULL,actor TEXT NOT NULL,net TEXT NOT NULL,at INTEGER NOT NULL,reason TEXT NOT NULL,PRIMARY KEY(id,actor))',
 'CREATE INDEX IF NOT EXISTS tv_chat_reports770_at ON tv_chat_reports770(at)',
 'CREATE INDEX IF NOT EXISTS tv_chat_reports770_actor ON tv_chat_reports770(actor,at)',
 'CREATE INDEX IF NOT EXISTS tv_chat_reports770_net ON tv_chat_reports770(net,at)',
 'CREATE TABLE IF NOT EXISTS tv_chat_blocks770(actor TEXT PRIMARY KEY,until INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS tv_chat_nonces770(nonce TEXT PRIMARY KEY,at INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS tv_chat_schema770(version INTEGER PRIMARY KEY CHECK(version=1))',
 'INSERT OR IGNORE INTO tv_chat_schema770(version) VALUES(1)'
];
const id=v=>typeof v==='string'&&/^[0-9a-f]{32}$/.test(v),tag=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v),room=v=>typeof v==='string'&&(v===EVENT_ROOM||/^(?:nico:[uc][1-9]\d{0,14}|kick:[a-z0-9_-]{1,40}:[1-9]\d{0,14})$/.test(v));
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const clean=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,80):'';
const fail=(status,message)=>Object.assign(Error(message),{status});
function safeFile770(filename){for(const f of [filename,filename+'-wal',filename+'-shm',filename+'-journal'])try{const stat=fs.lstatSync(f);if(!stat.isFile()||stat.isSymbolicLink())throw Error('unsafe dedicated database');}catch(e){if(e.code!=='ENOENT')throw e;}}
function initFile770(dir,create){
 const root=path.resolve(dir);if(create)fs.mkdirSync(root,{recursive:true,mode:0o700});
 const st=fs.lstatSync(root);if(!st.isDirectory()||st.isSymbolicLink())throw Error('unsafe dedicated storage root');
 const filename=path.join(root,'tv-shared-chat-v1.sqlite');safeFile770(filename);
 if(create&&!fs.existsSync(filename)){const fd=fs.openSync(filename,'wx',0o600);fs.closeSync(fd);}
 if(!fs.existsSync(filename))throw fail(503,'unavailable');
 return filename;
}
function createTvChatStore770({directory,initialize=false,clock=Date.now}){
 const file=initFile770(directory,initialize),db=new DatabaseSync(file);let closed=false,readWindow=0,readTotal=0;const readActors=new Map();
 const stmt=(sql,...values)=>db.prepare(sql).run(...values),all=(sql,...values)=>db.prepare(sql).all(...values),one=(sql,...values)=>db.prepare(sql).get(...values),changed=r=>Number(r.changes)===1;
 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const out=fn();db.exec('COMMIT');return out;}catch(e){try{db.exec('ROLLBACK')}catch{}throw e;}};
 try{db.exec('PRAGMA busy_timeout=1500;PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;');
  if(initialize)tx(()=>{for(const sql of SCHEMA)db.exec(sql);});
  if(one('SELECT version FROM tv_chat_schema770').version!==1)throw Error('unknown dedicated schema');
 }catch(e){db.close();throw e;}
 function purge(now=clock()){return tx(()=>{stmt('DELETE FROM tv_chat_reports770 WHERE at<? OR id IN (SELECT id FROM tv_chat_messages770 WHERE at<?)',now-DAY,now-DAY);stmt('DELETE FROM tv_chat_messages770 WHERE at<?',now-DAY);stmt('DELETE FROM tv_chat_blocks770 WHERE until<=?',now);stmt('DELETE FROM tv_chat_nonces770 WHERE at<?',now-NONCE_TTL);});}
 function write(nonce,now,fn){if(!id(nonce))throw fail(401,'denied');return tx(()=>{stmt('DELETE FROM tv_chat_nonces770 WHERE at<?',now-NONCE_TTL);if(one('SELECT COUNT(*) n FROM tv_chat_nonces770').n>=512)throw fail(429,'busy');if(!changed(stmt('INSERT OR IGNORE INTO tv_chat_nonces770(nonce,at) VALUES(?,?)',nonce,now)))throw fail(409,'replay');return fn();});}
 function read(p,now){if(!exact(p,['room'])||!room(p.room))throw fail(400,'invalid');return {status:'ok',rows:all('SELECT id,at,alias,body FROM tv_chat_messages770 WHERE room=? AND at>? AND at<=? AND removed=0 ORDER BY at DESC,id DESC LIMIT 60',p.room,now-DAY,now).reverse()};}
 function post(p,now,nonce){if(!exact(p,['room','actor','net','alias','body'])||!room(p.room)||!tag(p.actor)||!tag(p.net)||!/^視聴者 [0-9a-f]{8}$/.test(p.alias||'')||!clean(p.body)||clean(p.body)!==p.body)throw fail(400,'invalid');
  const q='INSERT INTO tv_chat_messages770(id,room,at,actor,net,alias,body) SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM tv_chat_blocks770 WHERE actor=? AND until>?) AND (SELECT COUNT(*) FROM tv_chat_messages770)<2500 AND (SELECT COUNT(*) FROM tv_chat_messages770 WHERE at>?)<2000 AND (SELECT COUNT(*) FROM tv_chat_messages770 WHERE room=? AND at>?)<200 AND (SELECT COUNT(*) FROM tv_chat_messages770 WHERE at>?)<120 AND (SELECT COUNT(*) FROM tv_chat_messages770 WHERE room=? AND at>?)<45 AND (SELECT COUNT(*) FROM tv_chat_messages770 WHERE actor=? AND at>?)<1 AND (SELECT COUNT(*) FROM tv_chat_messages770 WHERE actor=? AND at>?)<30 AND (SELECT COUNT(*) FROM tv_chat_messages770 WHERE net=? AND at>?)<20';
  const ok=write(nonce,now,()=>changed(stmt(q,crypto.randomBytes(16).toString('hex'),p.room,now,p.actor,p.net,p.alias,p.body,p.actor,now,now-DAY,p.room,now-DAY,now-60000,p.room,now-60000,p.actor,now-5000,p.actor,now-3600000,p.net,now-60000)));return ok?read({room:p.room},now):{status:'rate-limited'};
 }
 function report(p,now,nonce){if(!exact(p,['room','actor','net','id','reason'])||!room(p.room)||!tag(p.actor)||!tag(p.net)||!id(p.id)||!['spam','abuse','privacy','other'].includes(p.reason))throw fail(400,'invalid');
  const q='INSERT OR IGNORE INTO tv_chat_reports770(id,actor,net,at,reason) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM tv_chat_messages770 WHERE id=? AND room=? AND at>? AND removed=0) AND (SELECT COUNT(*) FROM tv_chat_reports770)<600 AND (SELECT COUNT(*) FROM tv_chat_reports770 WHERE at>?)<500 AND (SELECT COUNT(*) FROM tv_chat_reports770 WHERE actor=? AND at>?)<10 AND (SELECT COUNT(*) FROM tv_chat_reports770 WHERE net=? AND at>?)<20 AND (SELECT COUNT(*) FROM tv_chat_reports770 WHERE at>?)<60';
  return {status:write(nonce,now,()=>changed(stmt(q,p.id,p.actor,p.net,now,p.reason,p.id,p.room,now-DAY,now-DAY,p.actor,now-3600000,p.net,now-3600000,now-60000)))?'ok':'not-accepted'};
 }
 function admin(p,now,nonce){if(!p||typeof p.action!=='string')throw fail(400,'invalid');
  if(exact(p,['action'])&&p.action==='list')return {status:'ok',rows:all('SELECT m.id,m.room,m.at,m.alias,m.body,m.removed,EXISTS(SELECT 1 FROM tv_chat_blocks770 b WHERE b.actor=m.actor AND b.until>?) AS blocked,(SELECT COUNT(*) FROM tv_chat_reports770 r WHERE r.id=m.id AND r.at>?) AS reports FROM tv_chat_messages770 m WHERE m.at>? ORDER BY reports DESC,m.at DESC LIMIT 100',now,now-DAY,now-DAY)};
  if(!exact(p,['action','id','confirm'])||!['remove','block'].includes(p.action)||!id(p.id)||p.confirm!==(p.action==='block'?'BLOCK ':'REMOVE ')+p.id)throw fail(400,'invalid');
  if(p.action==='block')return {status:write(nonce,now,()=>changed(stmt('INSERT INTO tv_chat_blocks770(actor,until) SELECT actor,? FROM tv_chat_messages770 WHERE id=? AND at>? AND (SELECT COUNT(*) FROM tv_chat_blocks770)<2500 ON CONFLICT(actor) DO UPDATE SET until=excluded.until',now+DAY,p.id,now-DAY)))?'ok':'not-found'};
  return write(nonce,now,()=>{const prior=one('SELECT room FROM tv_chat_messages770 WHERE id=?',p.id),ok=changed(stmt("UPDATE tv_chat_messages770 SET removed=1,body='',alias='' WHERE id=? AND removed=0",p.id));return ok?{status:'ok',room:prior.room}:{status:'not-found'};});
 }
 function allowRead(p,now){if(!exact(p,['room','actor'])||!room(p.room)||!tag(p.actor))throw fail(400,'invalid');const window=Math.floor(now/10000);if(window!==readWindow){readWindow=window;readTotal=0;readActors.clear();}if(readTotal>=150)return false;const n=readActors.get(p.actor)||0;if(n>=3)return false;readActors.set(p.actor,n+1);readTotal++;return true;}
 function handle(action,p,nonce){const now=clock();if(['read','post','report'].includes(action)&&p?.room===EVENT_ROOM&&(now<EVENT_START||now>=EVENT_END))throw fail(403,'event closed');if(action==='health'&&exact(p,[]))return {status:'ok',schema:1,storage:'dedicated-home-sqlite',moderation:true};if(action==='read')return allowRead(p,now)?read({room:p.room},now):{status:'rate-limited'};if(action==='post')return post(p,now,nonce);if(action==='report')return report(p,now,nonce);if(action==='admin')return admin(p,now,nonce);throw fail(400,'invalid');}
 return {handle,purge,close(){if(!closed){closed=true;db.close();}}};
}
function relaySignature770(secret,time,nonce,body){return crypto.createHmac('sha256',secret).update('kanachin-tv-home-chat-v1\n'+time+'\n'+nonce+'\n'+body,'utf8').digest('hex');}
function verifyRelay770(headers,raw,secret,now){const at=headers['x-tv-home-time'],nonce=headers['x-tv-home-nonce'],sig=headers['x-tv-home-signature'];if(typeof at!=='string'||!/^\d{13}$/.test(at)||Math.abs(Number(at)-now)>60000||!id(nonce)||!tag(sig)||!tag(secret))throw fail(401,'denied');
 const want=Buffer.from(relaySignature770(secret,at,nonce,raw),'hex'),got=Buffer.from(sig,'hex');if(!crypto.timingSafeEqual(want,got))throw fail(401,'denied');
 let d;try{d=JSON.parse(raw)}catch{throw fail(400,'invalid')}if(!exact(d,['action','payload'])||!['health','init','read','post','report','admin'].includes(d.action)||!d.payload||typeof d.payload!=='object'||Array.isArray(d.payload))throw fail(400,'invalid');return {d,nonce};
}
function makeTvChatHttp770({directory,secret,enabled,clock=Date.now}){
 let store=null,busy=0,timer=null;
 const getStore=initialize=>{if(!store){store=createTvChatStore770({directory,initialize,clock});timer=setInterval(()=>{try{store?.purge()}catch{}},900000);timer.unref?.();}return store;};
 async function http(req,res){
  if(new URL(req.url,'http://localhost').pathname!=='/api/internal/tv-shared-chat-v1')return false;
  const send=(status,d)=>{if(!res.headersSent&&!res.destroyed){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','connection':'close','x-content-type-options':'nosniff'});res.end(JSON.stringify(d));}};
  if(!enabled||!tag(secret)){send(503,{status:'unavailable'});return true;}
  if(req.method!=='POST'||new URL(req.url,'http://localhost').search||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){send(405,{status:'denied'});return true;}
  if(busy>=8||Number(req.headers['content-length']||0)>MAX){send(busy>=8?429:413,{status:'unavailable'});req.resume();return true;}
  if(!/^\d{13}$/.test(req.headers['x-tv-home-time']||'')||!id(req.headers['x-tv-home-nonce'])||!tag(req.headers['x-tv-home-signature'])){send(401,{status:'denied'});req.resume();return true;}
  busy++;const timer0=setTimeout(()=>req.destroy(),8000);timer0.unref?.();req.setTimeout(5000,()=>req.destroy());
  try{const chunks=[];let n=0;for await(const chunk of req){n+=chunk.length;if(n>MAX){send(413,{status:'invalid'});req.destroy();return true;}chunks.push(chunk);}const raw=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)),{d,nonce}=verifyRelay770(req.headers,raw,secret,clock());
   if(d.action==='init'){if(!exact(d.payload,['confirm'])||d.payload.confirm!=='TV_CHAT_HOME')throw fail(400,'invalid');getStore(true);send(200,{status:'ok',schema:1});}
   else send(200,getStore(false).handle(d.action,d.payload,nonce));
  }catch(e){const n=[400,401,403,409,429,503].includes(e.status)?e.status:503;send(n,{status:n===401?'denied':n===409?'replay':n===400?'invalid':'unavailable'});}
  finally{busy--;clearTimeout(timer0);}return true;
 }
 return {http,startExisting(){try{getStore(false).purge();return true;}catch{return false;}},close(){clearInterval(timer);store?.close();store=null;}};
}
let defaultHttp770=null;
async function homeTvChatHttp770(req,res){
 const enabled=process.env.RANKING_TV_CHAT_ENABLED==='1',secret=process.env.TV_CHAT_HOME_LINK_SECRET;
 if(!enabled||!tag(secret)||secret===process.env.BOARD_HOME_LINK_SECRET||secret===process.env.REPORTER_HOME_LINK_SECRET){if(!res.headersSent){res.writeHead(503,{'content-type':'application/json','cache-control':'no-store','connection':'close'});res.end('{"status":"unavailable"}');}return;}
 if(!defaultHttp770)defaultHttp770=makeTvChatHttp770({directory:process.env.RANKING_DATA_DIR||path.resolve(__dirname,'../..','data'),secret,enabled});
 await defaultHttp770.http(req,res);
}
function startTvChatCleanup770(){const secret=process.env.TV_CHAT_HOME_LINK_SECRET;if(!tag(secret)||secret===process.env.BOARD_HOME_LINK_SECRET||secret===process.env.REPORTER_HOME_LINK_SECRET)return;const enabled=process.env.RANKING_TV_CHAT_ENABLED==='1',directory=process.env.RANKING_DATA_DIR||path.resolve(__dirname,'../..','data');try{if(!fs.existsSync(path.join(directory,'tv-shared-chat-v1.sqlite')))return;const service=makeTvChatHttp770({directory,secret,enabled});if(service.startExisting())defaultHttp770=service;else service.close();}catch{}}
module.exports={createTvChatStore770,makeTvChatHttp770,relaySignature770,homeTvChatHttp770,startTvChatCleanup770};
