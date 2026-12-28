'use strict';
// Standalone next-release readers. They do not mutate any saved database, raw
// retention, current metrics, or the immutable 1.1.0 preparation sources.
const OFFSET=9*3600000;
const safe=n=>Number.isSafeInteger(n)&&n>=0;
const jstDay=at=>new Date(at+OFFSET).toISOString().slice(0,10);
const jstYear=at=>Number(jstDay(at).slice(0,4));
function bounds(year,now=Date.now()){
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(year)||year<2007||year>jstYear(now))return null;
 return {year,from:Date.UTC(year,0,1)-OFFSET,to:Date.UTC(year+1,0,1)-OFFSET,firstDay:year+'-01-01',throughDay:(year+1)+'-01-01'};
}
const label=x=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,100):'';
const empty=(scope,b,now)=>({status:'waiting',scope,...b,checkedAt:now,partial:true,rows:[],recordCount:null,firstAt:null,lastAt:null});
// Reuse the candidate's exact CTE, injecting withNicoReceipts339 only from the
// next builder; never clone receipt identity validation or write an archive.
function readNicoGiftTypesYear(dir,year,now,withNicoReceipts){
 const b=bounds(year,now),scope='nico-annual-gift-types';if(!b)return {status:'error',rows:[]};
 return withNicoReceipts(dir,(db,cte)=>{
  const creator="CASE WHEN length(creator) BETWEEN 2 AND 16 AND substr(creator,1,1) IN ('u','c') AND substr(creator,2,1) GLOB '[1-9]' AND substr(creator,2) NOT GLOB '*[^0-9]*' THEN creator END";
  // Candidates outside the selected year are needed to detect conflicting
  // timestamps for the same receipt identity; filtering before grouping is wrong.
  const exact=cte+`, exact AS (SELECT receipt,MIN(at) AS at,MAX(at) AS lastAt,MIN(points) AS points,MAX(points) AS maxPoints,MIN(programId) AS program,MAX(programId) AS maxProgram,MIN(${creator}) AS owner,MAX(${creator}) AS maxOwner,MIN(NULLIF(label,'名称未取得')) AS name,MAX(NULLIF(label,'名称未取得')) AS maxName FROM valid GROUP BY receipt), checked AS (SELECT *,CASE WHEN at<>lastAt OR points<>maxPoints OR program<>maxProgram OR owner<>maxOwner OR name<>maxName THEN 1 ELSE 0 END AS conflict FROM exact), period AS (SELECT * FROM checked WHERE at<? AND lastAt>=?)`;
  const args=[now,b.to,b.from];
  db.exec('PRAGMA temp_store=MEMORY');
  db.prepare('CREATE TEMP TABLE gift_type_year_next AS '+exact+' SELECT * FROM period').run(...args);
  const conflictReceipts=db.prepare('SELECT COUNT(*) AS n FROM gift_type_year_next WHERE conflict=1').get().n;
  const rows=db.prepare(`SELECT COALESCE(name,'名称未取得') AS name,COUNT(*) AS count,SUM(points) AS points,COUNT(DISTINCT program) AS programCount,COUNT(DISTINCT owner) AS creatorCount,MIN(at) AS firstAt,MAX(at) AS lastAt FROM gift_type_year_next WHERE conflict=0 GROUP BY name ORDER BY count DESC,points DESC,name`).all().map(r=>({...r,name:label(r.name)||'名称未取得'}));
  if(!rows.length)return {...empty(scope,b,now),conflictReceipts};
  return {status:'ok',scope,...b,checkedAt:now,partial:true,rows,recordCount:rows.reduce((n,r)=>n+r.count,0),totalPoints:rows.reduce((n,r)=>n+r.points,0),firstAt:Math.min(...rows.map(r=>r.firstAt)),lastAt:Math.max(...rows.map(r=>r.lastAt)),conflictReceipts};
 });
}
// gift_daily uses JST ISO day, not UTC; keep the two actual units separate.
// No public name guesses from broadcaster IDs; the consuming UI must resolve
// each ID from its already verified official account directory.
function readKickGiftYear(db,year,now=Date.now()){
 const b=bounds(year,now),scope='kick-annual-received';if(!b)return {status:'error',rows:[]};
 if(!db?.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='gift_daily'").get())return {...empty(scope,b,now),sourceReady:false};
 const valid=`FROM gift_daily WHERE day>=? AND day<? AND day<=? AND length(day)=10 AND date(day)=day AND typeof(bid)='integer' AND bid>0 AND bid<=9007199254740991 AND kind IN ('kicks.gifted','channel.subscription.gifts') AND typeof(total)='integer' AND total>=0 AND typeof(events)='integer' AND events>0`;
 const params=[b.firstDay,b.throughDay,jstDay(now)];
 const groups=db.prepare(`SELECT bid,kind,SUM(total) AS amount,SUM(events) AS count,MIN(day) AS firstDay,MAX(day) AS lastDay ${valid} GROUP BY bid,kind ORDER BY kind,amount DESC,bid`).all(...params);
 const rows=[],totals=new Map();let prevKind=null,prevValue=null,rank=0,rownum=0;
 for(const r of groups){if(!safe(r.bid)||!safe(r.amount)||!safe(r.count))continue;const unit=r.kind==='kicks.gifted'?'Kicks':'件',kind=r.kind==='kicks.gifted'?'kicks':'giftSubs';if(kind!==prevKind){rank=0;rownum=0;prevValue=null;prevKind=kind;}rownum++;if(r.amount!==prevValue)rank=rownum;prevValue=r.amount;
  rows.push({id:String(r.bid),kind,unit,rank,amount:r.amount,count:r.count,firstDay:r.firstDay,lastDay:r.lastDay});const t=totals.get(kind)||{kind,unit,amount:0,count:0,receiverCount:0,firstDay:r.firstDay,lastDay:r.lastDay};t.amount+=r.amount;t.count+=r.count;t.receiverCount++;if(r.firstDay<t.firstDay)t.firstDay=r.firstDay;if(r.lastDay>t.lastDay)t.lastDay=r.lastDay;totals.set(kind,t);
 }
 if(!rows.length)return {...empty(scope,b,now),sourceReady:true,totals:[],firstDay:null,lastDay:null};
 const summary=[...totals.values()];return {status:'ok',scope,...b,checkedAt:now,partial:true,sourceReady:true,rows,totals:summary,recordCount:summary.reduce((n,r)=>n+r.count,0),firstDay:summary.map(r=>r.firstDay).sort()[0],lastDay:summary.map(r=>r.lastDay).sort().at(-1),firstAt:null,lastAt:null};
}
// Existing daily ranks provide a last saved value per day, not a complete
// follower history. Earliest and latest actual observations (>=2 days), never
// a difference from assumed Jan 1 or from a current follower total.
function followerYearObserved(records,platform,year,now=Date.now()){
 const b=bounds(year,now),scope='annual-observed-follower-change';if(!b||!['nico','kick'].includes(platform))return {status:'error',rows:[]};
 const identity=platform==='nico'?/^u[1-9][0-9]{0,14}$/:/^u[1-9][0-9]{0,15}$/;
 const by=new Map();for(const r of records||[]){const x=r?.ranks?.followers,at=x?.lastAt,n=x?.lastValue,id=r?.creator;if(r?.platform!==platform||!identity.test(id||'')||!safe(at)||at<b.from||at>=b.to||at>now||!safe(n)||r.date!==jstDay(at))continue;const old=by.get(id)||{id,points:new Map()};const prev=old.points.get(at);if(prev&&prev.value!==n)old.points.set(at,{conflict:true});else if(!prev)old.points.set(at,{at,value:n,date:r.date});by.set(id,old);}
 const rows=[];let insufficient=0;for(const g of by.values()){const points=[...g.points.values()].filter(x=>!x.conflict).sort((a,b)=>a.at-b.at),a=points[0],z=points.at(-1);if(!a||!z||a.date===z.date){insufficient++;continue;}rows.push({id:g.id,change:z.value-a.value,firstValue:a.value,lastValue:z.value,firstAt:a.at,lastAt:z.at,days:new Set(points.map(x=>x.date)).size});}
 rows.sort((a,b)=>b.change-a.change||a.id.localeCompare(b.id));return {status:rows.length?'ok':'waiting',scope,platform,...b,checkedAt:now,partial:true,rows,insufficient,observedCreators:by.size};
}
module.exports={bounds,readNicoGiftTypesYear,readKickGiftYear,followerYearObserved};
