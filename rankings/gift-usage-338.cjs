'use strict';
// Count actual saved receipts, never estimates from cumulative points or event standings.
// Nico: identical hashed receipt keys across local ledger and historical archive count once.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url'),{DatabaseSync}=require('node:sqlite');
const count=x=>Number.isSafeInteger(x)&&x>=0?x:null;
const text=(v,n=100)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const image=v=>{try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&['ir.cdn.nimg.jp','secure-dcdn.cdn.nimg.jp'].includes(u.hostname)&&/^\/(?:nicoad\/)?res\/nage\/thumbnail\/[a-z0-9_-]+\.(?:png|jpe?g|webp|gif)$/i.test(u.pathname)){const t=u.searchParams.get('updatedAt');u.search='';if(/^\d{1,15}$/.test(t||''))u.searchParams.set('updatedAt',t);return u.href;}}catch{}return null;};
function withNicoReceipts339(dir,run){
 const archive=path.join(dir,'ranking-public-archive-v1.sqlite'),ledger=path.join(dir,'nico-gift-lifetime-v1.sqlite'),db=new DatabaseSync(archive,{readOnly:true});
 try{
  db.exec('PRAGMA busy_timeout=1500');
  let union='';
  if(fs.existsSync(ledger)){
   db.prepare('ATTACH DATABASE ? AS ledger').run(pathToFileURL(ledger).href+'?mode=ro');
   if(db.prepare("SELECT 1 FROM ledger.sqlite_master WHERE type='table' AND name='gift_receipt254'").get()){
    union=" UNION ALL SELECT program||':'||key AS receipt,program AS programId,COALESCE(o.name,program) AS programName,r.name AS name,point AS points,r.at,thumbnail,1 AS preferred,CASE WHEN r.owner LIKE 'user:%' THEN 'u'||substr(r.owner,6) WHEN r.owner LIKE 'ch:%' THEN 'c'||substr(r.owner,4) END AS creator,o.name AS creatorHint,NULL AS titleHint FROM ledger.gift_receipt254 r LEFT JOIN ledger.gift_owner254 o ON r.owner=o.owner";
   }
  }
  const cte=`WITH candidates AS (
    SELECT json_extract(v,'$.key') AS receipt,json_extract(v,'$.programId') AS programId,json_extract(v,'$.program') AS programName,json_extract(v,'$.name') AS name,json_extract(v,'$.points') AS points,json_extract(v,'$.at') AS at,json_extract(v,'$.thumbnail') AS thumbnail,0 AS preferred,json_extract(v,'$.creator') AS creator,NULL AS creatorHint,CASE WHEN json_extract(v,'$.recovered315')=1 THEN json_extract(v,'$.program') END AS titleHint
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
  return run(db,cte);
 }finally{db.close();}
}
function readNicoGiftUsage338(dir,now=Date.now()){return withNicoReceipts339(dir,(db,cte)=>{
  // One dedup scan per cache refresh. Temporary memory table is isolated to this
  // read-only connection and disappears when it closes. No saved data changes.
  db.exec('PRAGMA temp_store=MEMORY');db.prepare('CREATE TEMP TABLE gift_unique339 AS '+cte+' SELECT * FROM unique_receipts').run(now);
  cte='WITH unique_receipts AS (SELECT * FROM gift_unique339)';
  // Use the same program-level creator rule as the detail list. A missing or
  // conflicting creator ID counts as a program, not as a guessed person.
  const groups=db.prepare(cte+` , per_program AS (
    SELECT label,programId,COUNT(*) AS count,SUM(points) AS points,MIN(at) AS firstAt,MAX(at) AS lastAt,MAX(thumbnail) AS thumbnail,
      CASE WHEN COUNT(DISTINCT creator)=1 THEN MAX(creator) END AS creator
    FROM unique_receipts GROUP BY label,programId
  ), known AS (
    SELECT *,CASE WHEN length(creator) BETWEEN 2 AND 16 AND substr(creator,1,1) IN ('u','c')
      AND substr(creator,2,1) GLOB '[1-9]' AND substr(creator,2) NOT GLOB '*[^0-9]*' THEN creator END AS knownCreator
    FROM per_program
  )
  SELECT label AS name,SUM(count) AS count,SUM(points) AS points,MIN(firstAt) AS firstAt,MAX(lastAt) AS lastAt,MAX(thumbnail) AS thumbnail,
    COUNT(DISTINCT knownCreator) AS creatorCount,COUNT(*) AS programCount,SUM(knownCreator IS NULL) AS unknownCreatorPrograms
  FROM known GROUP BY label ORDER BY count DESC,points DESC,label`).all();
  const rows=groups.map(r=>({name:text(r.name)||'名称未取得',count:count(r.count),points:count(r.points),firstAt:r.firstAt,lastAt:r.lastAt,thumbnail:image(r.thumbnail),creatorCount:count(r.creatorCount),programCount:count(r.programCount),unknownCreatorPrograms:count(r.unknownCreatorPrograms)})).filter(r=>r.count!==null&&r.points!==null);
  const by=new Map(rows.map(r=>[r.name,r]));
  const recent=db.prepare(cte+` , recent AS (SELECT * FROM unique_receipts ORDER BY at DESC,receipt LIMIT 100),
    totals AS (SELECT label,creator,COUNT(*) AS received,SUM(points) AS giftPoints FROM unique_receipts
      WHERE label IN (SELECT label FROM recent) AND creator IS NOT NULL AND length(creator) BETWEEN 2 AND 16
      AND substr(creator,1,1) IN ('u','c') AND substr(creator,2) NOT GLOB '*[^0-9]*' GROUP BY label,creator),
    ranks AS (SELECT *,RANK() OVER(PARTITION BY label ORDER BY received DESC,giftPoints DESC) AS rank FROM totals)
    SELECT r.receipt,r.programId,r.programName,r.creator,r.creatorHint,r.label AS name,r.points,r.at,r.thumbnail,g.rank,g.received
    FROM recent r LEFT JOIN ranks g ON r.label=g.label AND r.creator=g.creator ORDER BY r.at DESC,r.receipt`).all().map(r=>({key:r.receipt,id:r.programId,creator:/^[uc][1-9]\d{0,14}$/.test(r.creator||'')?r.creator:null,creatorName:text(r.creatorHint)||null,program:text(r.programName)||r.programId,name:text(r.name)||'名称未取得',points:r.points,at:r.at,thumbnail:image(r.thumbnail),count:by.get(text(r.name)||'名称未取得')?.count??null,giftTotalPoints:by.get(text(r.name)||'名称未取得')?.points??null,rank:count(r.rank),received:count(r.received)}));
  // Actual saved summon receipts, independent of the latest-100 general feed.
  // Use the original receipt identity so overlapping live and archive feeds
  // cannot play the same animation twice. No new upstream call or disk write.
  const summons342=db.prepare(cte+" SELECT receipt,programId,programName,creator,label AS name,points,at,thumbnail FROM unique_receipts WHERE label LIKE '%召喚獣%' AND at>=? ORDER BY at DESC,receipt LIMIT 1000").all(now-86400000).map(r=>({key:r.receipt,id:r.programId,program:text(r.programName)||r.programId,creator:/^[uc][1-9]\d{0,14}$/.test(r.creator||'')?r.creator:null,name:text(r.name)||'名称未取得',point:r.points,at:r.at,thumbnail:image(r.thumbnail),status:'observed'}));
  return {status:'ok',platform:'nico',checkedAt:now,rows,recent,summons342,totalCount:rows.reduce((a,r)=>a+r.count,0),totalPoints:rows.reduce((a,r)=>a+r.points,0),types:rows.length,firstAt:rows.length?Math.min(...rows.map(r=>r.firstAt)):null,complete:false,truncated:false};
 });}
function readNicoGiftDetail339(dir,name,now=Date.now()){
 if(typeof name!=='string'||name.length>100||!name.trim())return {status:'error'};
 return withNicoReceipts339(dir,(db,cte)=>{
  const records=db.prepare(cte+` , grouped AS (
    SELECT CASE WHEN COUNT(DISTINCT creator)=1 THEN MAX(creator) END AS creator,programId,COUNT(*) AS count,SUM(points) AS points,MIN(at) AS firstAt,MAX(at) AS lastAt,MAX(creatorHint) AS creatorHint,MAX(titleHint) AS titleHint
    FROM unique_receipts WHERE label=? GROUP BY programId
  ) SELECT g.*,json_extract(d.v,'$.name') AS directoryName,json_extract(p.v,'$.name') AS programCreatorName,json_extract(p.v,'$.title') AS title
   FROM grouped g LEFT JOIN archive_records d ON d.k='creator-directory-307:nico:'||g.creator
   LEFT JOIN archive_records p ON p.k='creator-record-292:nico:'||g.creator||':'||printf('%015d',CAST(substr(g.programId,3) AS INTEGER))
   ORDER BY g.count DESC,g.points DESC,g.programId`).all(now,name);
  const creators=new Map(),programs=[];
  for(const r of records){
   if(count(r.count)===null||count(r.points)===null)continue;
   const id=/^[uc][1-9]\d{0,14}$/.test(r.creator||'')?r.creator:null,who=text(r.programCreatorName)||text(r.directoryName)||text(r.creatorHint)||(id?(id[0]==='u'?'ユーザー ':'チャンネル ')+id.slice(1):'配信者未取得'),title=text(r.title,180)||text(r.titleHint,180)||r.programId;
   programs.push({id:r.programId,creator:id,name:who,title,count:r.count,points:r.points,firstAt:r.firstAt,lastAt:r.lastAt});
   if(!id)continue;
   const old=creators.get(id)||{id,name:who,count:0,points:0,programs:0,firstAt:r.firstAt,lastAt:r.lastAt};
   old.count+=r.count;old.points+=r.points;old.programs++;old.firstAt=Math.min(old.firstAt,r.firstAt);if(r.lastAt>old.lastAt){old.lastAt=r.lastAt;old.name=who;}creators.set(id,old);
  }
  return {status:'ok',platform:'nico',name,checkedAt:now,totalCount:programs.reduce((n,r)=>n+r.count,0),totalPoints:programs.reduce((n,r)=>n+r.points,0),creatorCount:creators.size,programCount:programs.length,unknownCreatorPrograms:programs.filter(r=>!r.creator).length,creators:rankGiftRecipients339([...creators.values()]),programs};
 });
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
 const scoped=path.join(dir,'kick-webhook-'+crypto.createHash('sha256').update(process.env.KICK_CLIENT_ID||'unset').digest('hex').slice(0,12),'kick-webhook.sqlite'),file=fs.existsSync(scoped)?scoped:path.join(dir,'kick-webhook.sqlite');if(!fs.existsSync(file))return {status:'unavailable',platform:'kick',rows:[],recent:[]};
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
function rankGiftRecipients339(rows){
 let prev=null,rank=0;return rows.sort((a,b)=>b.count-a.count||b.points-a.points||a.id.localeCompare(b.id)).map((r,i)=>{if(!prev||r.count!==prev.count||r.points!==prev.points)rank=i+1;prev=r;return {...r,rank};});
}
function sortedGiftTypes350(rows,mode){
 return rows.slice().sort((a,b)=>(b[mode]||0)-(a[mode]||0)||b.count-a.count||(b.points||0)-(a.points||0)||String(a.name).localeCompare(String(b.name),'ja'));
}
function giftTypeRanks350(next,previous){
 const maps={};
 const comparable=previous?.status==='ok'&&previous.platform==='nico'&&Number.isFinite(previous.checkedAt)&&next.checkedAt>previous.checkedAt&&next.checkedAt-previous.checkedAt<=600000&&Array.isArray(previous.rows);
 for(const mode of ['count','points']){
  const prior=comparable?new Map(sortedGiftTypes350(previous.rows,mode).map((r,i)=>[r.name,i+1])):new Map();
  maps[mode]=new Map(sortedGiftTypes350(next.rows,mode).map((r,i)=>{const rank=i+1,previousRank=prior.get(r.name)??null;return [r.name,{rank,previousRank,move:previousRank===null?null:rank<previousRank?'UP':rank>previousRank?'DOWN':'KEEP'}];}));
 }
 return r=>({...r,typeCountRank350:maps.count.get(r.name)??null,typePointsRank350:maps.points.get(r.name)??null});
}
function giftRankMoves339(next,previous){
 const map=new Map((previous?.recent||[]).filter(r=>r.creator&&Number.isSafeInteger(r.rank)&&r.rank>0).map(r=>[r.creator+'|'+r.name,r.rank]));
 const decorate=next.platform==='nico'&&Array.isArray(next.rows)?giftTypeRanks350(next,previous):r=>r;
 return {...next,rows:next.rows.map(decorate),recent:next.recent.map(r=>{const prev=map.get(r.creator+'|'+r.name);return decorate({...r,previousRank:prev??null,move:!r.rank||!prev?null:r.rank<prev?'UP':r.rank>prev?'DOWN':'KEEP'});})};
}
function pageGiftUsage339(data,sort='count',page=1,size=200){
 const mode=sort==='points'&&data.platform==='nico'?'points':'count',rows=sortedGiftTypes350(data.rows,mode);
 return {...data,rows:rows.slice((page-1)*size,page*size),sort:mode,page,nextPage:page*size<rows.length?page+1:null,truncated:false};
}
function pageGiftDetail339(data,creatorPage=1,programPage=1,size=50){
 return {...data,creators:data.creators.slice((creatorPage-1)*size,creatorPage*size),programs:data.programs.slice((programPage-1)*size,programPage*size),creatorPage,programPage,nextCreatorPage:creatorPage*size<data.creators.length?creatorPage+1:null,nextProgramPage:programPage*size<data.programs.length?programPage+1:null};
}
function readKickGiftDetail339(dir,name,now=Date.now()){
 const kind=name==='Kicksギフト'?'kicks.gifted':name==='ギフトサブスク'?'channel.subscription.gifts':null;
 if(!kind)return {status:'error'};
 const scoped=path.join(dir,'kick-webhook-'+crypto.createHash('sha256').update(process.env.KICK_CLIENT_ID||'unset').digest('hex').slice(0,12),'kick-webhook.sqlite'),file=fs.existsSync(scoped)?scoped:path.join(dir,'kick-webhook.sqlite');if(!fs.existsSync(file))return {status:'unavailable'};
 const db=new DatabaseSync(file,{readOnly:true});try{
  db.exec('PRAGMA busy_timeout=1500');const names=!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='kick_gift_rank_names143'").get();
  const rows=db.prepare("SELECT g.bid,SUM(g.events) AS count,SUM(g.total) AS amount,MIN(g.day) AS firstDay,MAX(g.day) AS lastDay,"+(names?'MAX(n.slug)':'NULL')+" AS slug FROM gift_daily g "+(names?'LEFT JOIN kick_gift_rank_names143 n ON n.bid=g.bid ':'')+"WHERE g.kind=? GROUP BY g.bid ORDER BY count DESC,amount DESC,g.bid").all(kind);
  const creators=rows.filter(r=>count(r.count)!==null&&count(r.amount)!==null&&Number.isSafeInteger(r.bid)&&r.bid>0).map(r=>({id:'u'+r.bid,slug:/^[a-z0-9_-]{1,40}$/.test(r.slug||'')?r.slug:null,name:text(r.slug)||'配信者ID '+r.bid,count:r.count,amount:r.amount,unit:kind==='kicks.gifted'?'Kicks':'件',firstDay:r.firstDay,lastDay:r.lastDay}));
  return {status:'ok',platform:'kick',name,checkedAt:now,totalCount:creators.reduce((n,r)=>n+r.count,0),totalAmount:creators.reduce((n,r)=>n+r.amount,0),unit:kind==='kicks.gifted'?'Kicks':'件',creatorCount:creators.length,programCount:null,unknownCreatorPrograms:null,creators,programs:[],programNote:'公式Webhookの日別保存分に番組IDがないため、番組別の確定集計は未取得です。'};
 }finally{db.close();}
}

/* Calendar-year gift ranking: exact saved receipts only, never programme-total
 * division or event points. JST year is assigned from each recorded timestamp.
 * All years are aggregated in one bounded, read-only snapshot (temporary memory).
 */
function annualGiftYear627(at){return new Date(at+9*3600000).getUTCFullYear();}
function annualGiftBounds627(year,now=Date.now()){
 if(!Number.isSafeInteger(year)||year<2007||year>annualGiftYear627(now))return null;
 return {year,from:Date.UTC(year,0,1)-9*3600000,to:Date.UTC(year+1,0,1)-9*3600000};
}
function readNicoAnnualGift627(dir,now=Date.now()){return withNicoReceipts339(dir,(db,cte)=>{
 db.exec('PRAGMA temp_store=MEMORY');
 const creatorExpr="CASE WHEN length(creator) BETWEEN 2 AND 16 AND substr(creator,1,1) IN ('u','c') AND substr(creator,2,1) GLOB '[1-9]' AND substr(creator,2) NOT GLOB '*[^0-9]*' THEN creator END";
 // The same hash receipt may exist in both sources. If amount, timestamp or
 // two verified receiver IDs disagree, exclude rather than assigning a year.
 db.prepare('CREATE TEMP TABLE annual_gift_unique627 AS '+cte+` , exact AS (
  SELECT receipt,MIN(at) AS first_at,MAX(at) AS last_at,MIN(points) AS points,MAX(points) AS max_points,
    MIN(${creatorExpr}) AS owner_first,MAX(${creatorExpr}) AS creator,
    MAX(CASE WHEN (${creatorExpr}) IS NOT NULL THEN creatorHint END) AS creatorHint,MIN(programId) AS programId,MAX(programId) AS max_program
  FROM valid GROUP BY receipt
 )
 SELECT first_at AS at,last_at,points,creator,creatorHint,programId,
  CAST(strftime('%Y',first_at/1000,'unixepoch','+9 hours') AS INTEGER) AS year,
  CASE WHEN first_at<>last_at OR points<>max_points OR owner_first<>creator OR programId<>max_program THEN 1 ELSE 0 END AS conflict
 FROM exact`).run(now);
 const years=db.prepare(`SELECT year,COUNT(*) AS receiptCount,SUM(points) AS totalPoints,MIN(at) AS firstAt,MAX(at) AS lastAt,
  COUNT(DISTINCT creator) AS ownerCount,COUNT(DISTINCT programId) AS programCount,
  SUM(CASE WHEN creator IS NOT NULL THEN 1 ELSE 0 END) AS rankedReceipts,
  SUM(CASE WHEN creator IS NOT NULL THEN points ELSE 0 END) AS rankedPoints
 FROM annual_gift_unique627 WHERE conflict=0 AND year BETWEEN 2007 AND ? GROUP BY year ORDER BY year DESC`).all(annualGiftYear627(now));
 const rows=db.prepare(`WITH per_owner AS (
  SELECT year,creator,COUNT(*) AS count,SUM(points) AS points,MIN(at) AS firstAt,MAX(at) AS lastAt,COUNT(DISTINCT programId) AS programs,MAX(creatorHint) AS creatorHint
  FROM annual_gift_unique627 WHERE conflict=0 AND creator IS NOT NULL AND year BETWEEN 2007 AND ? GROUP BY year,creator
 ), ranked AS (
  SELECT *,RANK() OVER(PARTITION BY year ORDER BY points DESC) AS rank,
   ROW_NUMBER() OVER(PARTITION BY year ORDER BY points DESC,creator) AS rownum
  FROM per_owner
 )
 SELECT r.*,CASE WHEN json_valid(d.v) THEN json_extract(d.v,'$.name') END AS directoryName
 FROM ranked r LEFT JOIN archive_records d ON d.k='creator-directory-307:nico:'||r.creator
 WHERE r.rownum<=100 ORDER BY r.year DESC,r.rownum`).all(annualGiftYear627(now));
 // Number of ambiguous receipt identities that overlap each requested year.
 const conflicts=db.prepare("SELECT at,last_at FROM annual_gift_unique627 WHERE conflict=1").all();
 const byYear=new Map();
 for(const x of years){
  if(!annualGiftBounds627(x.year,now)||![x.receiptCount,x.totalPoints,x.firstAt,x.lastAt,x.ownerCount,x.programCount,x.rankedReceipts,x.rankedPoints].every(n=>Number.isSafeInteger(n)&&n>=0)||x.receiptCount<1)continue;
  const b=annualGiftBounds627(x.year,now),suppressed=conflicts.filter(r=>r.at<b.to&&r.last_at>=b.from).length;
  byYear.set(x.year,{...x,unknownOwnerReceipts:x.receiptCount-x.rankedReceipts,unknownOwnerPoints:x.totalPoints-x.rankedPoints,conflictReceipts:suppressed,rows:[]});
 }
 for(const r of rows){
  const y=byYear.get(r.year);if(!y||!(/^[uc][1-9]\d{0,14}$/.test(r.creator||''))||![r.count,r.points,r.firstAt,r.lastAt,r.programs,r.rank].every(n=>Number.isSafeInteger(n)&&n>=0)||r.count<1||r.rank<1)continue;
  const owner=(r.creator[0]==='u'?'user:':'ch:')+r.creator.slice(1),name=text(r.directoryName)||text(r.creatorHint)||(owner.startsWith('user:')?'ユーザー ':'チャンネル ')+r.creator.slice(1);
  y.rows.push({owner,name,rank:r.rank,points:r.points,receiptCount:r.count,programCount:r.programs,firstAt:r.firstAt,lastAt:r.lastAt});
 }
 return {checkedAt:now,byYear};
 });}
function annualGiftResponse627(snapshot,year,now=Date.now()){
 const b=annualGiftBounds627(year,now);if(!b)return {status:'error',rows:[]};
 const years=snapshot?.byYear instanceof Map?[...snapshot.byYear.keys()].sort((a,b)=>b-a):[],d=snapshot?.byYear?.get(year);
 return {status:d?'ok':'waiting',source:'home-saved-gift-receipts',...b,checkedAt:snapshot?.checkedAt??null,years,partial:true,...(d||{rows:[],receiptCount:null,totalPoints:null,firstAt:null,lastAt:null,ownerCount:null,programCount:null,rankedReceipts:null,rankedPoints:null,unknownOwnerReceipts:null,unknownOwnerPoints:null,conflictReceipts:null})};
}

module.exports={annualGiftYear627,annualGiftBounds627,readNicoAnnualGift627,annualGiftResponse627,readNicoGiftUsage338,readNicoGiftDetail339,readKickGiftUsage338,readKickGiftUsageFile338,readKickGiftDetail339,pageGiftUsage339,pageGiftDetail339,giftRankMoves339};
