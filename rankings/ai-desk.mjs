// One newsroom for both service feeds. Never accept caller-provided prompts or data.
const platforms = ['nico','kick'];
const model = '@cf/ibm-granite/granite-4.0-h-micro';
const maxCalls = 260;
const minute = 60000;
const num = v => Number.isSafeInteger(v) && v>=0 ? v : null;
const clock = v => typeof v==='number' ? v : Date.parse(v);
const prefix = p => p==='nico'?'N':'K';
const idOK = (p,id) => typeof id==='string' && (p==='nico'?/^lv\d{5,15}$/:/^[a-z0-9_-]{1,40}$/).test(id);
const ageOK = (t,now,ttl) => Number.isFinite(t) && now-t>=-30000 && now-t<=ttl;
export function sampleDesk(primary,backup,now){
 const data={};
 for(const p of platforms){
  const f=[primary?.[p],backup?.[p]].find(x=>x?.status==='ok' && !x.stale &&
   ageOK(Date.parse(x.fetchedAt),now,x.home?180000:120000) && Array.isArray(x.entries) && x.entries.length>0 && x.entries.length<=150);
  if(!f)continue;
  const at=Date.parse(f.fetchedAt), ids=new Set(), dup=new Set(), rows=[];
  for(const r of f.entries){
   if(!idOK(p,r?.id))continue;
   if(ids.has(r.id))dup.add(r.id);
   ids.add(r.id);
   const start=clock(r.startedAt);
   if(r.live===false || r.stale || r.held || !(start>0 && start<=at))continue;
   const secs=r.chatWindowSeconds, nico=p==='nico';
   const V=num(nico?r.visitors:r.viewers), comments=nico?num(r.comments):null;
   const C=nico?(comments!=null&&at-start>=2*minute?comments/((at-start)/minute):null):
    (!r.chatPartial && secs>0 && num(r.chatCounts?.[secs])!=null?r.chatCounts[secs]*10/secs:null);
   const A=nico?num(r.active10m):!r.activePartial&&r.activeWindowSeconds===600?num(r.activeUsers):null;
   const G=num(nico?r.gift:r.kicksGift), S=num(nico?r.advertising:r.giftedSubscriptions);
   if([V,C,A,G,S].some(v=>v!=null))rows.push({id:r.id,start,V,C,A,G,S,comments});
  }
  const clean=rows.filter(x=>!dup.has(x.id));
  if(clean.length)data[p]={at,home:f.home===true,rows:clean};
 }
 return data;
}

export function compareDesk(data,previous){
 const changes={};
 for(const p of platforms){
  const a=data[p], b=previous?.[p], delta=a?.at-b?.at;
  if(!a || !b || a.home!==b.home || !(delta>=minute && delta<=10*minute))continue;
  const old=new Map(b.rows.map(x=>[x.id,x]));
  const rows=[];
  for(const x of a.rows){
   const y=old.get(x.id);
   if(!y || y.start!==x.start)continue;
   const diff=(k,signed=false)=>x[k]!=null&&y[k]!=null&&(signed||x[k]>=y[k])?x[k]-y[k]:null;
   const V=diff('V',p==='kick'), comments=diff('comments'), G=diff('G'), S=diff('S');
   if([V,comments,G,S].some(v=>v!==null))rows.push({id:x.id,start:x.start,V,comments,G,S});
  }
  changes[p]={at:a.at,from:b.at,home:a.home,rows};
 }
 return changes;
}

