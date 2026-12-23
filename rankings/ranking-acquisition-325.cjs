'use strict';
// Independent, local-only scheduler measurements. Counts are actual starts,
// not outbound API calls, and simultaneous jobs' elapsed times may overlap.
const fs=require('node:fs'),path=require('node:path');
const names=['niconico','kick','bridge'];
const dayOf=t=>new Date(t).toISOString().slice(0,10);
const resetAt=d=>Date.parse(d+'T00:00:00Z')+86400000;
const validNumber=v=>Number.isSafeInteger(v)&&v>=0;
function blank(){return {started:0,completed:0,interrupted:0,workMs:0,activeSince:null};}
function validDay(d,day){
 if(!d||d.schema!==1||d.day!==day||!validNumber(d.observedSince)||dayOf(d.observedSince)!==day||!d.jobs||Object.keys(d.jobs).length!==names.length)return false;
 return names.every(n=>{
  const j=d.jobs[n];return j&&['started','completed','interrupted','workMs'].every(k=>validNumber(j[k]))&&
    (j.activeSince===null||validNumber(j.activeSince)&&dayOf(j.activeSince)===day)&&
    j.started===j.completed+j.interrupted+(j.activeSince===null?0:1);
 });
}
function createRankingAcquisition325(base,{clock=Date.now,elapsedClock=clock===Date.now?()=>performance.now():clock}={}){
 const dir=path.join(base,'ranking-acquisition-325'),days=new Map(),active=new Map();
 function persist(item){
  if(item.invalid)return;
  try{
   fs.mkdirSync(dir,{recursive:true});
   const file=path.join(dir,item.state.day+'.json'),tmp=file+'.tmp';
   fs.writeFileSync(tmp,JSON.stringify(item.state),{mode:0o600});fs.renameSync(tmp,file);
   item.saved=true;
  }catch{item.saved=false;}
 }
 function get(day,now){
  let item=days.get(day);if(item)return item;
  const file=path.join(dir,day+'.json');let state;
  try{
   const st=fs.statSync(file);
   if(!st.isFile()||st.size>16384)throw Error('invalid acquisition journal');
   state=JSON.parse(fs.readFileSync(file,'utf8'));
   if(!validDay(state,day))throw Error('invalid acquisition journal');
   item={state,saved:true,invalid:false};
   // An earlier process stopped mid-job. Its start is real, but its duration
   // cannot be reconstructed. Never invent duration or carry it as running.
   let changed=false;
   for(const name of names){const j=state.jobs[name];if(j.activeSince!==null){j.interrupted++;j.activeSince=null;changed=true;}}
   if(changed)persist(item);
  }catch(e){
   if(e?.code!=='ENOENT')item={state:null,saved:false,invalid:true};
   else item={state:{schema:1,day,observedSince:now,jobs:Object.fromEntries(names.map(n=>[n,blank()]))},saved:false,invalid:false};
  }
  days.set(day,item);
  for(const k of days.keys())if(k!==day&&![...active.values()].some(a=>a.day===k))days.delete(k);
  return item;
 }
 function begin(name){
  if(!names.includes(name)||active.has(name))return null;
  const at=clock(),day=dayOf(at),item=get(day,at);
  if(item.invalid)return null;
  const j=item.state.jobs[name];j.started++;j.activeSince=at;
  const ticket={name,day,at,item,elapsedStart:elapsedClock()};active.set(name,ticket);persist(item);return ticket;
 }
 function end(ticket){
  if(!ticket||active.get(ticket.name)!==ticket)return;
  const j=ticket.item.state.jobs[ticket.name],elapsed=Math.round(Math.max(0,elapsedClock()-ticket.elapsedStart));
  j.workMs+=elapsed;j.completed++;j.activeSince=null;active.delete(ticket.name);persist(ticket.item);
 }
 async function run(name,fn,...args){
  let ticket=null;
  try{ticket=begin(name);}catch{} // Never let telemetry prevent a ranking job.
  try{return await fn(...args);}finally{try{end(ticket);}catch{}}
 }
 function view(now=clock()){
  try{
   const day=dayOf(now),item=get(day,now);
   if(item.invalid)return {schema:1,status:'unavailable',reason:'invalid-record',day,checkedAt:now,resetAt:resetAt(day)};
   const jobs=names.map(name=>{const j=item.state.jobs[name],running=j.activeSince!==null,ticket=active.get(name),ongoingMs=running&&ticket?Math.round(Math.max(0,elapsedClock()-ticket.elapsedStart)):0;
     return {name,started:j.started,completed:j.completed,interrupted:j.interrupted,workMs:j.workMs,running,ongoingMs};});
   return {schema:1,status:'ok',day,checkedAt:now,resetAt:resetAt(day),observedSince:item.state.observedSince,
     persistence:item.saved?'saved':jobs.some(j=>j.started)?'memory-only':'waiting',
     reservationMs:null,jobs};
  }catch{return {schema:1,status:'unavailable',reason:'read-failed',checkedAt:now};}
 }
 return {run,view};
}
module.exports={createRankingAcquisition325};
