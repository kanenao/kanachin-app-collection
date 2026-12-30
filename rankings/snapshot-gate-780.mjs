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
