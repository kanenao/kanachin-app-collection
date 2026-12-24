'use strict';
// Count actual saved receipts, never estimates from cumulative points or event standings.
// Nico: identical hashed receipt keys across local ledger and historical archive count once.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{DatabaseSync}=require('node:sqlite');
const count=x=>Number.isSafeInteger(x)&&x>=0?x:null;
const text=(v,n=100)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const image=v=>{try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&['ir.cdn.nimg.jp','secure-dcdn.cdn.nimg.jp'].includes(u.hostname)&&/^\/(?:nicoad\/)?res\/nage\/thumbnail\/[a-z0-9_-]+\.(?:png|jpe?g|webp|gif)$/i.test(u.pathname)){const t=u.searchParams.get('updatedAt');u.search='';if(/^\d{1,15}$/.test(t||''))u.searchParams.set('updatedAt',t);return u.href;}}catch{}return null;};
function readNicoGiftUsage338(dir,now=Date.now()){
 const archive=path.join(dir,'ranking-public-archive-v1.sqlite'),ledger=path.join(dir,'nico-gift-lifetime-v1.sqlite'),db=new DatabaseSync(archive,{readOnly:true});
 try{
  db.exec('PRAGMA busy_timeout=1500');
  let union='';
  if(fs.existsSync(ledger)){
   db.prepare('ATTACH DATABASE ? AS ledger').run(pathToFileURL(ledger).href+'?mode=ro');
   if(db.prepare("SELECT 1 FROM ledger.sqlite_master WHERE type='table' AND name='gift_receipt254'").get()){
    union=" UNION ALL SELECT program||':'||key AS receipt,program AS programId,COALESCE(o.name,program) AS programName,r.name AS name,point AS points,r.at,thumbnail,1 AS preferred FROM ledger.gift_receipt254 r LEFT JOIN ledger.gift_owner254 o ON r.owner=o.owner";
   }
  }
  const cte=`WITH candidates AS (
    SELECT json_extract(v,'$.key') AS receipt,json_extract(v,'$.programId') AS programId,json_extract(v,'$.program') AS programName,json_extract(v,'$.name') AS name,json_extract(v,'$.points') AS points,json_extract(v,'$.at') AS at,json_extract(v,'$.thumbnail') AS thumbnail,0 AS preferred
    FROM archive_records WHERE k>='creator-gift-detail-304:' AND k<'creator-gift-detail-304;'
      AND k GLOB 'creator-gift-detail-304:*:gift:*' AND json_extract(v,'$.kind')='gift'${union}
  ), valid AS (
    SELECT *,COALESCE(NULLIF(TRIM(name),''),'名称未取得') AS label FROM candidates
    WHERE programId GLOB 'lv[0-9]*' AND substr(programId,3) NOT GLOB '*[^0-9]*'
      AND length(programId) BETWEEN 7 AND 17 AND receipt=programId||':'||substr(receipt,-24)
      AND length(substr(receipt,-24))=24 AND substr(receipt,-24) NOT GLOB '*[^a-f0-9]*'
      AND typeof(points)='integer' AND points>=0 AND typeof(at)='integer' AND at>0 AND at<=?
  ), ordered AS (
    SELECT *,ROW_NUMBER() OVER(PARTITION BY receipt ORDER BY (label<>'名称未取得') DESC,(thumbnail IS NOT NULL) DESC,preferred DESC,at DESC,label) AS seq FROM valid
  ), unique_receipts AS (SELECT * FROM ordered WHERE seq=1)`;
  const groups=db.prepare(cte+" SELECT label AS name,COUNT(*) AS count,SUM(points) AS points,MIN(at) AS firstAt,MAX(at) AS lastAt,MAX(thumbnail) AS thumbnail FROM unique_receipts GROUP BY label ORDER BY count DESC,points DESC,label").all(now);
  const rows=groups.map(r=>({name:text(r.name)||'名称未取得',count:count(r.count),points:count(r.points),firstAt:r.firstAt,lastAt:r.lastAt,thumbnail:image(r.thumbnail)})).filter(r=>r.count!==null&&r.points!==null);
  const by=new Map(rows.map(r=>[r.name,r]));
  const recent=db.prepare(cte+" SELECT programId,programName,label AS name,points,at,thumbnail FROM unique_receipts ORDER BY at DESC,receipt LIMIT 50").all(now).map(r=>({id:r.programId,program:text(r.programName)||r.programId,name:text(r.name)||'名称未取得',points:r.points,at:r.at,thumbnail:image(r.thumbnail),count:by.get(text(r.name)||'名称未取得')?.count??null}));
  return {status:'ok',platform:'nico',checkedAt:now,rows:rows.slice(0,1000),recent,totalCount:rows.reduce((a,r)=>a+r.count,0),totalPoints:rows.reduce((a,r)=>a+r.points,0),types:rows.length,firstAt:rows.length?Math.min(...rows.map(r=>r.firstAt)):null,complete:false,truncated:rows.length>1000};
 }finally{db.close();}
}
function readKickGiftUsage338(db,news,now=Date.now()){
 if(!db)return {status:'unavailable',platform:'kick',rows:[],recent:[]};
 const groups=db.prepare("SELECT kind,SUM(events) AS count,SUM(total) AS amount,MIN(day) AS firstDay,MAX(day) AS lastDay FROM gift_daily WHERE kind IN ('kicks.gifted','channel.subscription.gifts') GROUP BY kind").all();
 const map={ 'kicks.gifted':{kind:'kicks',name:'Kicksギフト',unit:'Kicks'},'channel.subscription.gifts':{kind:'giftSubs',name:'ギフトサブスク',unit:'件'}};
 const rows=groups.filter(r=>count(r.count)!==null&&count(r.amount)!==null).map(r=>({...map[r.kind],count:r.count,amount:r.amount,firstDay:r.firstDay,lastDay:r.lastDay})).sort((a,b)=>b.count-a.count||a.kind.localeCompare(b.kind));
 const recent=(news?.events||[]).filter(r=>rows.some(x=>x.kind===r.kind)&&Number.isSafeInteger(r.at)&&r.at<=now&&count(r.amount)!==null).slice(0,50).map(r=>{const g=rows.find(x=>x.kind===r.kind);return {id:/^[a-z0-9_-]{1,40}$/.test(r.slug||'')?r.slug:null,program:text(r.displayName161||r.slug)||'配信者',name:g.name,kind:g.kind,amount:r.amount,unit:g.unit,at:r.at,count:g.count};});
 return {status:'ok',platform:'kick',checkedAt:now,rows,recent,totalCount:rows.reduce((a,r)=>a+r.count,0),types:rows.length,complete:false};
}
function readKickGiftUsageFile338(dir,now=Date.now()){
 const file=path.join(dir,'kick-webhook.sqlite');if(!fs.existsSync(file))return {status:'unavailable',platform:'kick',rows:[],recent:[]};
 const db=new DatabaseSync(file,{readOnly:true});try{
  db.exec('PRAGMA busy_timeout=1500');
  const table=name=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);
  if(!table('gift_daily'))return {status:'unavailable',platform:'kick',rows:[],recent:[]};
  let events=[];
  if(table('receipts')){
   const names=table('kick_gift_rank_names143'),query="SELECT r.kind,r.at,r.amount,"+(names?'n.slug':'NULL AS slug')+" FROM receipts r "+(names?'LEFT JOIN kick_gift_rank_names143 n ON r.bid=n.bid ':'')+"WHERE r.kind IN ('kicks.gifted','channel.subscription.gifts') AND r.at<=? ORDER BY r.at DESC,r.id LIMIT 50";
   events=db.prepare(query).all(now).map(x=>({...x,kind:x.kind==='kicks.gifted'?'kicks':'giftSubs'}));
  }
  return readKickGiftUsage338(db,{events},now);
 }finally{db.close();}
}
module.exports={readNicoGiftUsage338,readKickGiftUsage338,readKickGiftUsageFile338};
