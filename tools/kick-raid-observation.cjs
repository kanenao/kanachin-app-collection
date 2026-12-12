'use strict';
// Offline analysis of independently verified raid events and official viewer samples.
// Changes in aggregate viewers do not identify which individual viewers arrived or left.
const M=60000;
const validCount=v=>Number.isSafeInteger(v)&&v>=0;
const validKey=v=>typeof v==='string'&&v.length>0&&v.length<=150;
function analyzeRaidObservations({streamKey,startedAt,samples,events,now=Date.now()}={}){
 const insufficient=reason=>({status:'insufficient',reason,groups:[],receivedCount:null,announcedTotal:null});
 if(!validKey(streamKey)||!Number.isFinite(startedAt)||!Number.isFinite(now)||startedAt>now||!Array.isArray(samples)||!Array.isArray(events)||samples.length>20000||events.length>2000)return insufficient('invalid-input');
 const byId=new Map();
 for(const e of events){
  if(!e||e.streamKey!==streamKey||e.verified!==true||e.direction!=='received'||!validKey(e.id)||!validKey(e.sender)||!Number.isFinite(e.at)||e.at<startedAt||e.at>now||!validCount(e.announced)||e.announced===0)return insufficient('unverified-event');
  const prior=byId.get(e.id);
  if(prior&&(prior.at!==e.at||prior.announced!==e.announced||prior.sender!==e.sender))return insufficient('conflicting-event');
  byId.set(e.id,e);
 }
 const ordered=[...byId.values()].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
 const observed=samples.filter(p=>p&&p.streamKey===streamKey&&p.startedAt===startedAt&&p.official===true&&p.stale===false&&p.interrupted!==true&&Number.isFinite(p.at)&&p.at>=startedAt&&p.at<=now&&validCount(p.viewers)).slice().sort((a,b)=>a.at-b.at);
 const times=new Set();
 for(const p of observed){if(times.has(p.at))return insufficient('duplicate-sample');times.add(p.at);}
 const groups=[];
 for(const e of ordered){const g=groups.at(-1);if(g&&e.at-g.lastAt<=3*M){g.events.push(e);g.lastAt=e.at;}else groups.push({firstAt:e.at,lastAt:e.at,events:[e]});}
 function segment(a,b){
  if(!a||!b||b.at<a.at)return false;
  const span=observed.filter(p=>p.at>=a.at&&p.at<=b.at);
  if(samples.some(p=>p&&p.streamKey===streamKey&&Number.isFinite(p.at)&&p.at>=a.at&&p.at<=b.at&&(p.interrupted===true||p.stale!==false||p.official!==true||p.startedAt!==startedAt||!validCount(p.viewers))))return false;
  return span.every((p,i)=>i===0||p.at-span[i-1].at<=90000);
 }
 const percent=(a,b)=>b>0?Math.round(a/b*1000)/10:null;
 const result=groups.map((g,i)=>{
  const announced=g.events.reduce((n,e)=>n+e.announced,0);
  const out={firstAt:g.firstAt,lastAt:g.lastAt,eventIds:g.events.map(e=>e.id),senders:[...new Set(g.events.map(e=>e.sender))],announced,arrivalEstimate:null,arrivalRate:null,departure15:null,departure30:null,status:'insufficient'};
  if(!Number.isSafeInteger(announced)||g.firstAt-startedAt<5*M||g.lastAt-g.firstAt>10*M)return {...out,reason:'startup-or-long-cluster'};
  const baseline=observed.filter(p=>p.at<g.firstAt&&p.at>=g.firstAt-90000).at(-1);
  // Use the first sample at or after two minutes, within 90 seconds.
  const target=g.lastAt+2*M,arrival=observed.find(p=>p.at>=target&&p.at<=target+90000);
  const previous=groups[i-1],next=groups[i+1];
  if(previous&&baseline&&baseline.at<=previous.lastAt+2*M||next&&arrival&&arrival.at>=next.firstAt)return {...out,reason:'overlap'};
  if(!baseline||!arrival||!segment(baseline,arrival))return {...out,reason:'missing-arrival-samples'};
  const increase=Math.max(0,arrival.viewers-baseline.viewers);
  out.arrivalEstimate=increase;out.arrivalRate=percent(increase,announced);out.status='estimated';out.baselineAt=baseline.at;out.arrivalAt=arrival.at;
  for(const mins of [15,30]){
   const endAt=g.lastAt+mins*M;
   const p=observed.find(v=>v.at>=endAt&&v.at<=endAt+90000);
   if(increase===0||!p||next&&p.at>=next.firstAt||!segment(arrival,p))continue;
   const loss=Math.min(increase,Math.max(0,arrival.viewers-p.viewers));
   out['departure'+mins]={estimatedLoss:loss,rate:percent(loss,increase),at:p.at};
  }
  return out;
 });
 const announcedTotal=ordered.reduce((n,e)=>n+e.announced,0);
 if(!Number.isSafeInteger(announcedTotal))return insufficient('count-overflow');
 return {status:'observed-only',receivedCount:ordered.length,announcedTotal,groups:result};
}
module.exports={analyzeRaidObservations};
