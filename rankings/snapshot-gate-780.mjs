// Per-isolate coordination for fixed public metadata requests. Never await a
// Promise or read an I/O object created by another Cloudflare request. Only
// plain JSON snapshots and lease records cross request boundaries.
const delay780=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function makeSnapshotGate780({leaseMs=20000,waitSteps=[100,200,400,800,1200,1800,2500,3500],clock=Date.now,delay=delay780}={}){
 let owner=null,memo=null;
 return async function get({usable,refresh,previous=null,fallback}){
  const bestPrevious=()=>!previous?memo:!memo?previous:Number(previous.checkedAt)>=Number(memo.checkedAt)?previous:memo;
  const canUse=value=>{try{return value!=null&&usable(value)===true}catch{return false}};
  if(canUse(memo))return memo;
  if(!owner||owner.until<=clock()){
   const mine={until:clock()+leaseMs};owner=mine;
   try{const value=await refresh(bestPrevious());if(owner===mine)memo=value;return value;}catch{return fallback(bestPrevious());}finally{if(owner===mine)owner=null;}
  }
  // The wait belongs to this request; a cancelled owner's lease expires.
  // No second refresh is started by a follower while a lease is live.
  for(const ms of waitSteps){await delay(ms);if(canUse(memo))return memo;if(!owner||owner.until<=clock())break;}
  return fallback(bestPrevious());
 };
}

// Keyed companion for selected public metadata. Bound live owners and memoized
// keys per isolate; owners never share request promises, streams or Responses.
// Followers use their own timers and return a labelled unavailable response
// if the current sample is not ready. No request occurs for an unused key.
export function makeKeyedSnapshotGate812({maxKeys=128,maxActive=8,leaseMs=45000,retainMs=180000,waitSteps=[80,160,320,640,1000,1600,2200],clock=Date.now,delay=delay780}={}){
 const entries=new Map();
 const usable=(fn,v)=>{try{return v!=null&&fn(v)===true}catch{return false}};
 return async function get({key,usable:check,refresh,fallback}){
  const t=clock();
  for(const [k,e] of entries){if(e.owner&&e.owner.until<=t)e.owner=null;if(!e.owner&&t-e.touched>=retainMs)entries.delete(k);}
  let e=entries.get(key);
  if(e){e.touched=t;if(usable(check,e.memo))return e.memo;}
  if(e?.owner){
   for(const ms of waitSteps){await delay(ms);if(usable(check,e.memo))return e.memo;if(!e.owner||e.owner.until<=clock())break;}
   return fallback(e.memo);
  }
  if([...entries.values()].filter(v=>v.owner&&v.owner.until>t).length>=maxActive)return fallback(e?.memo);
  if(!e){
   if(entries.size>=maxKeys){let oldest=null;for(const [k,v] of entries)if(!v.owner&&(!oldest||v.touched<oldest[1].touched))oldest=[k,v];if(!oldest)return fallback(null);entries.delete(oldest[0]);}
   e={memo:null,owner:null,touched:t};entries.set(key,e);
  }
  const mine={until:t+leaseMs};e.owner=mine;
  try{const value=await refresh(e.memo);if(e.owner===mine&&entries.get(key)===e){e.memo=value;e.touched=clock();}return value;}catch{return fallback(e.memo);}
  finally{if(e.owner===mine)e.owner=null;}
 };
}
