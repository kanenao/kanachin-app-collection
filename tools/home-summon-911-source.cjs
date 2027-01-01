// One isolated scan of exact receipts, shared across all calendar periods.
const SUMMON_CATALOG911=Object.freeze({'クリスマス召喚獣':'bahamut_xmas.png','クリスマス召喚獣 神（ゴッド）':'bahamut_cosmos_xmas.png','クリスマス召喚獣改':'bahamut_kai_xmas.png','召喚獣 神（ゴッド）':'bahamut_cosmos.png','召喚獣':'bahamut.png','召喚獣 改':'bahamut_kai.png','召喚獣サンダー':'bahamut_yellow.png','召喚獣ローズ':'bahamut_pink.png','召喚獣クローバー':'bahamut_green.png','召喚獣パール':'bahamut_white.png'});
function summonPeriod911(raw,now=Date.now()){
 const current=new Date(now+9*3600000).toISOString().slice(0,7);
 if(raw==='all')return {period:'all',from:null,to:null};
 if(!/^20\d{2}(?:-(?:0[1-9]|1[0-2]))?$/.test(raw||'')||raw.slice(0,4)<'2007'||raw>current)return null;
 const [y,m]=raw.split('-').map(Number);
 return {period:raw,from:Date.UTC(y,(m||1)-1,1)-9*3600000,to:Date.UTC(y,m||12,1)-9*3600000};
}
function readNicoSummon911(dir,now=Date.now()){
 return withNicoReceipts339(dir,(db,cte)=>{
  db.exec('PRAGMA temp_store=MEMORY');
  const names=Object.keys(SUMMON_CATALOG911),place=names.map(()=>'?').join(',');
  const creatorExpr="CASE WHEN length(creator) BETWEEN 2 AND 16 AND substr(creator,1,1) IN ('u','c') AND substr(creator,2,1) GLOB '[1-9]' AND substr(creator,2) NOT GLOB '*[^0-9]*' THEN creator END";
  // Exclude inconsistent timestamp, amount, name, or receiver observations. Never infer a month from a programme total.
  const rows=db.prepare(cte+` , exact AS (
   SELECT receipt,MIN(at) AS at,MAX(at) AS maxAt,MIN(points) AS points,MAX(points) AS maxPoints,
   MIN(NULLIF(label,'名称未取得')) AS name,MAX(NULLIF(label,'名称未取得')) AS maxName,
   MIN(${creatorExpr}) AS ownerFirst,MAX(${creatorExpr}) AS creator,MAX(creatorHint) AS creatorHint,
   MAX(CASE WHEN (thumbnail LIKE 'https://ir.cdn.nimg.jp/%' OR thumbnail LIKE 'https://secure-dcdn.cdn.nimg.jp/%') THEN thumbnail END) AS thumbnail
   FROM valid GROUP BY receipt HAVING MAX(CASE WHEN label IN (${place}) THEN 1 ELSE 0 END)=1
  ) SELECT x.*,json_extract(d.v,'$.name') AS directoryName FROM exact x
   LEFT JOIN archive_records d ON d.k='creator-directory-307:nico:'||x.creator LIMIT 100001`).all(now,...names);
  if(rows.length>100000)throw Error('summon receipt safety cap');
  const periods=new Map();let suppressed=0;
  for(const r of rows){
   const src=image(r.thumbnail);
   if(!Number.isSafeInteger(r.points)||r.points<0||r.at!==r.maxAt||r.points!==r.maxPoints||r.name!==r.maxName||r.ownerFirst!==r.creator||!Object.hasOwn(SUMMON_CATALOG911,r.name)||!src||new URL(src).pathname.split('/').at(-1)!==SUMMON_CATALOG911[r.name]){suppressed++;continue;}
   const month=new Date(r.at+9*3600000).toISOString().slice(0,7);
   for(const key of ['all',month.slice(0,4),month]){
    let p=periods.get(key);if(!p)periods.set(key,p={gifts:new Map(),recipients:new Map(),firstAt:r.at,lastAt:r.at,unknown:0});
    p.firstAt=Math.min(p.firstAt,r.at);p.lastAt=Math.max(p.lastAt,r.at);
    let g=p.gifts.get(r.name);if(!g)p.gifts.set(r.name,g={name:r.name,thumbnail:src,count:0,points:0,owners:new Set()});
    g.count++;g.points+=r.points;if(!Number.isSafeInteger(g.points))throw Error('summon points overflow');
    if(!r.creator){p.unknown++;continue;}
    g.owners.add(r.creator);
    let c=p.recipients.get(r.creator);const name=text(r.directoryName)||text(r.creatorHint)||(r.creator[0]==='u'?'ユーザー ':'チャンネル ')+r.creator.slice(1);
    if(!c)p.recipients.set(r.creator,c={id:r.creator,name,count:0,points:0,lastAt:r.at,received:new Map()});
    if(r.at>=c.lastAt){c.name=name;c.lastAt=r.at;}c.count++;c.points+=r.points;if(!Number.isSafeInteger(c.points))throw Error('summon points overflow');
    let k=c.received.get(r.name);if(!k)c.received.set(r.name,k={name:r.name,thumbnail:src,count:0,points:0});k.count++;k.points+=r.points;
   }
  }
  const output=new Map();
  for(const [key,p] of periods){
   const gifts=[...p.gifts.values()].map(({owners,...g})=>({...g,creatorCount:owners.size}));
   const all=[...p.recipients.values()].map(({received,...c})=>({...c,kinds:received.size,received:[...received.values()]}));
   // Preserve both sort modes; label bounded response explicitly.
   const top=new Map();
   for(const sort of ['count','points'])for(const c of [...all].sort((a,b)=>b[sort]-a[sort]||a.id.localeCompare(b.id)).slice(0,500))top.set(c.id,c);
   output.set(key,{gifts,recipients:[...top.values()],creatorCount:all.length,truncated:top.size<all.length,firstAt:p.firstAt,lastAt:p.lastAt,unknownOwnerReceipts:p.unknown});
  }
  return {checkedAt:now,periods:output,suppressed};
 });
}
function summonResponse911(snapshot,period,now=Date.now()){
 const b=summonPeriod911(period,now);if(!b)return {status:'error',summonSchema:1};
 const d=snapshot?.periods?.get(period);
 return {status:snapshot?'ok':'waiting',platform:'nico',summonSchema:1,...b,source:'home-saved-exact-receipts',checkedAt:snapshot?.checkedAt??null,partial:true,availablePeriods:snapshot?[...snapshot.periods.keys()].filter(k=>k!=='all').sort().reverse():[],suppressed:snapshot?.suppressed??null,...(d||{gifts:[],recipients:[],creatorCount:0,truncated:false,firstAt:null,lastAt:null,unknownOwnerReceipts:0}),stale:!!snapshot&&(now-snapshot.checkedAt>=120000)};
}
function createSummonRead911(dir,clock=Date.now){
 let snapshot=null,flight=null,lastAttempt=-Infinity;
 const source="const {workerData,parentPort}=require('node:worker_threads');const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url'),{DatabaseSync}=require('node:sqlite');const text="+text.toString()+";const image="+image.toString()+";const SUMMON_CATALOG911="+JSON.stringify(SUMMON_CATALOG911)+";"+withNicoReceipts339.toString()+";"+readNicoSummon911.toString()+";parentPort.postMessage(readNicoSummon911(workerData.dir,workerData.now));";
 function refresh(now){if(flight||now-lastAttempt<30000&&now>=lastAttempt)return;lastAttempt=now;const {Worker}=require('node:worker_threads');
  flight=new Promise(resolve=>{let w,t,settled=false;const done=data=>{if(settled)return;settled=true;clearTimeout(t);if(data?.periods instanceof Map&&data.checkedAt===now)snapshot=data;void w?.terminate();resolve();};
   try{w=new Worker(source,{eval:true,workerData:{dir,now},resourceLimits:{maxOldGenerationSizeMb:96}});w.on('message',done);w.on('error',()=>done());w.on('exit',()=>done());t=setTimeout(()=>done(),15000);t.unref?.();w.unref?.();}catch{done();}
  }).finally(()=>{flight=null;});
 }
 return async period=>{const now=clock();if(!summonPeriod911(period,now))return {status:'error',summonSchema:1};if(snapshot&&(now<snapshot.checkedAt||now-snapshot.checkedAt>900000))snapshot=null;
  if(!snapshot||now-snapshot.checkedAt>=120000)refresh(now);
  // Immediately show cached results. Cold callers share the same worker.
  if(!snapshot&&flight)await Promise.race([flight,new Promise(resolve=>setTimeout(resolve,6500))]);
  return summonResponse911(snapshot,period,now);
 };
}