// Use per-platform percentiles. The model sees no channel identifiers, titles,
// free-form input, chat, thumbnails or raw viewer counts. Only codes can return.
export function candidatesDesk(data,changes){
 const result=new Map();
 for(const p of platforms){
  if(!data[p])continue;
  const diffs=new Map(changes[p]?.rows.map(x=>[x.id,x])||[]);
  const rows=data[p].rows.map(x=>{
   const d=diffs.get(x.id);
   return {...x,R:d?.V,M:d?.comments,weights:{}};
  });
  const groups=[];
  for(const k of 'RMCAVGS'){
   const column=rows.filter(x=>x[k]!=null).sort((a,b)=>b[k]-a[k]);
   if(column.length<2 || !(column[0][k]>column.at(-1)[k]) || column[0][k]<=0)continue;
   let rank=0;
   for(const [i,x] of column.entries()){
    if(x[k]<=0)break;
    if(!i || x[k]!==column[i-1][k])rank=i;
    x.weights[k]=Math.round(100*(column.length-rank)/column.length);
   }
   groups.push(column.filter(x=>x.weights[k]>0));
  }
  // Include niche leaders even when they are outside the overall top 10.
  const chosen=new Set();
  for(let i=0;i<10 && chosen.size<10;i++)for(const g of groups)if(g[i] && chosen.size<10)chosen.add(g[i]);
  let i=0;
  for(const x of chosen)result.set(prefix(p)+(++i),{p,id:x.id,start:x.start,weights:x.weights});
 }
 return result;
}
export function promptDesk(candidates){
 const rows=[...candidates].map(([code,x])=>code+' '+Object.entries(x.weights).map(([k,v])=>k+v).join(' '));
 return [
  {role:'system',content:'You edit a live streaming news desk. Each line has a candidate code and metric percentiles (100=best). N and K are separate services. V=audience size, R=recent audience growth, C=chat pace, M=recent new comments, A=active participants, G=gifts, S=ads or subscriptions. Omitted metrics unavailable.'},
  {role:'user',content:'Independently rank 3 distinct streams per available service. Lead with the most newsworthy growth supported by another strong metric. Then choose a different conversation highlight and an overlooked fan-supported stream. Vary the angles. For each choose ONE strong metric letter listed on its line. Lead angle also sets service-wide scoring emphasis. Return only pairs CODE:LETTER in priority order, e.g. N2:R N5:C N1:G K3:A K7:G K2:V. No explanations.\n'+rows.join('\n')}
 ];
}
export function decodeDesk(raw,candidates,data,now){
 const plans={};
 if(typeof raw!=='string')return plans;
 for(const [,code,axis] of raw.toUpperCase().slice(0,1200).matchAll(/\b([NK](?:10|[1-9]))[\s"':=,>*-]*([VRACGSM])\b/g)){
  const item=candidates.get(code);
  if(!item || !(item.weights[axis]>=60))continue;
  const {p,id,start}=item;
  const plan=plans[p]??={at:data[p].at,home:data[p].home,edited:now,model:'Granite 4.0 H Micro',picks:[]};
  if(plan.picks.length<3 && !plan.picks.some(x=>x.id===id))plan.picks.push({id,start,axis});
 }
 return plans;
}

export async function dispatchDesk(storage,action,payload,now=Date.now()){
 if(action==='read'){
  const d=await storage.get('publication');
  if(!d || !ageOK(d.at,now,12*minute))return {status:'waiting',plans:{},changes:{}};
  const plans=Object.fromEntries(Object.entries(d.plans).filter(([,x])=>ageOK(x.edited,now,12*minute)));
  return {...d,plans};
 }
 // DO input gates serialize the reservation. The lease also bounds failed requests.
 if(action==='reserve'){
  const last=(await storage.get('lease'))||0;
  if(now-last<145000)return {};
  await storage.put('lease',now);
  return {lease:now};
 }
 if(!payload?.lease || payload.lease!==await storage.get('lease') || !ageOK(payload.lease,now,90000))return {};
 if(action==='observe'){
  const data=payload.data;
  if(!data || !Object.keys(data).length)return {};
  const prev=await storage.get('sample'),changes=compareDesk(data,prev);
  const old=await storage.get('publication');
  const plans=old?.plans||{};
  const pub={status:'ok',at:now,plans,changes,state:old?.state||'waiting'};
  const day=Math.floor(now/86400000);
  const b=await storage.get('budget')||{};
  const count=b.day===day?b.count:0;
  const write={publication:pub,sample:data};
  const candidates=candidatesDesk(data,changes);
  let run=false;
  if(!payload.enabled)pub.state='disabled';
  else if(count>=maxCalls)pub.state='limit';
  else if(!candidates.size)pub.state='waiting';
  else if(!b.last || now-b.last>=330000){
   run=true;
   write.budget={day,count:count+1,last:now};
   pub.state='editing';
  }
  await storage.put(write);
  return run?{candidates:[...candidates]}:{};
 }
 if(action==='finish'){
  const pub=await storage.get('publication');
  if(!pub || pub.state!=='editing')return {};
  const fresh=payload.plans||{};
  Object.assign(pub.plans,fresh);
  pub.state=Object.keys(fresh).length?'ready':payload.failure?'unavailable':'no-selection';
  await storage.put('publication',pub);
 }
 return {};
}

export async function updateDesk(hub,ai,readFrames){
 const post=async(action,payload={})=>(await hub.fetch('https://internal/desk-'+action,{method:'POST',body:JSON.stringify(payload)})).json();
 const {lease}=await post('reserve');
 if(!lease)return;
 const data=await readFrames();
 const job=await post('observe',{lease,data,enabled:!!ai?.run});
 if(!job.candidates)return;
 const candidates=new Map(job.candidates);
 let plans={},failure=false;
 try{
  const answer=await ai.run(model,{messages:promptDesk(candidates),max_tokens:112,temperature:0.15});
  plans=decodeDesk(answer?.response??answer?.choices?.[0]?.message?.content,candidates,data,Date.now());
 }catch{failure=true;}
 await post('finish',{lease,plans,failure});
}
