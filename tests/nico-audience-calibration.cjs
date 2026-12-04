'use strict';
// Offline supervised calibration prototype. Never consumes estimated viewer counts as labels.
// Input: one independently verified count per broadcast/time, and cumulative arrival intervals
// expressed in seconds before that count. Caller must verify provenance independently.
function predict(sample,tau){
 return Math.round(sample.cohorts.reduce((sum,c)=>{
  const span=c.old-c.young;
  const p=span===0?Math.exp(-c.young/tau):Math.exp(-c.young/tau)*(-Math.expm1(-span/tau))*tau/span;
  return sum+c.count*p;
 },0));
}
function valid(s){
 return s&&typeof s.broadcast==='string'&&s.broadcast.length>0&&Number.isFinite(s.at)&&
 s.source==='verified-concurrent-count'&&Number.isSafeInteger(s.label)&&s.label>=0&&
 Array.isArray(s.cohorts)&&s.cohorts.length>0&&s.cohorts.length<=120&&s.cohorts.every(c=>c&&
 Number.isSafeInteger(c.count)&&c.count>=0&&Number.isFinite(c.young)&&Number.isFinite(c.old)&&c.young>=0&&c.old>=c.young)&&
 s.label<=s.cohorts.reduce((n,c)=>n+c.count,0);
}
function calibrate(samples){
 if(!Array.isArray(samples)||samples.length>10000)return {status:'invalid'};
 const rows=samples.filter(valid),keys=new Set(),groups=new Map();
 for(const s of rows){
  const k=JSON.stringify([s.broadcast,s.at]);
  if(keys.has(k))return {status:'duplicate-label'};
  keys.add(k);
  if(!groups.has(s.broadcast))groups.set(s.broadcast,[]);
  groups.get(s.broadcast).push(s);
 }
 if(groups.size<10||rows.length<30)return {status:'insufficient-labels',samples:rows.length,broadcasts:groups.size};
 const ordered=[...groups.values()].sort((a,b)=>Math.max(...a.map(s=>s.at))-Math.max(...b.map(s=>s.at)));
 const cut=Math.floor(ordered.length*.7),train=ordered.slice(0,cut).flat(),holdout=ordered.slice(cut).flat();
 const threshold=Math.min(...holdout.map(s=>s.at));
 const earlier=train.filter(s=>s.at<threshold);
 if(earlier.length<20||holdout.length<9||new Set(earlier.map(s=>s.broadcast)).size<7)return {status:'insufficient-separated-labels'};
 const mae=(rows,tau)=>rows.reduce((sum,s)=>sum+Math.abs(predict(s,tau)-s.label),0)/rows.length;
 const candidates=[120,180,240,300,360,480,600,900,1200];
 const tau=candidates.reduce((best,x)=>mae(earlier,x)<mae(earlier,best)?x:best,300);
 const baselineMae=mae(holdout,300),holdoutMae=mae(holdout,tau);
 return {status:baselineMae>0&&holdoutMae<=baselineMae*.95?'candidate':'no-improvement',tauSeconds:tau,baselineMae,holdoutMae,trainSamples:earlier.length,holdoutSamples:holdout.length,trainBroadcasts:new Set(earlier.map(s=>s.broadcast)).size,holdoutBroadcasts:new Set(holdout.map(s=>s.broadcast)).size};
}
module.exports={predict,calibrate};
