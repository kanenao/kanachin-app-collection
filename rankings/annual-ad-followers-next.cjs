'use strict';
// Next-release only. No upstream requests or original history changes.
// Public broadcaster aggregates, never donor identities or comments.
const OFFSET=32400000,MAX_GAP=600000;
const SOURCES=new Set(['公式一覧','公式番組ページ','公式リアルタイム統計','Cloudflare verified']);
const ownerOK=x=>/^(?:user|ch):[1-9]\d{0,14}$/.test(x||'');
const programOK=x=>/^lv\d{5,15}$/.test(x||'');
const count=x=>Number.isSafeInteger(x)&&x>=0;
const time=x=>Number.isSafeInteger(x)&&x>0;
const stamp=v=>typeof v==='number'?v:typeof v==='string'&&/(?:Z|[+-]\d{2}:?\d{2})$/i.test(v)?Date.parse(v):NaN;
const yearOf=t=>new Date(t+OFFSET).getUTCFullYear();
const dayOf=t=>new Date(t+OFFSET).toISOString().slice(0,10);
const nameOf=(v,fallback)=>typeof v==='string'&&v.trim()?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,100):fallback;
function yearBounds(year,now){if(!Number.isSafeInteger(year)||!time(now)||year<2007||year>yearOf(now))return null;return {year,from:Date.UTC(year,0,1)-OFFSET,to:Date.UTC(year+1,0,1)-OFFSET};}
const ready=(b,now,scope)=>({scope,...b,checkedAt:now,partial:true});
function pageArgs(page){return Number.isSafeInteger(page)&&page>=1&&page<=10000?{limit:100,offset:(page-1)*100}:null;}
function ranked(rows,field,page){let prior=null,rank=0;const ordered=rows.sort((a,b)=>b[field]-a[field]||String(a.owner||a.id).localeCompare(String(b.owner||b.id)));for(let i=0;i<ordered.length;i++){if(ordered[i][field]!==prior)rank=i+1;prior=ordered[i][field];ordered[i]={...ordered[i],rank};}const {limit,offset}=pageArgs(page);return {rows:ordered.slice(offset,offset+limit),page,total:ordered.length,nextPage:offset+limit<ordered.length?page+1:null};}
// Read existing official-derived explicit support records only. Archive lacks
// previous timestamp; use a separate independently recorded previous total as
// a lower-bound proof. Do not assume 0 or use a program lifetime maximum.
function historicalAdIntervals(records,year,now,cutoff=now+1){
 const b=yearBounds(year,now);if(!b||!time(cutoff))return null;
 const slots=new Map();for(const r of records||[]){if(r?.kind!=='support'||r.metric!=='advertising'||r.explicit!==true||!programOK(r.programId)||r.key!=='ad:'+r.programId||!/^u[1-9]\d{0,14}$/.test(r.creator||'')||!time(r.at)||r.at<b.from||r.at>=b.to||r.at>now||r.at>=cutoff||!count(r.points)||r.points<=0||!count(r.totalPoints)||r.totalPoints<r.points)continue;const owner='user:'+r.creator.slice(1),slot=slots.get(r.programId)||{program:r.programId,owner,blocked:false,by:new Map()};if(slot.owner!==owner)slot.blocked=true;const old=slot.by.get(r.at);if(old&&(old.total!==r.totalPoints||old.delta!==r.points))slot.blocked=true;else slot.by.set(r.at,{at:r.at,total:r.totalPoints,delta:r.points});slots.set(r.programId,slot);}
 const out=[];let insufficient=0,conflicts=0;for(const g of slots.values()){if(g.blocked){conflicts++;continue;}const rows=[...g.by.values()].sort((a,b)=>a.at-b.at);let old=null,high=null,points=0,firstAt=null,lastAt=null,intervals=0;
  for(const r of rows){if(old&&r.at-old.at<=MAX_GAP&&old.total===high&&r.total>high&&r.total-r.delta===old.total){points+=r.delta;intervals++;firstAt??=old.at;lastAt=r.at;}high=Math.max(high??r.total,r.total);old=r;}
  if(intervals&&count(points))out.push({program:g.program,owner:g.owner,points,intervals,firstAt,lastAt});else insufficient++;
 }return {rows:out,insufficient,conflicts,observedPrograms:slots.size};
}
function readHistoricalAdArchive(db,year,now,cutoff){
 const b=yearBounds(year,now);if(!b)return null;
 if(!db?.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='archive_records'").get())return null;
 const high=Math.min(b.to,cutoff,now+1),query=db.prepare(`SELECT v FROM archive_records WHERE k>='creator-gift-detail-304:' AND k<'creator-gift-detail-304;' AND k GLOB 'creator-gift-detail-304:*:support:*:ad:lv*' AND json_valid(v) AND json_extract(v,'$.at')>=? AND json_extract(v,'$.at')<?`);
 function* parsed(){for(const r of query.iterate(b.from,high)){try{yield JSON.parse(r.v);}catch{}}}
 return historicalAdIntervals(parsed(),year,now,cutoff);
}
// Compact one row per official program/year, containing only last/high value
// and aggregate points. The cutoff prevents overlap with old archive rebuild.
// Call in the current official advertisement observation path after existing
// source, owner and freshness checks, not from a new poll or a historical feed.
function createAnnualAdStore(db,clock=Date.now){
 db.exec(`CREATE TABLE IF NOT EXISTS ad_annual_settings_next(k TEXT PRIMARY KEY,v INTEGER NOT NULL);CREATE TABLE IF NOT EXISTS ad_annual_program_next(year INTEGER NOT NULL,program TEXT NOT NULL,owner TEXT NOT NULL,name TEXT NOT NULL,source TEXT NOT NULL,start_at INTEGER NOT NULL,last_at INTEGER NOT NULL,last_points INTEGER NOT NULL,high_points INTEGER NOT NULL,points INTEGER NOT NULL,intervals INTEGER NOT NULL,first_at INTEGER,last_good_at INTEGER,blocked INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(year,program));CREATE INDEX IF NOT EXISTS ad_annual_owner_next ON ad_annual_program_next(year,owner);`);
 db.prepare("INSERT OR IGNORE INTO ad_annual_settings_next VALUES('cutoff',?)").run(clock());const cutoff=db.prepare("SELECT v FROM ad_annual_settings_next WHERE k='cutoff'").get().v;if(!time(cutoff))throw Error('annual cutoff invalid');
 const get=db.prepare('SELECT * FROM ad_annual_program_next WHERE year=? AND program=?');const insert=db.prepare('INSERT INTO ad_annual_program_next(year,program,owner,name,source,start_at,last_at,last_points,high_points,points,intervals,first_at,last_good_at,blocked) VALUES(?,?,?,?,?,?,?,?,?,0,0,NULL,NULL,0)');
 const update=db.prepare('UPDATE ad_annual_program_next SET name=?,source=?,last_at=?,last_points=?,high_points=?,points=?,intervals=?,first_at=?,last_good_at=? WHERE year=? AND program=?');const block=db.prepare('UPDATE ad_annual_program_next SET blocked=1 WHERE year=? AND program=?');
 function observe(row,owner,now=clock()){
  if(!ownerOK(owner)||!programOK(row?.id)||row.nicoAdvertisingEnabled===false||row.stale===true||row.held===true||row.live===false||!SOURCES.has(row.advertisingSource))return false;
  const at=stamp(row.advertisingAt),start=stamp(row.startedAt),points=row.advertising;
  if(!time(now)||!time(at)||!time(start)||at<start||at<cutoff||at>now||now-at>240000||!count(points))return false;
  const year=yearOf(at),name=nameOf(row.name,owner),source=row.advertisingSource,old=get.get(year,row.id);
  if(old?.blocked)return false;
  if(old&&(old.owner!==owner||old.start_at!==start)){block.run(year,row.id);return false;}
  if(!old){insert.run(year,row.id,owner,name,source,start,at,points,points);return false;}
  if(at<=old.last_at){if(at===old.last_at&&(points!==old.last_points||source!==old.source))block.run(year,row.id);return false;}
  const valid=at-old.last_at<=MAX_GAP&&source===old.source&&old.last_points===old.high_points&&points>=old.high_points,diff=valid?points-old.high_points:0,next=old.points+diff;if(!count(next))throw Error('annual amount overflow');
  // A correction, gap, or source change creates a new baseline only; recovery
  // from a lower correction cannot re-add previously counted points.
  update.run(name,source,at,points,Math.max(old.high_points,points),next,old.intervals+(valid?1:0),old.first_at??(valid?old.last_at:null),valid?at:old.last_good_at,year,row.id);return valid;
 }
 function read(year,now=clock()){
  const b=yearBounds(year,now);if(!b)return null;
  const records=db.prepare('SELECT program,owner,name,points,intervals,first_at AS firstAt,last_good_at AS lastAt,blocked FROM ad_annual_program_next WHERE year=?').all(year);
  return {blockedPrograms:records.filter(r=>r.blocked).map(r=>r.program),rows:records.filter(r=>!r.blocked&&r.intervals>0&&time(r.firstAt)&&time(r.lastAt)&&r.firstAt>=b.from&&r.lastAt<b.to&&r.lastAt<=now),insufficient:records.filter(r=>!r.blocked&&!r.intervals).length,conflicts:records.filter(r=>r.blocked).length,observedPrograms:records.length};
 }
 return {cutoff,observe,read};
}
function annualAdRanking(legacy,current,year,now,cutoff,page=1){
 const b=yearBounds(year,now);if(!b||!pageArgs(page)||!time(cutoff))return {status:'error',rows:[]};
 const out=new Map(),programOwners=new Map(),blocked=new Set(current?.blockedPrograms||[]);
 for(const x of [...(legacy?.rows||[]),...(current?.rows||[])]){if(!ownerOK(x.owner)||!programOK(x.program)||!count(x.points)||!Number.isSafeInteger(x.intervals)||x.intervals<1||!time(x.firstAt)||!time(x.lastAt)||x.firstAt>=x.lastAt||x.firstAt<b.from||x.lastAt>=b.to||x.lastAt>now)continue;const prior=programOwners.get(x.program);if(prior&&prior!==x.owner)blocked.add(x.program);programOwners.set(x.program,x.owner);}
 for(const [origin,doc] of [['saved',legacy],['new',current]])for(const x of doc?.rows||[]){if(blocked.has(x.program)||programOwners.get(x.program)!==x.owner||origin==='saved'&&x.lastAt>=cutoff||origin==='new'&&x.firstAt<cutoff||!count(x.points)||!Number.isSafeInteger(x.intervals)||x.intervals<1||!time(x.firstAt)||!time(x.lastAt)||x.firstAt>=x.lastAt||x.firstAt<b.from||x.lastAt>=b.to||x.lastAt>now)continue;const o=out.get(x.owner)||{owner:x.owner,name:x.owner,points:0,intervals:0,programs:new Set(),firstAt:x.firstAt,lastAt:x.lastAt};o.points+=x.points;o.intervals+=x.intervals;o.programs.add(x.program);o.firstAt=Math.min(o.firstAt,x.firstAt);if(x.lastAt>=o.lastAt){o.lastAt=x.lastAt;o.name=nameOf(x.name,o.name);}out.set(x.owner,o);}
 const rows=[...out.values()].filter(r=>count(r.points)&&count(r.intervals)).map(({programs,...r})=>({...r,programCount:programs.size}));const summary=ranked(rows,'points',page);
 return {status:rows.length?'ok':'waiting',...ready(b,now,'nico-annual-observed-ad-increase'),cutoff,sourceReady:current!==null,...summary,totalPoints:rows.length?rows.reduce((n,r)=>n+r.points,0):null,firstAt:rows.length?Math.min(...rows.map(r=>r.firstAt)):null,lastAt:rows.length?Math.max(...rows.map(r=>r.lastAt)):null,insufficient:(legacy?.insufficient||0)+(current?.insufficient||0),conflicts:(legacy?.conflicts||0)+(current?.conflicts||0)+blocked.size};
}
// Read archived daily official follower snapshots. The daily history records
// contain verified numeric IDs and actual lastAt/lastValue. No new profile
// lookups; a row can be historical/stale, not an official current count.
function readFollowerYearArchive(db,platform,year,now=Date.now(),mode='increase',page=1){
 const b=yearBounds(year,now),pg=pageArgs(page);if(!b||!pg||!['nico','kick'].includes(platform)||!['increase','latest'].includes(mode))return {status:'error',rows:[]};const scope='annual-observed-follower-'+mode;
 if(!db?.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='archive_records'").get())return {status:'waiting',...ready(b,now,scope),sourceReady:false,rows:[],page,total:null,nextPage:null};
 const prefix='creator-daily-293:'+platform+':',base=[prefix,prefix+'\uffff',platform,b.from,b.to,now];
 const cte=`WITH raw AS (SELECT k,json_extract(v,'$.creator') AS id,json_extract(v,'$.platform') AS platform,json_extract(v,'$.date') AS date,json_extract(v,'$.ranks.followers.lastAt') AS at,json_extract(v,'$.ranks.followers.lastValue') AS value,json_extract(v,'$.name') AS name FROM archive_records WHERE k>=? AND k<? AND json_valid(v)), valid AS (SELECT * FROM raw WHERE platform=? AND k='creator-daily-293:'||platform||':'||id||':'||date AND length(id) BETWEEN 2 AND 16 AND substr(id,1,1)='u' AND substr(id,2,1) GLOB '[1-9]' AND substr(id,2) NOT GLOB '*[^0-9]*' AND typeof(at)='integer' AND at>=? AND at<? AND at<=? AND typeof(value)='integer' AND value>=0 AND value<=9007199254740991 AND strftime('%Y-%m-%d',at/1000,'unixepoch','+9 hours')=date), unique_points AS (SELECT id,at,MIN(date) AS date,MIN(value) AS value,MAX(name) AS name FROM valid GROUP BY id,at HAVING MIN(value)=MAX(value)), grouped AS (SELECT id,MIN(at) AS firstAt,MAX(at) AS lastAt,COUNT(DISTINCT date) AS days FROM unique_points GROUP BY id), joined AS (SELECT g.id,g.firstAt,g.lastAt,g.days,a.value AS firstValue,z.value AS lastValue,z.name,z.value-a.value AS change FROM grouped g JOIN unique_points a ON a.id=g.id AND a.at=g.firstAt JOIN unique_points z ON z.id=g.id AND z.at=g.lastAt), ranked AS (SELECT *,RANK() OVER(ORDER BY ${mode==='increase'?'change':'lastValue'} DESC) AS rank FROM joined ${mode==='increase'?'WHERE days>=2':''})`;
 const total=db.prepare(cte+' SELECT COUNT(*) AS n FROM ranked').get(...base).n;
 const rows=db.prepare(cte+' SELECT * FROM ranked ORDER BY rank,id LIMIT ? OFFSET ?').all(...base,pg.limit,pg.offset).map(r=>({...r,name:nameOf(r.name,r.id)}));
 return {status:total?'ok':'waiting',...ready(b,now,scope),platform,sourceReady:true,page,total:total||null,nextPage:pg.offset+pg.limit<total?page+1:null,rows};
}
module.exports={yearBounds,historicalAdIntervals,readHistoricalAdArchive,createAnnualAdStore,annualAdRanking,readFollowerYearArchive};
