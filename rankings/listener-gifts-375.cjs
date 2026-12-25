'use strict';
// Only publicly named official gift receipts. Do not store channel IDs,
// raw gift IDs, account IDs, avatars, chat text, payment data or anonymous senders.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const DAY=86400000,JST=9*3600000;
const positive=x=>Number.isSafeInteger(x)&&x>0;
const amount=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000;
const publicName=x=>typeof x==='string'&&x.trim()&&x.trim().length<=100&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(x)&&!/^\s*(?:匿名(?:ユーザー)?|名無し(?:さん)?|anonymous|unknown|非公開|未取得)\s*$/i.test(x)?x.trim():null;
const explicitlyAnonymous=x=>x?.is_anonymous===true||x?.isAnonymous===true||x?.anonymous===true;
function nicoNamed375(program,h,now){
 const name=publicName(h?.advertiserName),id=h?.userId,receipt=String(h?.nicoadId??''),at=h?.startedAt*1000;
 // User ID is absent for anonymous receipts in the public, unauthenticated history.
 if(!/^lv[0-9]{5,15}$/.test(program)||!name||!positive(id)||explicitlyAnonymous(h)||!/^\d{1,20}$/.test(receipt)||!positive(h?.startedAt)||!positive(at)||at>now||!amount(h?.adPoint))return null;
 return {platform:'nico',kind:'points',id,name,receipt:program+':'+receipt,at,amount:h.adPoint};
}
function kickNamed375(type,p,message,at,receivedAmount,now){
 if(!['kicks.gifted','channel.subscription.gifts'].includes(type)||!positive(at)||at>now||!positive(receivedAmount)||receivedAmount>1000000000||! /^[0-9A-Z]{26}$/.test(message||'')||explicitlyAnonymous(p)||explicitlyAnonymous(p?.gift))return null;
 const actor=type==='kicks.gifted'?p?.sender:p?.gifter;
 // Subscription gift documents explicitly distinguish public and anonymous.
 // KICKs official named sender object omits the optional anonymity flag.
 if(!actor||explicitlyAnonymous(actor)||type==='channel.subscription.gifts'&&actor.is_anonymous!==false||!positive(actor.user_id)||!publicName(actor.username))return null;
 if(type==='kicks.gifted'&&p?.gift?.amount!==receivedAmount||type==='channel.subscription.gifts'&&(!Array.isArray(p.giftees)||p.giftees.length!==receivedAmount))return null;
 return {platform:'kick',kind:type==='kicks.gifted'?'kicks':'subs',id:actor.user_id,name:publicName(actor.username),receipt:message,at,amount:receivedAmount};
}
function createListenerGiftStore375(dir,clock=Date.now){
 fs.mkdirSync(dir,{recursive:true});const keypath=path.join(dir,'listener-gifts-375.key'),dbpath=path.join(dir,'listener-gifts-375.sqlite');
 try{fs.writeFileSync(keypath,crypto.randomBytes(32),{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}
 const key=fs.readFileSync(keypath);if(key.length!==32)throw Error('listener key');
 const hash=v=>crypto.createHmac('sha256',key).update(v).digest('hex'),db=new DatabaseSync(dbpath);
 db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=1500; CREATE TABLE IF NOT EXISTS listener_meta(k TEXT PRIMARY KEY,v INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS listener_gift(receipt TEXT PRIMARY KEY,platform TEXT NOT NULL,listener TEXT NOT NULL,name TEXT NOT NULL,at INTEGER NOT NULL,kind TEXT NOT NULL,amount INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS listener_gift_at ON listener_gift(platform,at);');
 db.prepare('INSERT OR IGNORE INTO listener_meta VALUES(?,?)').run('started',clock());
 const started=db.prepare("SELECT v FROM listener_meta WHERE k='started'").get().v,ins=db.prepare('INSERT OR IGNORE INTO listener_gift VALUES(?,?,?,?,?,?,?)'),mark=db.prepare('INSERT INTO listener_meta VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=max(v,excluded.v)'),cache=new Map();
 let lastClean=0;
 function prune(now){if(now-lastClean<3600000)return;db.prepare('DELETE FROM listener_gift WHERE at<?').run(Math.floor((now+JST)/DAY)*DAY-JST-29*DAY);lastClean=now;}
 function save(platform,rows,now=clock()){prune(now);db.exec('BEGIN IMMEDIATE');try{for(const e of rows){if(!e||e.platform!==platform||e.at<started||e.at>now)continue;ins.run(hash('receipt:'+platform+':'+e.receipt),platform,hash('listener:'+platform+':'+e.id),e.name,e.at,e.kind,e.amount);}mark.run(platform,now);db.exec('COMMIT');cache.clear();}catch(e){db.exec('ROLLBACK');throw e;}}
 function nico(program,raw,now=clock()){if(raw?.meta?.status!==200||!Array.isArray(raw?.data?.histories)||raw.data.histories.length>100)return;save('nico',raw.data.histories.map(h=>nicoNamed375(program,h,now)),now);}
 function kick(type,p,message,at,n,now=clock()){if(!['kicks.gifted','channel.subscription.gifts'].includes(type))return;save('kick',[kickNamed375(type,p,message,at,n,now)],now);}
 function read(platform,days,sort,now=clock()){
  if(!['nico','kick'].includes(platform)||![1,7,30].includes(days)||!(platform==='nico'?['points','count']:['kicks','subs','count']).includes(sort))return {status:'error',rows:[]};
  const cachekey=platform+'|'+days+'|'+sort,old=cache.get(cachekey);if(old&&now>=old.checkedAt&&now-old.checkedAt<15000)return old;
  prune(now);const from=Math.max(started,Math.floor((now+JST)/DAY)*DAY-JST-(days-1)*DAY),sourceAt=db.prepare('SELECT v FROM listener_meta WHERE k=?').get(platform)?.v??null;
  const rows=db.prepare(`WITH valid AS (SELECT listener,name,at,kind,amount FROM listener_gift WHERE platform=? AND at>=? AND at<=?), latest AS (SELECT listener,name,ROW_NUMBER() OVER (PARTITION BY listener ORDER BY at DESC,name) n FROM valid), totals AS (SELECT listener,COUNT(*) count,SUM(CASE WHEN kind='points' THEN amount ELSE 0 END) points,SUM(CASE WHEN kind='kicks' THEN amount ELSE 0 END) kicks,SUM(CASE WHEN kind='subs' THEN amount ELSE 0 END) subs FROM valid GROUP BY listener), ranked AS (SELECT name,count,points,kicks,subs,RANK() OVER (ORDER BY ${sort} DESC) rank,COUNT(*) OVER(PARTITION BY name) sameName FROM totals JOIN latest USING(listener) WHERE latest.n=1 AND ${sort}>0) SELECT * FROM ranked ORDER BY rank,name LIMIT 100`).all(platform,from,now).map(r=>({name:r.name,rank:r.rank,count:r.count,...(platform==='nico'?{points:r.points}:{kicks:r.kicks,subs:r.subs}),sameName:r.sameName>1}));
  const coverage=db.prepare('SELECT COUNT(*) count,COUNT(DISTINCT listener) listeners FROM listener_gift WHERE platform=? AND at>=? AND at<=?').get(platform,from,now);
  const result={status:sourceAt===null?'waiting':'ok',platform,days,sort,startedAt:started,from,checkedAt:now,sourceAt,observedReceipts:coverage.count,observedListeners:coverage.listeners,complete:false,rows};cache.set(cachekey,result);return result;
 }
 return {nico,kick,read,close:()=>db.close()};
}
module.exports={createListenerGiftStore375,nicoNamed375,kickNamed375};
