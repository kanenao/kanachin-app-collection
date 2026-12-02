'use strict';
// Read-only adapter for already collected LIVE Ranking Server snapshots.
const {evidence}=require('./live-ai-analysis.cjs');
const stamp=v=>typeof v==='number'?v:typeof v==='string'?Date.parse(v):NaN;
const count=v=>Number.isSafeInteger(v)&&v>=0;
function createHomeEvidenceAdapter(){
 let previous=new Map(),lastAt=null;
 function convert(snapshot,now=Date.now()){
  const at=stamp(snapshot?.updatedAt);
  if(snapshot?.server!=='LIVE Ranking Server'||!/^hybrid-v\d+\.\d+\.\d+$/.test(snapshot.mode||'')||!['OK','partial'].includes(snapshot.status)||!Number.isFinite(at)||at>now||now-at>90000||lastAt!==null&&at<lastAt)return null;
  const inputs=[],next=new Map();
  for(const [kind,platform,source,limit] of [['niconico','nico','ニコニコ生放送・公式直接取得',100],['kick','kick','Kick公式API',50]]){
   const observedAt=stamp(snapshot[kind+'FetchedAt']),rows=snapshot[kind];
   if(snapshot[kind+'Source']!==source||snapshot[kind+'Stale']!==false||!Number.isFinite(observedAt)||observedAt>at||now-observedAt>90000||!Array.isArray(rows)||rows.length>limit)continue;
   const counts=new Map();for(const row of rows)counts.set(row?.id,(counts.get(row?.id)||0)+1);
   for(const row of rows){
    if(!row||counts.get(row.id)!==1||row.stale===true)continue;
    const startedAt=stamp(row.startedAt),metrics={};
    const input={platform,id:row.id,title:row.title,startedAt,observedAt,stale:false,metrics};
    const e=evidence(input,now);if(!e)continue;
    const old=previous.get(e.key),cur={};
    if(platform==='kick'&&count(row.viewers)){
     metrics.viewers=row.viewers;cur.viewers={at:observedAt,value:row.viewers};
     const p=old?.viewers,dt=observedAt-(p?.at??0);
     if(p&&dt>=45000&&dt<=75000)metrics.viewerDelta=row.viewers-p.value;
    }
    if(platform==='nico'){
     const visitorsAt=stamp(row.visitorsAt);
     if(row.visitorsSource==='公式リアルタイム統計'&&count(row.visitors)&&visitorsAt<=at&&now-visitorsAt<=90000)metrics.visitors=row.visitors;
     const commentAt=stamp(row.commentsAt);
     if(row.commentsSource==='公式リアルタイム統計'&&count(row.comments)&&commentAt<=at&&now-commentAt<=90000){
      cur.comments={at:commentAt,value:row.comments};const p=old?.comments,dt=commentAt-(p?.at??0);
      if(p&&dt>=45000&&dt<=75000&&row.comments>=p.value)metrics.commentDelta=row.comments-p.value;
     }
    }
    // Preserve the last distinct observation through repeated polling; never
    // manufacture a zero delta by reading the same frame twice.
    const merged={};
    for(const k of Object.keys(cur)){const p=old?.[k];if(p&&cur[k].at<p.at)continue;merged[k]=cur[k];if(p&&cur[k].at===p.at&&cur[k].value===p.value&&p.delta!==undefined){const name=k==='viewers'?'viewerDelta':'commentDelta';metrics[name]=p.delta;merged[k].delta=p.delta;}else{const name=k==='viewers'?'viewerDelta':'commentDelta';if(Object.hasOwn(metrics,name))merged[k].delta=metrics[name];}}
    if(evidence(input,now)){inputs.push(input);next.set(e.key,merged);}
   }
  }
  previous=next;lastAt=at;return {inputs,observedAt:at};
 }
 return {convert};
}
module.exports={createHomeEvidenceAdapter};
