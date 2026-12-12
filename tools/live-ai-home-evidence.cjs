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
  if(typeof summary!=='string'||!summary.trim()||summary.length>900||/[\u0000-\u001f\u007f<>]/u.test(summary)||/https?:|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(summary))return input;
  const enriched={...input,excerptOptIn:true,contentExcerpt:'視聴者コメントの要約（配信内容の事実確認ではない）：'+summary.trim(),excerptKind:'public-comment-summary'};
  return evidence(enriched,now)?enriched:input;
 });
}
function kickViewerMetrics(row,observedAt,now){
 const a=row?.viewerAssessment,base=row?.viewers,at=a?.observedAt,session=stamp(row?.startedAt),allowed=new Set(['viewer-change','chat-activity','active-users','raid-signal','channel-history']),ev=Array.isArray(a?.evidence)?a.evidence:[];
 if(a?.schema!==1||a.source!=='kanachin-ai'||a.status!=='estimated'||!Number.isSafeInteger(session)||!Number.isSafeInteger(a.startedAt)||a.startedAt!==session||!count(base)||a.baseViewers!==base||!Number.isSafeInteger(at)||at<=0||at<session||at>now||at>observedAt||now-at>90000||!count(a.suspectedInflated)||a.suspectedInflated>base||!count(a.raidAdjustment)||a.raidAdjustment>base-a.suspectedInflated||!Number.isSafeInteger(a.confidence)||a.confidence<1||a.confidence>100||typeof a.model!=='string'||!/^[a-zA-Z0-9_.:/-]{1,80}$/.test(a.model)||!ev.length||ev.length>8||new Set(ev).size!==ev.length||ev.some(x=>!allowed.has(x)))return null;
 if(a.suspectedInflated>0&&!ev.some(x=>['viewer-change','chat-activity','active-users','channel-history'].includes(x)))return null;
 if(a.raidAdjustment>0&&!ev.includes('raid-signal'))return null;
 return {realViewers:base-a.suspectedInflated,powerViewers:base-a.suspectedInflated-a.raidAdjustment,observedAt:at};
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
    const old=previous.get(e.key),merged={...old};
    // Reject time regressions and contradictory readings of the same observation.
    function observe(k,time,value,deltaName,monotonic=false,source=null){
     const p=old?.[k];if(!Number.isSafeInteger(time)||time<startedAt||time>at||now-time>90000||!count(value))return false;
     if(p&&(time<p.at||time===p.at&&(value!==p.value||(p.source??null)!==source)))return false;
     if(p&&time===p.at){if(deltaName&&p.delta!==undefined)metrics[deltaName]=p.delta;return true;}
     const dt=time-(p?.at??0),record={at:time,value,source};
     if(deltaName&&p&&(p.source??null)===source&&dt>=45000&&dt<=75000&&(!monotonic||value>=p.value)){record.delta=value-p.value;metrics[deltaName]=record.delta;}
     merged[k]=record;return true;
    }
    if(platform==='kick'&&observe('viewers',observedAt,row.viewers,'viewerDelta')){
     metrics.viewers=row.viewers;
     const assessment=kickViewerMetrics(row,observedAt,now);
     if(assessment){metrics.realViewers=assessment.realViewers;metrics.powerViewers=assessment.powerViewers;}
    }
    if(platform==='kick'&&row.chatPartial===false&&row.chatWindowSeconds===30){
     const chatAt=stamp(row.chatSampledAt??row.sampledAt);
     if(Number.isSafeInteger(chatAt)&&chatAt<=observedAt&&chatAt-startedAt>=30000&&now-chatAt<=45000&&observe('commentCount30s',chatAt,row.receivedComments,null))metrics.commentCount30s=row.receivedComments;
    }
    if(platform==='kick'&&row.activePartial===false&&row.activeWindowSeconds===600){
     const activeAt=stamp(row.activeSampledAt);
     // A full ten-minute window must belong to this stream and not extend past the snapshot.
     if(Number.isSafeInteger(activeAt)&&activeAt<=observedAt&&activeAt-startedAt>=600000&&observe('activeUsers',activeAt,row.activeUsers,null))metrics.activeUsers=row.activeUsers;
    }
    if(platform==='nico'){
     if(row.visitorsSource==='公式リアルタイム統計'&&observe('visitors',stamp(row.visitorsAt),row.visitors,null,true))metrics.visitors=row.visitors;
     if(row.commentsSource==='公式リアルタイム統計')observe('comments',stamp(row.commentsAt),row.comments,'commentDelta',true);
     // Only compare dated, same-source official cumulative points in the same stream.
     // Source changes, disabled gifts and missing observations invalidate the baseline.
     for(const [field,delta,allowed] of [['gift','giftDelta',['公式リアルタイム統計','公式ギフト累計API']],['advertising','adDelta',['公式リアルタイム統計']]]){
      const source=row[field+'Source'],time=stamp(row[field+'At']);
      if((field==='gift'&&row.nicoGiftEnabled===false)||!allowed.includes(source)||!Number.isSafeInteger(time)||time>observedAt||!observe(field,time,row[field],delta,true,source)){
       delete merged[field];
      }
     }
    }
    if(evidence(input,now)){inputs.push(input);next.set(e.key,merged);}
   }
  }
  previous=next;lastAt=at;return {inputs,observedAt:at};
 }
 return {convert};
}
module.exports={createHomeEvidenceAdapter,attachCommentEvidence,kickViewerMetrics};
