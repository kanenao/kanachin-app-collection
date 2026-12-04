'use strict';
// Single-worker, bounded, private review cache. Never publishes or fetches audio itself.
const {analyzeAudioEdition,toTranscript}=require('./audio-edition.cjs');
const {buildBulletinFeed}=require('./live-bulletins.cjs');
const {liveEvidence}=require('./live-evidence.cjs');
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
const key=x=>x.platform+':'+x.channelId;
const signature=x=>JSON.stringify([x.platform,x.channelId,x.streamId,x.startedAt,x.at??x.observedAt]);
function createReviewQueue({transcribe,analyze,clock=Date.now,interval=30000,maxAccounts=100}={}){
 if(typeof transcribe!=='function'||typeof analyze!=='function'||!Number.isSafeInteger(interval)||interval<30000||!Number.isSafeInteger(maxAccounts)||maxAccounts<1||maxAccounts>100)throw Error('invalid queue options');
 let revisions=new Map(),revision=0,current=new Map(),clips=new Map(),observations=[],cache=new Map(),attempts=new Map(),busy=false,nextAt=0;
 const stats={completed:0,unavailable:0,discarded:0};
 function sync(input){
  if(!Array.isArray(input?.observations)||input.observations.length>1000||!Array.isArray(input.clips)||input.clips.length>1000)throw Error('invalid queue snapshot');
  const now=clock(),latest=new Map(),duplicate=new Set();
  for(const p of input.observations){
   const c=p?.current;if(!c||!['niconico','kick'].includes(c.platform)||!id(c.channelId))continue;
   const k=key(c),old=latest.get(k);
   if(!Number.isSafeInteger(c.at)||c.at<0||c.at>now){duplicate.add(k);continue;}
   if(!old||old.current.at<c.at){latest.set(k,p);continue;}
   if(old.current.at===c.at)duplicate.add(k);
  }
  const next=new Map(),nextClips=new Map();
  const ordered=[...latest].sort((a,b)=>a[0].localeCompare(b[0]));
  for(const [k,p] of ordered){
   if(duplicate.has(k)||p.editorialAllowed!==true)continue;
   try{if(liveEvidence(p.current,p.previous,now).status!=='ok')continue;}catch{continue;}
   const matches=input.clips.filter(c=>c&&c.platform===p.current.platform&&c.channelId===p.current.channelId&&signature(c)===signature(p.current));
   if(matches.length!==1)continue;
   const c=matches[0];
   if(!toTranscript(p,c,{schema:1,durationMs:c.captureEnd-c.captureStart,segments:[{id:'preflight',startMs:0,endMs:1,text:'check'}]},now))continue;
   if(typeof c.audioPath!=='string'||!c.audioPath||c.audioPath.length>4096)continue;
   if(next.size>=maxAccounts)break;
   next.set(k,p);nextClips.set(k,{...c});
  }
  // Remove all old results on withdrawal, replacement, missing clip or changed audio.
  for(const [k,a] of cache)if(!next.has(k)||signature(next.get(k).current)!==signature(a)||JSON.stringify(nextClips.get(k))!==JSON.stringify(clips.get(k)))cache.delete(k);
  for(const k of attempts.keys())if(!next.has(k))attempts.delete(k);
  const nextRevisions=new Map();
  for(const [k,p] of next){const old=current.get(k),same=old&&signature(old.current)===signature(p.current)&&JSON.stringify(clips.get(k))===JSON.stringify(nextClips.get(k));nextRevisions.set(k,same?revisions.get(k):++revision);if(!same)attempts.delete(k);}
  revisions=nextRevisions;current=next;clips=nextClips;observations=input.observations.filter(p=>p?.current&&!duplicate.has(key(p.current)));
 }
 async function tick(){
  const now=clock();if(busy||now<nextAt)return {status:'busy-or-paced'};
  const eligible=[...current].filter(([k,p])=>now-p.current.at<=180000&&!cache.has(k)&&attempts.get(k)?.signature!==signature(p.current)).sort((a,b)=>(attempts.get(a[0])?.at??-1)-(attempts.get(b[0])?.at??-1)||a[0].localeCompare(b[0]));
  if(!eligible.length)return {status:'idle'};
  const [k,p]=eligible[0],clip=clips.get(k),sig=signature(p.current),clipSig=JSON.stringify(clip),rev=revisions.get(k);
  busy=true;attempts.set(k,{signature:sig,at:now});
  try{
   const edition=await analyzeAudioEdition({observations:[p],clip,selection:{platform:p.current.platform,channelId:p.current.channelId}},{transcribe,analyze,clock});
   const latest=current.get(k);
   if(!latest||revisions.get(k)!==rev||signature(latest.current)!==sig||JSON.stringify(clips.get(k))!==clipSig||clock()-p.current.at>180000){stats.discarded++;return {status:'discarded'};}
   if(!edition.analysis){stats.unavailable++;return {status:'unavailable'};}
   cache.set(k,edition.analysis);stats.completed++;return {status:'review-required'};
  }catch{stats.unavailable++;return {status:'unavailable'};}
  finally{busy=false;nextAt=clock()+interval;}
 }
 function snapshot(){
  const now=clock(),analyses=[...cache.values()].filter(a=>now>=a.observedAt&&now-a.observedAt<=180000);
  const byKey=new Map(analyses.map(a=>[key(a),a]));
  const feed=buildBulletinFeed(observations,{now,limit:50});
  const items=feed.items.map(r=>{const a=byKey.get(key(r));return a&&signature(a)===signature(r)?{...r,analysis:a,contentSummary:a.summary,summaryStatus:'review-required'}:r;});
  return {schema:1,kind:'private-review-queue',publicationStatus:'review-required',generatedAt:now,analyses,items,monitor:{busy,eligible:current.size,cached:analyses.length,nextAt,...stats}};
 }
 return {sync,tick,snapshot};
}
module.exports={createReviewQueue};
