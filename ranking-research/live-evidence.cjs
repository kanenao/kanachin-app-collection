'use strict';
// Experimental deterministic evidence and attention score. Not a language model.
// Inputs must be normalized by a trusted collector; no arbitrary provider field inference.
const MIN=60000, MAX_AGE=3*MIN, MIN_SPAN=MIN, MAX_SPAN=15*MIN;
const validNumber=v=>Number.isSafeInteger(v)&&v>=0;
const idOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
const validPlatform=v=>v==='niconico'||v==='kick';
const cleanTitle=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim().slice(0,240):null;
function liveEvidence(current,previous,now=Date.now()){
 if(!current||!validPlatform(current.platform)||!idOk(current.channelId)||!idOk(current.streamId)||!validNumber(current.startedAt)||!validNumber(current.at)||current.at<current.startedAt||current.at>now)throw Error('invalid live observation');
 const {platform,channelId,streamId,startedAt,at}=current;
 const stale=now-at>MAX_AGE;
 const compatible=previous&&previous.platform===platform&&previous.channelId===channelId&&previous.streamId===streamId&&previous.startedAt===startedAt&&validNumber(previous.at)&&previous.at>=startedAt&&at-previous.at>=MIN_SPAN&&at-previous.at<=MAX_SPAN;
 function rate(key){
  if(stale||!compatible||!validNumber(current[key])||!validNumber(previous[key])||current[key]<previous[key])return null;
  return {value:(current[key]-previous[key])*MIN/(at-previous.at),delta:current[key]-previous[key],from:previous.at,to:at};
 }
 function level(key){const t=current[key+'At']===undefined?at:current[key+'At'];return !stale&&validNumber(current[key])&&validNumber(t)&&t>=startedAt&&t<=at&&now-t<=MAX_AGE?{value:current[key],at:t}:null;}
 const sample=(key,obj)=>obj?.[key+'At']===undefined?obj?.at:obj[key+'At'];
 function timedRate(key){
  if(current[key+'At']===undefined&&previous?.[key+'At']===undefined)return rate(key);
  const to=sample(key,current),from=sample(key,previous);
  if(stale||!compatible||!validNumber(to)||!validNumber(from)||from<startedAt||to>at||now-to>MAX_AGE||to-from<MIN_SPAN||to-from>MAX_SPAN||!validNumber(current[key])||!validNumber(previous[key])||current[key]<previous[key])return null;
  return {value:(current[key]-previous[key])*MIN/(to-from),delta:current[key]-previous[key],from,to};
 }
 const win=current.chatWindowSeconds,chatAt=current.chatWindowAt;
 const direct=platform==='kick'&&current.chatWindowComplete===true&&[5,10,15,30,60].includes(win)&&validNumber(current.chatWindowCount)&&validNumber(chatAt)&&chatAt<=at&&now-chatAt<=45000&&chatAt-win*1000>=startedAt;
 const comments=direct&&!stale?{value:current.chatWindowCount*60/win,delta:current.chatWindowCount,from:chatAt-win*1000,to:chatAt}:timedRate('commentTotal');
 const audience=platform==='kick'?level('concurrentViewers'):timedRate('visitorTotal');
 // Only use platform-specific, documented active metrics; never compare the two services.
 const activeDefinition=platform==='kick'?'chat-unique-10m':'nico-estimated-active';
 const active=current.activeDefinition===activeDefinition?level('activeCount'):null;
 return {schema:1,platform,channelId,streamId,startedAt,observedAt:at,status:stale?'stale':'ok',
  title:cleanTitle(current.title),titleStatus:'reported-title-only',
  facts:{commentsPerMinute:comments,audience,audienceKind:platform==='kick'?'concurrent-viewers':'visitor-increase-per-minute',active,activeDefinition},
  limitations:['Title is not verified stream content.','Metrics do not establish causes.','No cross-platform comparison.']};
}
const WEIGHTS=Object.freeze({commentsPerMinute:0.4,audience:0.35,active:0.25});
function rankAttention(observations,platform){
 if(!validPlatform(platform)||!Array.isArray(observations)||observations.length>1000)throw Error('invalid attention inputs');
 const latest=new Map();
 for(const e of observations){
  if(e?.platform!==platform||!idOk(e.channelId)||!validNumber(e.observedAt))continue;
  const prev=latest.get(e.channelId);if(!prev||e.observedAt>prev.observedAt)latest.set(e.channelId,e);
 }
 const complete=e=>e.status==='ok'&&Object.keys(WEIGHTS).every(k=>typeof e.facts?.[k]?.value==='number'&&Number.isFinite(e.facts[k].value)&&e.facts[k].value>=0);
 const candidates=[...latest.values()].filter(complete);
 // Require three comparable observations. Missing inputs do not become zero or get an inflated score.
 if(candidates.length<3)return {method:'platform-percentile-v1',platform,status:'insufficient',eligible:candidates.length,observed:latest.size,rows:[]};
 function percentile(key,value){
  let lower=0,equal=0;for(const e of candidates){const v=e.facts[key].value;if(v<value)lower++;else if(v===value)equal++;}
  return 100*(lower+(equal-1)/2)/(candidates.length-1);
 }
 const rows=candidates.map(e=>{
  const components=Object.fromEntries(Object.keys(WEIGHTS).map(k=>[k,percentile(k,e.facts[k].value)]));
  const score=Math.round(Object.entries(WEIGHTS).reduce((n,[k,w])=>n+components[k]*w,0)*10)/10;
  return {channelId:e.channelId,streamId:e.streamId,observedAt:e.observedAt,score,components,evidence:e};
 }).sort((a,b)=>b.score-a.score||(a.channelId<b.channelId?-1:a.channelId>b.channelId?1:0));
 let rank=0;rows.forEach((r,i)=>{if(i===0||r.score!==rows[i-1].score)rank=i+1;r.rank=rank;});
 return {method:'platform-percentile-v1',platform,status:'ok',eligible:rows.length,observed:latest.size,rows};
}
module.exports={liveEvidence,rankAttention};
