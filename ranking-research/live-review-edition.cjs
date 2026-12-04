'use strict';
// Explicitly selected one-stream analysis per invocation, private review output only.
const {buildBulletinFeed}=require('./live-bulletins.cjs');
const {prepare,validate}=require('./local-ai-summary.cjs');
const idOk=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
async function buildReviewEdition({observations,transcripts,selection},{analyze,clock=Date.now}={}){
 if(!Array.isArray(observations)||observations.length>1000||!Array.isArray(transcripts)||transcripts.length>1000||!['kick','niconico'].includes(selection?.platform)||!idOk(selection.channelId)||typeof analyze!=='function')throw Error('invalid edition input');
 const now=clock(),feed=buildBulletinFeed(observations,{now,limit:50});
 const sameChannel=x=>x?.platform===selection.platform&&x.channelId===selection.channelId;
 // Latest observation is authoritative for the selected channel. Equal-time ambiguity fails closed.
 const candidates=observations.filter(p=>sameChannel(p?.current)).sort((a,b)=>b.current.at-a.current.at);
 const latest=candidates[0],current=latest?.current;
 let analysisStatus='not-eligible',analysis=null;
 if(latest?.editorialAllowed===true&&candidates.filter(p=>p.current.at===current.at).length===1){
  const matches=transcripts.filter(s=>sameChannel(s)&&s.streamId===current.streamId&&s.startedAt===current.startedAt&&s.observedAt===current.at);
  const x=matches.length===1?prepare(matches[0],now):null;
  if(x){
   // No transcript contents in output. The worker must verify source consent before input construction.
   try{
    const result=await analyze(matches[0]),finished=clock();
    const verified=result?.status==='review-required'&&result.publicationStatus==='review-required'&&result.platform===x.platform&&result.channelId===x.channelId&&result.streamId===x.streamId&&result.startedAt===x.startedAt&&result.observedAt===x.observedAt&&Number.isSafeInteger(result.generatedAt)&&result.generatedAt>=x.observedAt&&result.generatedAt<=finished&&finished-x.observedAt<=180000&&Array.isArray(result.evidence)?validate({summary:result.summary,category:result.category,evidenceIds:result.evidence.map(z=>z?.id)},x.segments):null;
    if(verified){analysisStatus='review-required';analysis={...verified,platform:x.platform,channelId:x.channelId,streamId:x.streamId,startedAt:x.startedAt,observedAt:x.observedAt,generatedAt:result.generatedAt,generation:'local-ollama',publicationStatus:'review-required'};}
    else analysisStatus='analysis-unavailable';
   }catch{analysisStatus='analysis-unavailable';}
  }else analysisStatus='transcript-unavailable';
 }
 const finished=clock();
 const items=feed.items.filter(r=>finished-r.observedAt<=180000&&finished>=r.observedAt).map(r=>analysis&&r.platform===analysis.platform&&r.channelId===analysis.channelId&&r.streamId===analysis.streamId&&r.startedAt===analysis.startedAt&&r.observedAt===analysis.observedAt?{...r,contentSummary:analysis.summary,summaryStatus:'review-required',analysis}:r);
 if(analysis&&finished-analysis.observedAt>180000){analysis=null;analysisStatus='analysis-unavailable';}
 return {schema:1,kind:'private-live-review-edition',generatedAt:finished,publicationStatus:'review-required',selection:{platform:selection.platform,channelId:selection.channelId},analysisStatus,analysis,items};
}
module.exports={buildReviewEdition};
