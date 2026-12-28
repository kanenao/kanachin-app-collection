'use strict';
// Only publicly named official gift receipts. Nico details use public gift labels
// and exact observed public program names. Never store raw donor IDs, chat, payment or anonymous sender data.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const DAY=86400000,JST=9*3600000;
const jstDay627=at=>Math.floor((at+JST)/DAY)*DAY-JST,jstYear627=at=>new Date(at+JST).getUTCFullYear(),yearStart627=y=>Date.UTC(y,0,1)-JST;
const annualYearOK627=(y,now)=>Number.isSafeInteger(y)&&y>=2007&&y>=jstYear627(now)-1&&y<=jstYear627(now);
const positive=x=>Number.isSafeInteger(x)&&x>0;
const amount=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000;
const publicName=x=>typeof x==='string'&&x.trim()&&x.trim().length<=100&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(x)&&!/^\s*(?:匿名(?:ユーザー)?|名無し(?:さん)?|anonymous|unknown|非公開|未取得)\s*$/i.test(x)?x.trim():null;
const giftImage378=v=>{try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&['ir.cdn.nimg.jp','secure-dcdn.cdn.nimg.jp'].includes(u.hostname)&&/^\/(?:nicoad\/)?res\/nage\/thumbnail\/[a-z0-9_-]+\.(?:png|jpe?g|webp|gif)$/i.test(u.pathname)){const t=u.searchParams.get('updatedAt');u.search='';if(/^\d{1,15}$/.test(t||''))u.searchParams.set('updatedAt',t);return u.href;}}catch{}return null;};
const explicitlyAnonymous=x=>x?.is_anonymous===true||x?.isAnonymous===true||x?.anonymous===true;
function nicoNamed375(program,h,now){
 const name=publicName(h?.advertiserName),id=h?.userId,receipt=String(h?.nicoadId??''),at=h?.startedAt*1000;
 // User ID is absent for anonymous receipts in the public, unauthenticated history.
 if(!/^lv[0-9]{5,15}$/.test(program)||!name||!positive(id)||explicitlyAnonymous(h)||!/^\d{1,20}$/.test(receipt)||!positive(h?.startedAt)||!positive(at)||at>now||!amount(h?.adPoint))return null;
 return {platform:'nico',kind:'points',id,name,receipt:program+':'+receipt,at,amount:h.adPoint,gift:publicName(h?.item?.name),thumbnail:giftImage378(h?.item?.thumbnailUrl),program};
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
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=1500; CREATE TABLE IF NOT EXISTS listener_meta(k TEXT PRIMARY KEY,v INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS listener_gift(receipt TEXT PRIMARY KEY,platform TEXT NOT NULL,listener TEXT NOT NULL,name TEXT NOT NULL,at INTEGER NOT NULL,kind TEXT NOT NULL,amount INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS listener_gift_at ON listener_gift(platform,at); CREATE INDEX IF NOT EXISTS listener_gift_rank_cover615 ON listener_gift(platform,at,listener,kind,amount); CREATE INDEX IF NOT EXISTS listener_gift_latest615 ON listener_gift(platform,listener,at DESC,name); CREATE TABLE IF NOT EXISTS listener_detail377(receipt TEXT PRIMARY KEY,program TEXT NOT NULL,gift TEXT NOT NULL,recipient TEXT NOT NULL DEFAULT '',title TEXT NOT NULL DEFAULT ''); CREATE INDEX IF NOT EXISTS listener_detail_program377 ON listener_detail377(program); CREATE TABLE IF NOT EXISTS listener_image378(receipt TEXT PRIMARY KEY,thumbnail TEXT NOT NULL);`);
 db.prepare('INSERT OR IGNORE INTO listener_meta VALUES(?,?)').run('started',clock());
 const started=db.prepare("SELECT v FROM listener_meta WHERE k='started'").get().v,ins=db.prepare('INSERT OR IGNORE INTO listener_gift VALUES(?,?,?,?,?,?,?)'),mark=db.prepare('INSERT INTO listener_meta VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=max(v,excluded.v)'),cache=new Map(),programs=new Map(),tokens=new Map();
 let lastClean=0,lastIconRecovery=0,lastRecoveryMtime=-1;
 // Annual minimal contribution index: no exact time, program, gift, recipient,
 // public name or raw ID in each long-lived HMAC contribution. Raw details
 // retain the established 30-day lifetime. Only Nico current/prior JST years.
 db.exec("CREATE TABLE IF NOT EXISTS listener_annual_receipt627(receipt TEXT PRIMARY KEY,year INTEGER NOT NULL,listener TEXT NOT NULL,day INTEGER NOT NULL,amount INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS listener_annual_year_day627 ON listener_annual_receipt627(year,day); CREATE TABLE IF NOT EXISTS listener_annual_total627(year INTEGER NOT NULL,listener TEXT NOT NULL,count INTEGER NOT NULL,points INTEGER NOT NULL,name TEXT,name_day INTEGER,name_receipt TEXT,PRIMARY KEY(year,listener));");
 const annInsert627=db.prepare('INSERT OR IGNORE INTO listener_annual_receipt627 VALUES(?,?,?,?,?)');
 const annTotal627=db.prepare("INSERT INTO listener_annual_total627(year,listener,count,points,name,name_day,name_receipt) VALUES(?,?,1,?,?,?,?) ON CONFLICT(year,listener) DO UPDATE SET count=count+1,points=points+excluded.points,name=CASE WHEN name IS NULL OR excluded.name_day>name_day OR excluded.name_day=name_day AND excluded.name<name THEN excluded.name ELSE name END,name_receipt=CASE WHEN name IS NULL OR excluded.name_day>name_day OR excluded.name_day=name_day AND excluded.name<name THEN excluded.name_receipt ELSE name_receipt END,name_day=CASE WHEN name_day IS NULL OR excluded.name_day>name_day THEN excluded.name_day ELSE name_day END");
 const annGet627=db.prepare('SELECT * FROM listener_annual_receipt627 WHERE receipt=?');
 function addAnnual627(receipt,listener,name,at,points,now){
  const year=jstYear627(at),day=jstDay627(at);if(!annualYearOK627(year,now)||!publicName(name)||!amount(points))return false;
  if(Number(annInsert627.run(receipt,year,listener,day,points).changes)!==1)return false;
  annTotal627.run(year,listener,points,name,day,receipt);return true;
 }
 function initAnnual627(now){
  if(db.prepare("SELECT v FROM listener_meta WHERE k='annual_coverage_start627'").get())return;
  const from=Math.max(started,jstDay627(now)-29*DAY),old=db.prepare("SELECT receipt,listener,name,at,amount FROM listener_gift WHERE platform='nico' AND kind='points' AND at>=? AND at<=?").all(from,now);
  db.exec('BEGIN IMMEDIATE');try{for(const r of old)addAnnual627(r.receipt,r.listener,r.name,r.at,r.amount,now);mark.run('annual_coverage_start627',from);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 }
 initAnnual627(clock());
 function removeAnnual627(receipt,now){
  const r=annGet627.get(receipt);if(!r)return false;
  const owner=db.prepare('SELECT * FROM listener_annual_total627 WHERE year=? AND listener=?').get(r.year,r.listener);
  if(!owner)throw Error('annual total consistency');
  db.prepare('DELETE FROM listener_annual_receipt627 WHERE receipt=?').run(receipt);
  if(owner.count===1){db.prepare('DELETE FROM listener_annual_total627 WHERE year=? AND listener=?').run(r.year,r.listener);return true;}
  db.prepare('UPDATE listener_annual_total627 SET count=count-1,points=points-? WHERE year=? AND listener=?').run(r.amount,r.year,r.listener);
  if(owner.name_receipt===receipt){
   // The canceled contribution cannot continue to justify a public name.
   // Find a separate still-retained public receipt or suppress the name.
   const other=db.prepare("SELECT g.receipt,g.name,g.at FROM listener_gift g JOIN listener_annual_receipt627 a ON a.receipt=g.receipt AND a.listener=g.listener AND a.year=? WHERE g.platform='nico' AND g.listener=? AND g.receipt<>? AND g.at>=? AND g.at<=? ORDER BY g.at DESC,g.name,g.receipt LIMIT 1").get(r.year,r.listener,receipt,jstDay627(now)-29*DAY,now);
   db.prepare('UPDATE listener_annual_total627 SET name=?,name_day=?,name_receipt=? WHERE year=? AND listener=?').run(other?.name||null,other?jstDay627(other.at):null,other?.receipt||null,r.year,r.listener);
  }
  return true;
 }

 const invalidate615=platform=>{for(const k of cache.keys())if(k.startsWith(platform+'|'))cache.delete(k);};
 function prune(now){if(now-lastClean<3600000)return;db.prepare('DELETE FROM listener_gift WHERE at<?').run(jstDay627(now)-29*DAY);db.exec('DELETE FROM listener_detail377 WHERE receipt NOT IN (SELECT receipt FROM listener_gift)');db.exec('DELETE FROM listener_image378 WHERE receipt NOT IN (SELECT receipt FROM listener_detail377)');const oldest=jstYear627(now)-1;db.exec('BEGIN IMMEDIATE');try{db.prepare('DELETE FROM listener_annual_receipt627 WHERE year<?').run(oldest);db.prepare('DELETE FROM listener_annual_total627 WHERE year<?').run(oldest);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}lastClean=now;}
 function save(platform,rows,now=clock()){prune(now);let changed=false;db.exec('BEGIN IMMEDIATE');try{for(const e of rows){if(!e||e.platform!==platform||e.at<started||e.at>now||e.at<jstDay627(now)-29*DAY)continue;const receipt=hash('receipt:'+platform+':'+e.receipt),listener=hash('listener:'+platform+':'+e.id);changed=Number(ins.run(receipt,platform,listener,e.name,e.at,e.kind,e.amount).changes)>0||changed;
  if(platform==='nico'&&e.kind==='points')changed=addAnnual627(receipt,listener,e.name,e.at,e.amount,now)||changed;
  if(platform==='nico'&&e.gift){const original=db.prepare('SELECT listener,amount FROM listener_gift WHERE receipt=?').get(receipt);if(original?.listener===listener&&original.amount===e.amount){const p=programs.get(e.program);db.prepare("INSERT INTO listener_detail377(receipt,program,gift,recipient,title) VALUES(?,?,?,?,?) ON CONFLICT(receipt) DO UPDATE SET gift=excluded.gift,recipient=CASE WHEN excluded.recipient<>'' THEN excluded.recipient ELSE recipient END,title=CASE WHEN excluded.title<>'' THEN excluded.title ELSE title END WHERE program=excluded.program").run(receipt,e.program,e.gift,p?.name||'',p?.title||'');if(e.thumbnail)db.prepare('INSERT INTO listener_image378 VALUES(?,?) ON CONFLICT(receipt) DO UPDATE SET thumbnail=excluded.thumbnail').run(receipt,e.thumbnail);}}
}mark.run(platform,now);db.exec('COMMIT');if(changed||[...cache.values()].some(v=>v.platform===platform&&v.status==='waiting'))invalidate615(platform);}catch(e){db.exec('ROLLBACK');throw e;}}
 function nico(program,raw,now=clock()){if(raw?.meta?.status!==200||!Array.isArray(raw?.data?.histories)||raw.data.histories.length>100||!/^lv[0-9]{5,15}$/.test(program))return;
  // A receipt subsequently made anonymous is removed, not re-identified.
  let canceled627=false;db.exec('BEGIN IMMEDIATE');try{for(const h of raw.data.histories){if(!/^\d{1,20}$/.test(String(h?.nicoadId??''))||positive(h?.userId)&&!explicitlyAnonymous(h)&&publicName(h?.advertiserName))continue;const receipt=hash('receipt:nico:'+program+':'+h.nicoadId);canceled627=removeAnnual627(receipt,now)||canceled627;db.prepare('DELETE FROM listener_image378 WHERE receipt=?').run(receipt);db.prepare('DELETE FROM listener_detail377 WHERE receipt=?').run(receipt);canceled627=Number(db.prepare("DELETE FROM listener_gift WHERE receipt=? AND platform='nico'").run(receipt).changes)>0||canceled627;}db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}if(canceled627)invalidate615('nico');
  save('nico',raw.data.histories.map(h=>nicoNamed375(program,h,now)),now);
 }
 function notePrograms(rows){if(!Array.isArray(rows))return;for(const r of rows.slice(0,150)){const name=publicName(r?.name),title=typeof r?.title==='string'&&r.title.length<=250&&!/[\u0000-\u001f\u007f]/u.test(r.title)?r.title:'';if(!/^lv[0-9]{5,15}$/.test(r?.id||'')||!name||r.held||r.stale||r.live===false)continue;const prev=programs.get(r.id);if(prev?.name===name&&prev?.title===title)continue;programs.set(r.id,{name,title});db.prepare("UPDATE listener_detail377 SET recipient=?,title=? WHERE program=? AND recipient=''").run(name,title,r.id);}
  while(programs.size>300)programs.delete(programs.keys().next().value);
 }
 // Exact saved receipt recovery only. Never match by gift name alone or unhash donors.
 function recoverIcons379(now=clock()){
  if(lastIconRecovery&&now-lastIconRecovery<300000)return 0;lastIconRecovery=now;
  try{
   const file=path.join(dir,'nico-official-gift-history-v1.json'),st=fs.statSync(file);
   if(st.size>32000000||st.mtimeMs===lastRecoveryMtime)return 0;
   const missing=db.prepare("SELECT d.receipt,d.program,d.gift,g.at,g.amount FROM listener_detail377 d JOIN listener_gift g ON g.receipt=d.receipt LEFT JOIN listener_image378 i ON i.receipt=d.receipt WHERE g.platform='nico' AND i.receipt IS NULL AND g.at>=? AND g.at<=?").all(now-2*DAY,now);
   if(!missing.length)return 0;
   const byProgram=new Map();for(const r of missing){let m=byProgram.get(r.program);if(!m)byProgram.set(r.program,m=new Map());m.set(r.receipt,r);}
   const raw=JSON.parse(fs.readFileSync(file,'utf8'));if(raw.schema!==1||!Array.isArray(raw.programs))return 0;
   const insert=db.prepare("INSERT OR IGNORE INTO listener_image378 VALUES(?,?)");let recovered=0;
   db.exec('BEGIN IMMEDIATE');try{
    for(const p of raw.programs.slice(0,300)){const m=byProgram.get(p?.id);if(!m||!Array.isArray(p.events))continue;
     for(const e of p.events.slice(0,1000)){if(!/^official:[1-9]\d{0,19}$/.test(e?.id||''))continue;
      const thumb=giftImage378(e.thumbnail);if(!thumb)continue;
      const receipt=hash('receipt:nico:'+p.id+':'+e.id.slice(9)),r=m.get(receipt);
      if(!r||r.gift!==publicName(e.name)||r.amount!==e.point||r.at!==e.at*1000)continue;
      recovered+=Number(insert.run(receipt,thumb).changes);
     }
    }db.exec('COMMIT');lastRecoveryMtime=st.mtimeMs;
   }catch(e){db.exec('ROLLBACK');throw e;}
   return recovered;
  }catch{return 0;}
 }
 function issueToken(listener,from,now,through=null){const token=hash('detail:'+listener+':'+from+(through===null?'':':'+through)+':'+Math.floor(now/300000)).slice(0,32);tokens.set(token,{listener,from,through,expires:now+600000});while(tokens.size>3000)tokens.delete(tokens.keys().next().value);return token;}
 function detail(token,page,now=clock()){prune(now);const target=tokens.get(token);if(!target||target.expires<now||!Number.isSafeInteger(page)||page<1||page>10000)return {status:'unavailable',rows:[]};
  recoverIcons379(now);const upper=target.through===null||target.through===undefined?now:Math.min(now,target.through);
  const totals=db.prepare("SELECT COUNT(*) AS total,COUNT(d.receipt) AS detailed FROM listener_gift g LEFT JOIN listener_detail377 d ON d.receipt=g.receipt LEFT JOIN listener_image378 i ON i.receipt=d.receipt WHERE g.platform='nico' AND g.listener=? AND g.at>=? AND g.at<=?").get(target.listener,target.from,upper);
  const groups=db.prepare("SELECT d.gift,d.recipient,d.title,d.program,i.thumbnail,COUNT(*) count,SUM(g.amount) points FROM listener_gift g JOIN listener_detail377 d ON d.receipt=g.receipt LEFT JOIN listener_image378 i ON i.receipt=d.receipt WHERE g.platform='nico' AND g.listener=? AND g.at>=? AND g.at<=? GROUP BY d.gift,d.recipient,d.title,d.program,i.thumbnail ORDER BY MAX(g.at) DESC,d.gift,d.program LIMIT 31 OFFSET ?").all(target.listener,target.from,upper,(page-1)*30);
  return {status:'ok',page,nextPage:groups.length>30?page+1:null,total:totals.total,detailed:totals.detailed,missing:totals.total-totals.detailed,rows:groups.slice(0,30).map(r=>({gift:r.gift,recipient:r.recipient||null,title:r.title||null,count:r.count,points:r.points,...(giftImage378(r.thumbnail)?{thumbnail:giftImage378(r.thumbnail)}:{})}))};
 }

 function kick(type,p,message,at,n,now=clock()){if(!['kicks.gifted','channel.subscription.gifts'].includes(type))return;save('kick',[kickNamed375(type,p,message,at,n,now)],now);}

 function readAnnual627(year,sort,now,page){
  if(!annualYearOK627(year,now)||!['points','count'].includes(sort)||!Number.isSafeInteger(page)||page<1||page>10000)return {status:'error',rows:[]};
  const from=yearStart627(year),to=yearStart627(year+1),cachekey='nico|year:'+year+'|'+sort+'|'+page,old=cache.get(cachekey);
  if(old&&now>=old.checkedAt&&now-old.checkedAt<15000&&old.year===year&&old.from===from)return old;
  prune(now);const sourceAt=db.prepare("SELECT v FROM listener_meta WHERE k='nico'").get()?.v??null,coverageFrom=Math.max(from,db.prepare("SELECT v FROM listener_meta WHERE k='annual_coverage_start627'").get()?.v??now,yearStart627(jstYear627(now)-1));
  const availableYears=db.prepare("SELECT DISTINCT year FROM listener_annual_total627 WHERE year>=? AND year<=? AND count>0 ORDER BY year DESC").all(jstYear627(now)-1,jstYear627(now)).map(x=>x.year);
  const coverage=db.prepare("SELECT COALESCE(SUM(count),0) AS receipts,COUNT(*) AS listeners,COALESCE(SUM(CASE WHEN name IS NULL THEN count ELSE 0 END),0) AS unknownNameReceipts FROM listener_annual_total627 WHERE year=?").get(year),range=db.prepare("SELECT MIN(day) AS firstDay,MAX(day) AS lastDay FROM listener_annual_receipt627 INDEXED BY listener_annual_year_day627 WHERE year=?").get(year);
  const has=coverage.receipts>0,records=has?db.prepare(`WITH ranked AS (
   SELECT listener,name,count,points,RANK() OVER(ORDER BY ${sort} DESC) AS rank,COUNT(*) OVER(PARTITION BY name) AS sameName
   FROM listener_annual_total627 WHERE year=? AND name IS NOT NULL AND ${sort}>0
  ) SELECT * FROM ranked ORDER BY rank,name,listener LIMIT 101 OFFSET ?`).all(year,(page-1)*100):[];
  for(const [k,v] of tokens)if(v.expires<now)tokens.delete(k);
  const rows=records.slice(0,100).map(r=>({name:r.name,rank:r.rank,count:r.count,points:r.points,detailToken:issueToken(r.listener,from,now,to-1),sameName:r.sameName>1}));
  const result={status:has?'ok':'waiting',platform:'nico',days:null,year,sort,startedAt:started,from,to,through:Math.min(now,to-1),coverageFrom:coverageFrom<to?coverageFrom:null,firstObservedDay:has?range.firstDay:null,lastObservedDay:has?range.lastDay:null,unknownNameReceipts:has?coverage.unknownNameReceipts:null,availableYears,detailsRetentionDays:30,checkedAt:now,sourceAt,observedReceipts:has?coverage.receipts:null,observedListeners:has?coverage.listeners:null,complete:false,page,nextPage:records.length>100?page+1:null,rows};
  cache.set(cachekey,result);while(cache.size>96)cache.delete(cache.keys().next().value);return result;
 }
 function read(platform,days,sort,now=clock(),page=1,year=null){
  if(year!==null)return platform==='nico'?readAnnual627(year,sort,now,page):{status:'error',rows:[]};
  if(!['nico','kick'].includes(platform)||![1,7,30].includes(days)||!Number.isSafeInteger(page)||page<1||page>10000||!(platform==='nico'?['points','count']:['kicks','subs','count']).includes(sort))return {status:'error',rows:[]};
  const from=Math.max(started,Math.floor((now+JST)/DAY)*DAY-JST-(days-1)*DAY),cachekey=platform+'|'+days+'|'+sort+'|'+page,old=cache.get(cachekey);if(old&&old.from===from&&now>=old.checkedAt&&now-old.checkedAt<15000)return old;
  prune(now);const sourceAt=db.prepare('SELECT v FROM listener_meta WHERE k=?').get(platform)?.v??null;
  // Aggregate exactly once over the requested JST range. Resolve the latest
  // observed name (+ stable name tie-break) only once per eligible listener.
  // Rank and same-name counts remain global across all pages.
  const records=db.prepare(`WITH totals AS MATERIALIZED (
   SELECT listener,COUNT(*) count,MAX(at) lastAt,SUM(CASE WHEN kind='points' THEN amount ELSE 0 END) points,SUM(CASE WHEN kind='kicks' THEN amount ELSE 0 END) kicks,SUM(CASE WHEN kind='subs' THEN amount ELSE 0 END) subs
   FROM listener_gift INDEXED BY listener_gift_rank_cover615 WHERE platform=? AND at>=? AND at<=? GROUP BY listener
  ), named AS MATERIALIZED (
   SELECT listener,count,points,kicks,subs,(SELECT name FROM listener_gift AS g INDEXED BY listener_gift_latest615 WHERE g.platform=? AND g.listener=t.listener AND g.at=t.lastAt ORDER BY name LIMIT 1) name
   FROM totals t WHERE ${sort}>0
  ), ranked AS (
   SELECT *,RANK() OVER (ORDER BY ${sort} DESC) rank,COUNT(*) OVER(PARTITION BY name) sameName FROM named
  ), coverage AS (SELECT COALESCE(SUM(count),0) count,COUNT(*) listeners FROM totals)
  SELECT ranked.*,coverage.count observedReceipts,coverage.listeners observedListeners FROM ranked CROSS JOIN coverage ORDER BY rank,name,listener LIMIT 101 OFFSET ?`).all(platform,from,now,platform,(page-1)*100);
  for(const [k,v] of tokens)if(v.expires<now)tokens.delete(k);
  const rows=records.slice(0,100).map(r=>({name:r.name,rank:r.rank,count:r.count,...(platform==='nico'?{points:r.points,detailToken:issueToken(r.listener,from,now)}:{kicks:r.kicks,subs:r.subs}),sameName:r.sameName>1}));
  const coverage=records.length?{count:records[0].observedReceipts,listeners:records[0].observedListeners}:db.prepare('SELECT COUNT(*) count,COUNT(DISTINCT listener) listeners FROM listener_gift INDEXED BY listener_gift_rank_cover615 WHERE platform=? AND at>=? AND at<=?').get(platform,from,now);
  const result={status:sourceAt===null?'waiting':'ok',platform,days,sort,startedAt:started,from,checkedAt:now,sourceAt,observedReceipts:coverage.count,observedListeners:coverage.listeners,complete:false,page,nextPage:records.length>100?page+1:null,rows};cache.set(cachekey,result);while(cache.size>96)cache.delete(cache.keys().next().value);return result;
 }
 return {nico,kick,read,detail,notePrograms,close:()=>db.close()};
}
module.exports={createListenerGiftStore375,nicoNamed375,kickNamed375};
