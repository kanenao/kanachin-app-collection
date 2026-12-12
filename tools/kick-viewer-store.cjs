'use strict';
// Bounded observation store for official Kick snapshots. No polling or rank changes.
const {summarizeViewerSamples}=require('./kick-viewer-summary.cjs');
const MAX_STREAMS=200,MAX_POINTS=10000,TTL=72*3600000;
const validId=v=>typeof v==='string'&&/^[a-z0-9_-]{1,40}$/.test(v);
const time=v=>typeof v==='number'?v:typeof v==='string'?Date.parse(v):NaN;
function identity(row){
 const start=time(row?.startedAt),slug=row?.id,id=String(row?.kickBroadcasterId??''),stream=String(row?.kickStreamId??'');
 if(!validId(slug)||!Number.isFinite(start)||!/^[1-9]\d{0,14}$/.test(id)||!/^(?:[1-9]\d{0,19}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(stream))return null;
 return {key:id+'@'+start+'@'+stream.toLowerCase(),start};
}
function createViewerStore(){
 const streams=new Map();
 function prune(now){
  for(const [key,v] of streams)if(now-v.points.at(-1).at>TTL)streams.delete(key);
  const sorted=[...streams].sort((a,b)=>a[1].points.at(-1).at-b[1].points.at(-1).at);
  while(sorted.length>MAX_STREAMS)streams.delete(sorted.shift()[0]);
 }
 function ingest(snapshot,now=Date.now()){
  const at=time(snapshot?.at);
  if(snapshot?.source!=='Kick公式API'||snapshot?.stale!==false||!Number.isFinite(now)||!Number.isFinite(at)||at>now||now-at>90000||!Array.isArray(snapshot.rows)||snapshot.rows.length>100)return 0;
  const seen=new Set(),duplicate=new Set();
  for(const row of snapshot.rows){const i=identity(row);if(i){if(seen.has(i.key))duplicate.add(i.key);seen.add(i.key);}}
  let added=0;
  for(const row of snapshot.rows){
   const i=identity(row);if(!i||duplicate.has(i.key)||i.start>at||!Number.isSafeInteger(row.viewers)||row.viewers<0)continue;
   let entry=streams.get(i.key);
   if(entry&&at<=entry.points.at(-1).at)continue;
   if(!entry){entry={startedAt:i.start,points:[]};streams.set(i.key,entry);}
   entry.points.push({streamKey:i.key,startedAt:i.start,at,viewers:row.viewers,official:true,stale:false});
   if(entry.points.length>MAX_POINTS)entry.points.shift();
   added++;
  }
  prune(now);return added;
 }
 function summary(row,now=Date.now()){
  const i=identity(row),entry=i&&streams.get(i.key);
  if(!entry||!Number.isFinite(now)||now-entry.points.at(-1).at>TTL)return null;
  return summarizeViewerSamples({streamKey:i.key,startedAt:i.start,samples:entry.points,now});
 }
 function dump(){return {schema:1,streams:[...streams].map(([key,v])=>({key,startedAt:v.startedAt,points:v.points.map(p=>({at:p.at,viewers:p.viewers}))}))};}
 function restore(data,now=Date.now()){
  if(!Number.isFinite(now)||data?.schema!==1||!Array.isArray(data.streams)||data.streams.length>MAX_STREAMS)return false;
  const next=new Map();
  for(const v of data.streams){
   if(!v||typeof v.key!=='string'||v.key.length>150||!Number.isFinite(v.startedAt)||v.startedAt>now||!Array.isArray(v.points)||!v.points.length||v.points.length>MAX_POINTS||next.has(v.key))return false;
   const [id,start,stream,...rest]=v.key.split('@');
   if(rest.length||!/^[1-9]\d{0,14}$/.test(id)||String(v.startedAt)!==start||!/^(?:[1-9]\d{0,19}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(stream))return false;
   let prev=-Infinity;const points=[];
   for(const p of v.points){if(!p||!Number.isFinite(p.at)||p.at<v.startedAt||p.at<=prev||p.at>now||!Number.isSafeInteger(p.viewers)||p.viewers<0)return false;prev=p.at;points.push({streamKey:v.key,startedAt:v.startedAt,at:p.at,viewers:p.viewers,official:true,stale:false});}
   next.set(v.key,{startedAt:v.startedAt,points});
  }
  streams.clear();for(const [k,v] of next)streams.set(k,v);prune(now);return true;
 }
 return {ingest,summary,dump,restore};
}
module.exports={createViewerStore};
