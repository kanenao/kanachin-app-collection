// Shared broadcast clock, with operator-approved media and verified durations only.
const clean=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max&&!/[\u0000-\u001f\u007f<>]/u.test(s)?s.trim():null;
export function sharedFeaturePlan(raw){
 let x;try{x=JSON.parse(raw||'null')}catch{return null}
 if(x?.schema!==1||!Number.isSafeInteger(x.epoch)||x.epoch<=0||!clean(x.version,60)||!Array.isArray(x.items)||!x.items.length||x.items.length>100)return null;
 const items=[],seen=new Set();
 for(const v of x.items){
  if(!v||v.approved!==true||!['nico','youtube'].includes(v.platform)||typeof v.id!=='string'||!(v.platform==='nico'?/^(?:sm|so|nm)\d{1,15}$/:/^[A-Za-z0-9_-]{11}$/).test(v.id)||!Number.isSafeInteger(v.durationSeconds)||v.durationSeconds<10||v.durationSeconds>14400||!clean(v.title,180)||!clean(v.person,80))return null;
  const key=v.platform+'|'+v.id;if(seen.has(key))return null;seen.add(key);
  items.push({key,platform:v.platform,id:v.id,title:v.title.trim(),person:v.person.trim(),durationSeconds:v.durationSeconds,watchUrl:v.platform==='youtube'?'https://www.youtube.com/watch?v='+v.id:'https://www.nicovideo.jp/watch/'+v.id});
 }
 return {schema:1,version:x.version,epoch:x.epoch,items};
}
export function sharedFeatureState(plan,now=Date.now()){
 if(!plan||now<plan.epoch)return {schema:1,status:'waiting',serverNow:now,current:null,items:[]};
 const duration=plan.items.reduce((a,v)=>a+v.durationSeconds*1000,0),elapsed=now-plan.epoch,cycle=Math.floor(elapsed/duration);let offset=elapsed%duration;
 let start=plan.epoch+cycle*duration;
 for(let i=0;i<plan.items.length;i++){
  const v=plan.items[i],ms=v.durationSeconds*1000;
  if(offset<ms)return {schema:1,status:'ok',version:plan.version,serverNow:now,expiresAt:now+15000,cycle,index:i,startedAt:start,endsAt:start+ms,positionSeconds:Math.floor(offset/1000),current:v,next:plan.items[(i+1)%plan.items.length],items:plan.items};
  offset-=ms;start+=ms;
 }
 throw Error('invalid schedule');
}
export async function sharedFeatureRoute(request,env,clock=Date.now,quakeCheck,channel='feature'){
 const json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
 if(request.method!=='GET')return json({status:'method-not-allowed'},405);
 if(!['feature','video-cruise'].includes(channel)||(channel==='feature'?env.WEB_TV_SHARED_FEATURE_ENABLED:env.WEB_TV_SHARED_CRUISE_ENABLED)!=='1')return json({schema:1,status:'disabled',serverNow:clock(),items:[]});
 const plan=sharedFeaturePlan(channel==='feature'?env.WEB_TV_SHARED_FEATURE_PLAN:env.WEB_TV_SHARED_CRUISE_PLAN);
 if(!plan)return json({schema:1,status:'waiting',serverNow:clock(),items:[]});
 try{const q=await quakeCheck();if(q?.quakeHealthy!==true||q.quake)return json({schema:1,status:'interrupted',reason:q?.quake?'quake':'quake-unavailable',serverNow:clock(),items:[]});}
 catch{return json({schema:1,status:'interrupted',reason:'quake-unavailable',serverNow:clock(),items:[]});}
 const now=clock();
 // Requests are played once in FIFO order; features continue to loop.
 if(channel==='video-cruise'&&now>=plan.epoch+plan.items.reduce((sum,v)=>sum+v.durationSeconds*1000,0))return json({schema:1,status:'waiting',channel,serverNow:now,current:null,items:[]});
 const state=sharedFeatureState(plan,now);
 return json({...state,channel,...(channel==='video-cruise'&&state.index===plan.items.length-1?{next:null}:{})});
}
