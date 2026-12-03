'use strict';
// Provider-independent follower observations. No external I/O or fabricated values.
const HOUR=3600000, DAY=24*HOUR;
const WINDOWS=Object.freeze({day:DAY,week:7*DAY,month:30*DAY});
const SOURCES=new Set(['official-api','official-page']);
function keyOf(platform,id){
 if(!['niconico','kick'].includes(platform)||typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(id))return null;
 return platform+':'+id;
}
function normalize(o,now){
 if(!o||!keyOf(o.platform,o.id)||!SOURCES.has(o.source)||!Number.isSafeInteger(o.count)||o.count<0||!Number.isSafeInteger(o.at)||o.at<0||o.at>now)return null;
 return {platform:o.platform,id:o.id,count:o.count,at:o.at,source:o.source};
}
function createFollowerStore({clock=Date.now,maxAccounts=5000,maxSamples=800,maxAge=32*DAY,interval=HOUR,staleAfter=6*HOUR,tolerance=2*HOUR}={}){
 const accounts=new Map();
 function prune(now){
  for(const [key,list] of accounts){
   const next=list.filter(o=>o.at>=now-maxAge).slice(-maxSamples);
   if(next.length)accounts.set(key,next);else accounts.delete(key);
  }
 }
 function observe(input){
  const now=clock(),o=normalize(input,now);if(!o||o.at<now-maxAge)return false;
  const key=keyOf(o.platform,o.id),list=accounts.get(key)||[],last=list.at(-1);
  if(last&&o.at<=last.at)return false;
  if(!last&&accounts.size>=maxAccounts){prune(now);if(accounts.size>=maxAccounts)return false;}
  // Keep at most one observation per interval, preserving the first sample for history.
  if(last&&o.at-last.at<interval)return false;
  accounts.set(key,[...list,o].filter(p=>p.at>=now-maxAge).slice(-maxSamples));return true;
 }
 function restore(data){
  if(data?.schema!==1||!Array.isArray(data.accounts)||data.accounts.length>maxAccounts)throw Error('invalid follower history');
  const staged=new Map(),now=clock();
  for(const list of data.accounts){
   if(!Array.isArray(list)||!list.length||list.length>maxSamples)throw Error('invalid follower samples');
   let prev=-1,key=null;const valid=[];
   for(const raw of list){
    const o=normalize(raw,now),k=o&&keyOf(o.platform,o.id);
    if(!o||(key&&key!==k)||o.at<=prev)throw Error('invalid follower observation');
    key=k;prev=o.at;if(o.at>=now-maxAge)valid.push(o);
   }
   if(staged.has(key))throw Error('duplicate follower account');
   staged.set(key,valid);
  }
  accounts.clear();for(const [k,v] of staged)if(v.length)accounts.set(k,v);
 }
 function snapshot(){prune(clock());return {schema:1,accounts:[...accounts.values()].map(a=>a.map(o=>({...o})))};}
 function profile(platform,id){
  const now=clock(),key=keyOf(platform,id),list=accounts.get(key)||[],last=list.at(-1);
  if(!last||last.at<now-maxAge)return {platform,id,status:'unavailable',count:null,observedAt:null,changes:{day:null,week:null,month:null}};
  const status=now-last.at>staleAfter?'stale':'ok',changes={};
  for(const [name,ms] of Object.entries(WINDOWS)){
   const target=last.at-ms;
   const base=list.findLast(o=>o.at<=target);
   changes[name]=status==='ok'&&base&&target-base.at<=tolerance?{delta:last.count-base.count,from:base.at,to:last.at,percent:base.count===0?null:(last.count-base.count)*100/base.count}:null;
  }
  return {platform,id,status,count:last.count,observedAt:last.at,source:last.source,changes};
 }
 function ranking(platform,period='total',limit=50){
  if(!['niconico','kick'].includes(platform)||!['total',...Object.keys(WINDOWS)].includes(period))throw Error('invalid ranking');
  if(!Number.isSafeInteger(limit)||limit<1||limit>100)throw Error('invalid limit');
  prune(clock());
  const rows=[...accounts.values()].map(a=>a.at(-1)).filter(o=>o.platform===platform).map(o=>profile(o.platform,o.id)).filter(o=>o.status==='ok');
  const score=o=>period==='total'?o.count:o.changes[period]?.delta;
  return rows.filter(o=>score(o)!=null).sort((a,b)=>score(b)-score(a)||(a.id<b.id?-1:a.id>b.id?1:0)).slice(0,limit).map((o,i)=>({...o,rank:i+1,value:score(o)}));
 }
 return {observe,profile,ranking,snapshot,restore};
}
module.exports={createFollowerStore};
