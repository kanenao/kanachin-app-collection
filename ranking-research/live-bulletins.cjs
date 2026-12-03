'use strict';
// Build factual, review-only bulletin drafts from normalized live observations.
const {liveEvidence,rankAttention}=require('./live-evidence.cjs');
const MIN=60000;
const labels={niconico:'ニコニコ生放送',kick:'Kick'};
function buildBulletinFeed(pairs,{now=Date.now(),limit=10}={}){
 if(!Number.isSafeInteger(now)||now<0||!Array.isArray(pairs)||pairs.length>1000||!Number.isSafeInteger(limit)||limit<1||limit>50)throw Error('invalid bulletin input');
 const latest=new Map();let invalid=0;
 for(const pair of pairs){
  try{
   if(!pair||typeof pair!=='object')throw Error('invalid pair');
   const e=liveEvidence(pair.current,pair.previous,now);
   const key=e.platform+':'+e.channelId,old=latest.get(key);
   // Fail closed when publication eligibility is absent. Newer observations
   // supersede earlier opt-ins, including when eligibility is withdrawn.
   const allowed=pair.editorialAllowed===true;
   if(!old||old.e.observedAt<e.observedAt)latest.set(key,{e,allowed});
   else if(old.e.observedAt===e.observedAt)old.allowed=old.allowed&&allowed&&old.e.streamId===e.streamId;
  }catch{invalid++;}
 }
 const observations=[...latest.values()].filter(x=>x.allowed).map(x=>x.e);
 const groups={};
 const rows=[];
 const round=n=>Math.round(n*10)/10;
 for(const platform of Object.keys(labels)){
  const ranking=rankAttention(observations,platform);
  groups[platform]={status:ranking.status,eligible:ranking.eligible,observed:ranking.observed,scope:'editorially-allowed observed streams only'};
  for(const row of ranking.rows.slice(0,limit)){
   const e=row.evidence,f=e.facts;
   if(now-e.observedAt>3*MIN||e.status!=='ok')continue;
   const metrics=[
    {id:'comments',label:'コメント増加/分',value:round(f.commentsPerMinute.value),unit:'件/分',from:f.commentsPerMinute.from,to:f.commentsPerMinute.to},
    {id:'audience',label:platform==='kick'?'同時視聴者':'来場者増加/分',value:round(f.audience.value),unit:platform==='kick'?'人':'人/分',from:f.audience.from??null,to:f.audience.to??f.audience.at},
    {id:'active',label:platform==='kick'?'直近10分アクティブ':'推定アクティブ',value:f.active.value,unit:'人',from:null,to:f.active.at}
   ];
   rows.push({id:[platform,e.channelId,e.streamId,e.startedAt,e.observedAt].join(':'),platform,channelId:e.channelId,streamId:e.streamId,startedAt:e.startedAt,observedAt:e.observedAt,
    headline:labels[platform]+'｜観測対象の注目度 '+row.rank+'位',
    reportedTitle:e.title,reportedTitleLabel:'番組タイトル（配信内容は未確認）',
    rank:row.rank,score:row.score,eligible:ranking.eligible,metrics,
    body:metrics.map(x=>x.label+' '+x.value+' '+x.unit).join(' ／ ')+'。観測対象内の相対評価です。',
    contentSummary:null,summaryStatus:'not-analyzed',publicationStatus:'review-required',generation:'deterministic-template'});
  }
 }
 return {schema:1,generatedAt:now,groups,invalidObservations:invalid,excludedByEditorialPolicy:latest.size-observations.length,items:rows};
}
module.exports={buildBulletinFeed};
