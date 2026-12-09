'use strict';
// Read-only adapter for already collected LIVE Ranking Server snapshots.
const {evidence}=require('./live-ai-analysis.cjs');
const stamp=v=>typeof v==='number'?v:typeof v==='string'?Date.parse(v):NaN;
const count=v=>Number.isSafeInteger(v)&&v>=0;
// Optional trusted local collector input. Only pre-sanitized comment summaries,
// never raw chat, user identities, or arbitrary URLs.
function attachCommentEvidence(inputs,doc,now=Date.now()){
 if(doc?.schema!==1||doc.source!=='local-public-comment-summary'||!Number.isSafeInteger(doc.generatedAt)||doc.generatedAt>now||now-doc.generatedAt>90000||!Array.isArray(doc.rows)||doc.rows.length>150)return inputs;
 const matches=new Map(),duplicates=new Set();
 for(const row of doc.rows){
  if(!row||!['nico','kick'].includes(row.platform)||typeof row.id!=='string'||!Number.isSafeInteger(row.startedAt))continue;
  const key=row.platform+'|'+row.id+'|'+row.startedAt;
  if(matches.has(key))duplicates.add(key);else matches.set(key,row);
 }
 return inputs.map(input=>{
  const key=input.platform+'|'+input.id+'|'+input.startedAt,row=matches.get(key);
  if(!row||duplicates.has(key)||row.public!==true||row.permitted!==true||row.sanitized!==true||!Number.isSafeInteger(row.observedAt)||row.observedAt<input.startedAt||row.observedAt>doc.generatedAt||row.observedAt>input.observedAt||input.observedAt-row.observedAt>90000||now-row.observedAt>90000)return input;
  const summary=row.summary;
  if(typeof summary!=='string'||!summary.trim()||summary.length>900||/[\\u0000-\\u001f\\u007f<>]/u.test(summary)||/https?:|www\\.|[\\w.+-]+@[\\w.-]+\\.[a-z]{2,}/i.test(summary))return input;
  const enriched={...input,excerptOptIn:true,contentExcerpt:'視聴者コメントの要約（配信内容の事実確認ではない）：'+summary.trim(),excerptKind:'public-comment-summary'};
  return evidence(enriched,now)?enriched:input;
 });
}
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
module.exports={createHomeEvidenceAdapter,attachCommentEvidence};
