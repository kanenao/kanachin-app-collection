'use strict';
const {yearBounds}=require('./annual-ad-followers-next.cjs');
const safe=x=>Number.isSafeInteger(x)&&x>=0;
const clean=(x,fallback)=>typeof x==='string'&&x.trim()?x.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,150):fallback;
// Existing saved, deduplicated gift receipts only; no program recorder, VOD,
// comment archive or program start-year substitution. Caller injects the
// immutable base's withNicoReceipts339 through the future candidate builder.
function readNicoProgramGiftYear(dir,year,now,withNicoReceipts,page=1){
 const b=yearBounds(year,now);if(!b||!Number.isSafeInteger(page)||page<1||page>10000)return {status:'error',rows:[]};
 return withNicoReceipts(dir,(db,cte)=>{
  const owner="CASE WHEN length(creator) BETWEEN 2 AND 16 AND substr(creator,1,1) IN ('u','c') AND substr(creator,2,1) GLOB '[1-9]' AND substr(creator,2) NOT GLOB '*[^0-9]*' THEN creator END";
  // Receipt collisions crossing Jan 1 must be detected before year filtering.
  const exact=cte+`, exact AS (SELECT receipt,MIN(at) AS firstAt,MAX(at) AS lastAt,MIN(points) AS points,MAX(points) AS maxPoints,MIN(programId) AS program,MAX(programId) AS maxProgram,MIN(${owner}) AS owner,MAX(${owner}) AS maxOwner,MAX(CASE WHEN (${owner}) IS NOT NULL THEN creatorHint END) AS creatorHint,MAX(titleHint) AS titleHint FROM valid GROUP BY receipt), checked AS (SELECT *,CASE WHEN firstAt<>lastAt OR points<>maxPoints OR program<>maxProgram OR owner<>maxOwner THEN 1 ELSE 0 END AS conflict FROM exact) SELECT * FROM checked WHERE firstAt<? AND lastAt>=?`;
  db.exec('PRAGMA temp_store=MEMORY');db.prepare('CREATE TEMP TABLE annual_program_gifts_next AS '+exact).run(now,b.to,b.from);
  const summary=db.prepare('SELECT COUNT(*) AS receiptCount,SUM(points) AS totalPoints,COUNT(DISTINCT program) AS programCount,MIN(firstAt) AS firstAt,MAX(lastAt) AS lastAt FROM annual_program_gifts_next WHERE conflict=0').get();
  const conflictReceipts=db.prepare('SELECT COUNT(*) AS n FROM annual_program_gifts_next WHERE conflict=1').get().n;
  const g=`WITH grouped AS (SELECT program,CASE WHEN COUNT(DISTINCT owner)=1 THEN MAX(owner) END AS owner,COUNT(*) AS receiptCount,SUM(points) AS points,MIN(firstAt) AS firstAt,MAX(lastAt) AS lastAt,MAX(CASE WHEN owner IS NOT NULL THEN creatorHint END) AS creatorHint,MAX(titleHint) AS titleHint FROM annual_program_gifts_next WHERE conflict=0 GROUP BY program), ranked AS (SELECT *,RANK() OVER(ORDER BY points DESC) AS rank FROM grouped) SELECT r.*,CASE WHEN json_valid(p.v) THEN json_extract(p.v,'$.title') END AS savedTitle,CASE WHEN json_valid(p.v) THEN json_extract(p.v,'$.name') END AS savedCreator,CASE WHEN json_valid(p.v) THEN json_extract(p.v,'$.startedAt') END AS startedAt FROM ranked r LEFT JOIN archive_records p ON p.k='creator-record-292:nico:'||r.owner||':'||printf('%015d',CAST(substr(r.program,3) AS INTEGER)) ORDER BY rank,program LIMIT 100 OFFSET ?`;
  const rows=db.prepare(g).all((page-1)*100).filter(r=>safe(r.points)&&safe(r.receiptCount)&&safe(r.rank)).map(r=>{const startedAt=Number.isSafeInteger(r.startedAt)&&r.startedAt>0&&r.startedAt<=r.firstAt?r.startedAt:null;return {program:r.program,owner:r.owner||null,name:r.owner?clean(r.savedCreator||r.creatorHint,r.owner):null,title:clean(r.savedTitle||r.titleHint,'番組名未取得'),points:r.points,receiptCount:r.receiptCount,rank:r.rank,firstAt:r.firstAt,lastAt:r.lastAt,startedAt,crossYearStart:startedAt===null?null:startedAt<b.from};});
  return {status:summary.receiptCount?'ok':'waiting',scope:'nico-annual-program-gift-receipts',...b,checkedAt:now,partial:true,rows,page,nextPage:page*100<summary.programCount?page+1:null,receiptCount:summary.receiptCount||null,totalPoints:summary.totalPoints,programCount:summary.programCount||null,firstAt:summary.firstAt,lastAt:summary.lastAt,conflictReceipts};
 });
}
module.exports={readNicoProgramGiftYear};
