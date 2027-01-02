// Bounded first-party viewer observations plus separately persisted unconfirmed transfer candidates.
const H=3600000,TTL=30*60000,MAX=50;
const validId=s=>typeof s==='string'&&/^[a-z0-9_-]{1,40}$/.test(s);
const count=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000000;
const time=v=>Number.isSafeInteger(v)&&v>0;
export function kickObservationInput(frame,now=Date.now()){
 if(frame?.home!==true||frame.status!=='ok'||frame.stale!==false||!Array.isArray(frame.entries))return [];
 const out=[],seen=new Set();
 for(const r of frame.entries.slice(0,MAX)){
  const at=r.viewerObservedAt287,start=Date.parse(r.startedAt);
  if(!validId(r.id)||seen.has(r.id)||r.held||r.stale||r.live===false||r.viewerObservationVerified287===false||!time(at)||at>now||now-at>90000||!time(start)||start>at||!count(r.viewers))continue;
  const chatAt=Date.parse(r.webhookChatSampledAt),engagement=r.chatSubscriptionVerified===true&&r.webhookChatWindowSeconds===30&&r.webhookActiveWindowSeconds===600&&count(r.webhookChatReceived)&&count(r.webhookActiveReceived)&&time(chatAt)&&chatAt>=start&&chatAt<=now&&now-chatAt<=45000&&Math.abs(chatAt-at)<=45000?[chatAt,r.viewers,r.webhookChatReceived,r.webhookActiveReceived]:null;
  seen.add(r.id);out.push({id:r.id,start,at,value:r.viewers,name:String(r.name||r.id).slice(0,100),broadcaster:r.viewerBroadcasterId288??null,engagement});
 }return out;
}
function validSample(r,now){return validId(r?.id)&&time(r.start)&&time(r.at)&&r.start<=r.at&&r.at<=now&&now-r.at<=90000&&count(r.value);}
export function isSurge287(a,b){const d=b.value-a.value,dt=b.at-a.at;return dt>=5000&&dt<=240000&&((d>=20&&d>=Math.max(1,a.value)*.5)||(d>=100&&d>=Math.max(1,a.value)*.2));}
export function nextKickObservations(old,input,now=Date.now()){
 const prev=old?.schema===1?old:{schema:1,tracks:[],events:[],lastWrite:0};
 if(now-(prev.lastWrite||0)<15000||!Array.isArray(input)||!input.length)return {state:prev,changed:false};
 const tracks=new Map((prev.tracks||[]).filter(r=>validId(r.id)).map(r=>[r.id,r])),events=new Map((prev.events||[]).filter(e=>now-e.at<=3*H&&e.at<=now).map(e=>[e.id+'|'+e.start+'|'+e.at,e]));
 // Preserve recently inactive programs for the current event log, but only current rows in tracks.
 const rows=[],seen=new Set(),surges=[],drops=[],growth=[];let changed=false;
 for(const r of input.slice(0,MAX)){if(!validSample(r,now)||seen.has(r.id))continue;seen.add(r.id);
  const p=tracks.get(r.id),points=p?.start===r.start?p.points.filter(x=>x[0]>=now-TTL&&x[0]<=now):[];
  const last=points.at(-1);if(!last||r.at>last[0]){
   if(last){const e={id:r.id,start:r.start,name:String(r.name||r.id).slice(0,100),beforeAt:last[0],at:r.at,before:last[1],after:r.value};
    if(isSurge287({at:last[0],value:last[1]},r))surges.push({...e,delta:r.value-last[1]});
    if(r.value>last[1]&&r.at-last[0]>=5000&&r.at-last[0]<=240000)growth.push({...e,delta:r.value-last[1]});
    if(last[1]-r.value>=20&&r.at-last[0]>=5000&&r.at-last[0]<=90000)drops.push({...e,drop:last[1]-r.value});
   }
   points.push([r.at,r.value]);changed=true;
  }
  const engagement=p?.start===r.start&&Array.isArray(p.engagement)?p.engagement.filter(x=>Array.isArray(x)&&x[0]>=now-12*60000&&x[0]<=now):[];
  const q=r.engagement,lastEngagement=engagement.at(-1);
  if(Array.isArray(q)&&q.length===4&&time(q[0])&&q[0]>=r.start&&q[0]<=now&&Math.abs(q[0]-r.at)<=45000&&now-q[0]<=45000&&q.slice(1).every(count)&&q[1]===r.value&&(!lastEngagement||q[0]-lastEngagement[0]>=30000)){engagement.push(q);changed=true;}
  rows.push({id:r.id,start:r.start,name:String(r.name||r.id).slice(0,100),broadcaster:Number.isSafeInteger(r.broadcaster)&&r.broadcaster>0?r.broadcaster:null,points:points.slice(-61),engagement:engagement.slice(-24)});
 }
 if(!changed)return {state:prev,changed:false,newEvents:[]};
 // Check short, mature, absolute gains even when a small raid into a popular
 // channel falls below the relative spike threshold. Ordinary growth is not archived as a raid.
 const surgeKeys=new Set(surges.map(e=>e.id+'|'+e.start+'|'+e.at));
 const key=e=>e.id+'|'+e.start+'|'+e.at;
 const small=growth.filter(e=>e.delta>=20&&e.at-e.beforeAt<=90000&&e.beforeAt-e.start>=300000&&!surgeKeys.has(key(e)));
 const possible=correlateKickSurges288([...surges,...small],drops),newEvents=[];
 // A streamer leaving the sampled top 50 is not a measured zero. Check explicit official offline status only for unique aligned departures.
 const missing=[...tracks.values()].filter(x=>!seen.has(x.id)&&x.points.length).map(x=>({id:x.id,start:x.start,name:x.name||x.id,broadcaster:x.broadcaster??null,lastAt:x.points.at(-1)[0],lastViewers:x.points.at(-1)[1]}));
 const pending=possible.map(e=>e.sourceStatus==='unknown'?missing.filter(x=>departureMatches288(e,x)):[]);
 const used=new Map();for(const arr of pending)for(const x of arr)used.set(x.id,(used.get(x.id)||0)+1);
 let checks=0;for(let i=0;i<possible.length;i++){const arr=pending[i],e=possible[i];if(arr.length===1&&used.get(arr[0].id)===1&&checks<3){e.departureCheck=arr[0];checks++;}
  if(!surgeKeys.has(key(e))&&e.sourceStatus!=='correlated'&&!e.departureCheck)continue;
  newEvents.push(e);events.set(key(e),e);
 }
 const followups=[];const current=new Map(rows.map(r=>[r.id,r]));
 // Measure the receiver's actual total viewer count 15/30 minutes after the observed increase.
 // Same-session, actual points only; never infer individual raid arrivals or departures.
 for(const e of events.values()){const tr=current.get(e.id);if(!tr||tr.start!==e.start)continue;
  for(const minutes of [15,30]){const target=e.at+minutes*60000;if(e.followups?.[minutes]||target>now)continue;const p=tr.points.find(p=>p[0]>=target&&p[0]<=target+90000);if(!p)continue;
   e.followups={...e.followups,[minutes]:{at:p[0],viewers:p[1]}};followups.push({id:e.id,start:e.start,at:e.at,minutes,observedAt:p[0],viewers:p[1]});
  }
 }
 const state={schema:1,lastWrite:now,tracks:rows,events:[...events.values()].sort((a,b)=>b.at-a.at).slice(0,100)};
 // A single bounded persisted record; avoid per-channel writes and extra upstream traffic.
 if(JSON.stringify(state).length>115000)for(const r of state.tracks)r.points=r.points.slice(-30);
 if(JSON.stringify(state).length>115000)for(const r of state.tracks)r.engagement=r.engagement.slice(-16);
 return {state,changed:true,newEvents,followups,growthEvents:growth.sort((a,b)=>b.delta-a.delta||a.id.localeCompare(b.id)).slice(0,5)};
}
export function publicKickObservations(state,now=Date.now()){
 const ok=state?.schema===1&&time(state.lastWrite)&&state.lastWrite<=now&&now-state.lastWrite<=3*H;
 return {status:ok?'ok':'waiting',checkedAt:now,observedAt:ok?state.lastWrite:null,tracks:ok?state.tracks.map(r=>({...r,points:r.points.filter(p=>p[0]>=now-TTL&&p[0]<=now),engagement:(r.engagement||[]).filter(p=>p[0]>=now-12*60000&&p[0]<=now)})).filter(r=>r.points.length):[],events:ok?state.events.filter(e=>e.at>=now-3*H&&e.at<=now).map(({departureCheck,...e})=>e):[]};
}

// Archive keys sort by real observation time. No TTL, age pruning, or fixed record limit.
const ARCHIVE288='kick-raid-archive-288:',PAGE288=30;
const archiveKey288=e=>ARCHIVE288+String(e.at).padStart(13,'0')+':'+e.id+':'+e.start;
export const validArchiveCursor288=v=>typeof v==='string'&&/^kick-raid-archive-288:\d{13}:[a-z0-9_-]{1,40}:\d{13}$/.test(v);
// Single corroborating reference explicitly supplied by the user on Dec 23. Only annotate its matching measured event.
function suppliedReference288(e){return e.id==='magurokun8787'&&e.start===1797955222000&&e.at===1797958837376&&e.before===68&&e.after===236?{kind:'provided-public-reference',source:'ショボンKICKランキング（提供資料）',url:'https://shobon-ranking.com/jp/graph?tab=raidchain',sender:'chiko_sapporo',senderName:'CHIKO極SAPPORO',reportedAt:'2026-12-23 01:59 JST',reportedCount:198,confirmed:false}:null;}
function departureMatches288(e,x){return x?.id!==e.id&&validId(x?.id)&&time(e.beforeAt)&&time(x.start)&&time(x.lastAt)&&x.start<=x.lastAt&&count(x.lastViewers)&&e.at-e.beforeAt<=90000&&Math.abs(x.lastAt-e.beforeAt)<=30000&&x.lastAt<e.at&&x.lastViewers>=e.delta*.65&&x.lastViewers<=e.delta*1.6;}
function archiveEvent288(e){
 if(!validId(e?.id)||!time(e.start)||!time(e.at)||e.start>e.at||![e.before,e.after,e.delta].every(count)||e.delta!==e.after-e.before||e.delta<20)return null;
 const out={id:e.id,start:e.start,at:e.at,name:String(e.name||e.id).slice(0,100),before:e.before,after:e.after,delta:e.delta,kind:'viewer-surge',confirmed:false,sourceStatus:'unknown'};
 if(time(e.beforeAt)&&e.beforeAt>=e.start&&e.beforeAt<e.at)out.beforeAt=e.beforeAt;
 const s=e.senderCandidate;
 if(s&&validId(s.id)&&s.id!==e.id&&time(s.start)&&time(s.beforeAt)&&time(s.at)&&s.start<=s.beforeAt&&s.beforeAt<s.at&&[s.before,s.after,s.drop].every(count)&&s.before-s.after===s.drop&&s.drop>=20&&out.beforeAt&&matchDrop288(out,s)){
  out.senderCandidate={id:s.id,start:s.start,name:String(s.name||s.id).slice(0,100),beforeAt:s.beforeAt,at:s.at,before:s.before,after:s.after,drop:s.drop};
  out.sourceStatus='correlated';
 }else if(e.sourceStatus==='ambiguous')out.sourceStatus='ambiguous';
 if(out.sourceStatus==='unknown'&&departureMatches288(out,e.departureCheck))out.departureCheck=e.departureCheck;
 for(const m of [15,30]){const q=e.followups?.[m];if(q&&time(q.at)&&q.at>=e.at+m*60000&&q.at<=e.at+m*60000+90000&&count(q.viewers))out.followups={...out.followups,[m]:{at:q.at,viewers:q.viewers}};}
 const ref=suppliedReference288(out);if(ref)out.reference=ref;
 return out;
}
// A candidate requires two actual, short, overlapping same-session observations and a comparable loss.
// Missing/ended/out-of-ranking channels are NOT converted to zero and simultaneous changes do not prove a raid.
function matchDrop288(e,d){
 if(e.id===d.id||!time(e.beforeAt)||!time(d.beforeAt)||e.at-e.beforeAt>90000||d.at-d.beforeAt>90000||e.at-e.beforeAt<5000||d.at-d.beforeAt<5000||Math.abs(e.at-d.at)>30000||Math.min(e.at,d.at)<Math.max(e.beforeAt,d.beforeAt)-5000)return false;
 return d.drop>=20&&d.drop>=Math.max(1,d.before)*.35&&d.drop>=e.delta*.65&&d.drop<=e.delta*1.6;
}
export function correlateKickSurges288(events,drops){
 const matches=events.map(e=>drops.filter(d=>matchDrop288(e,d)));
 const counts=new Map();for(const ds of matches)for(const d of ds)counts.set(d.id,(counts.get(d.id)||0)+1);
 return events.map((e,i)=>{const ds=matches[i];if(ds.length===1&&counts.get(ds[0].id)===1)return {...e,senderCandidate:ds[0],sourceStatus:'correlated'};return {...e,sourceStatus:ds.length?'ambiguous':'unknown'};});
}
export async function saveKickArchive288(storage,events){
 const rows=(Array.isArray(events)?events:[]).map(archiveEvent288).filter(Boolean);
 if(!rows.length)return;
 const keys=[...new Set(rows.map(archiveKey288))],old=await storage.get(keys),write={};
 for(const e of rows){const k=archiveKey288(e),prior=old.get(k);if(!prior)write[k]=e;else if(prior.sourceStatus==='unknown'&&e.sourceStatus==='correlated')write[k]=e;else if(e.reference&&!prior.reference)write[k]={...prior,reference:e.reference};}
 if(Object.keys(write).length)await storage.put(write);
}
export async function migrateKickArchive288(storage,state){
 const key='kick-raid-archive-288-migrated';
 if(await storage.get(key))return;
 await saveKickArchive288(storage,state?.events); // Only existing observed events; never invent old history.
 await storage.put(key,true);
}
export async function readKickArchive288(storage,cursor,now=Date.now()){
 if(cursor!==null&&!validArchiveCursor288(cursor))return {status:'error',rows:[],nextCursor:null};
 const data=await storage.list({prefix:ARCHIVE288,reverse:true,limit:PAGE288+1,...(cursor?{end:cursor}:{})});
 const entries=[...data.entries()],page=entries.slice(0,PAGE288);
 return {status:'ok',checkedAt:now,retention:'no-expiry',rows:page.map(([key,{departureCheck,...e}])=>({...e,key})),nextCursor:entries.length>PAGE288?page.at(-1)[0]:null};
}

// Only a matching, recent official channel response with explicit is_live=false can promote an ended-source candidate.
export function departureRequests288(events){return (events||[]).filter(e=>departureMatches288(e,e.departureCheck)).slice(0,3).map(e=>({key:archiveKey288(e),...e.departureCheck}));}
export async function verifyDepartures288(storage,checks,now=Date.now()){
 if(!Array.isArray(checks))return 0;let updated=0;
 for(const c of checks.slice(0,3)){if(!validArchiveCursor288(c?.key)||c.offline!==true||!time(c.checkedAt)||c.checkedAt>now||now-c.checkedAt>90000||!Number.isSafeInteger(c.broadcaster)||c.broadcaster<=0)continue;
  const e=await storage.get(c.key),d=e?.departureCheck;if(!e||e.sourceStatus!=='unknown'||!departureMatches288(e,d)||c.id!==d.id||c.lastAt!==d.lastAt||c.checkedAt<e.at||c.checkedAt-e.at>90000||(d.broadcaster&&d.broadcaster!==c.broadcaster))continue;
  const {departureCheck,...rest}=e;await storage.put(c.key,{...rest,sourceStatus:'ended-candidate',endedCandidate:{id:d.id,name:d.name,start:d.start,lastAt:d.lastAt,lastViewers:d.lastViewers,checkedAt:c.checkedAt}});updated++;
 }return updated;
}

// Normal growth is the right-column top five positive changes per observation batch.
// Keep compact time buckets permanently, independently of the 30-minute rolling estimator.
const GROWTH289='kick-growth-archive-289:',BUCKET289=15000,PAGE289=8;
export const validGrowthCursor289=v=>typeof v==='string'&&/^kick-growth-archive-289:\d{13}$/.test(v);
function growthRecord289(e){
 if(!validId(e?.id)||!time(e.start)||!time(e.beforeAt)||!time(e.at)||e.start>e.beforeAt||e.at-e.beforeAt<5000||e.at-e.beforeAt>240000||![e.before,e.after,e.delta].every(count)||e.delta<=0||e.after-e.before!==e.delta)return null;
 return {id:e.id,start:e.start,name:String(e.name||e.id).slice(0,100),beforeAt:e.beforeAt,at:e.at,before:e.before,after:e.after,delta:e.delta,kind:'viewer-growth',confirmed:false};
}
const growthKey289=e=>e.id+'|'+e.start+'|'+e.at;
function growthBuckets289(events){
 const groups=new Map();
 for(const raw of Array.isArray(events)?events:[]){const e=growthRecord289(raw);if(!e)continue;const k=GROWTH289+String(Math.floor(e.at/BUCKET289)*BUCKET289).padStart(13,'0');if(!groups.has(k))groups.set(k,new Map());groups.get(k).set(growthKey289(e),e);}
 return [...groups].map(([k,v])=>[k,[...v.values()].sort((a,b)=>b.delta-a.delta||a.id.localeCompare(b.id)||a.at-b.at).slice(0,5)]);
}
export async function saveGrowthArchive289(storage,events){
 const groups=growthBuckets289(events);
 for(let i=0;i<groups.length;i+=60){
  const batch=groups.slice(i,i+60),old=await storage.get(batch.map(x=>x[0])),write={};
  for(const [k,rs] of batch){const before=old.get(k)||[],map=new Map(before.map(e=>[growthKey289(e),e]));for(const e of rs)if(!map.has(growthKey289(e)))map.set(growthKey289(e),e);if(map.size!==before.length)write[k]=[...map.values()].sort((a,b)=>b.at-a.at||b.delta-a.delta);}
  if(Object.keys(write).length)await storage.put(write);
 }
}
export async function migrateGrowthArchive289(storage,state){
 const key='kick-growth-archive-289-migrated';if(await storage.get(key))return;
 const events=[];for(const tr of state?.tracks||[]){for(let i=1;i<tr.points.length;i++){const a=tr.points[i-1],b=tr.points[i];if(b[1]>a[1])events.push({id:tr.id,start:tr.start,name:tr.name||tr.id,beforeAt:a[0],at:b[0],before:a[1],after:b[1],delta:b[1]-a[1]});}}
 await saveGrowthArchive289(storage,events);await storage.put(key,true);
}
export async function readGrowthArchive289(storage,cursor,now=Date.now()){
 if(cursor!==null&&!validGrowthCursor289(cursor))return {status:'error',rows:[],nextCursor:null};
 const data=await storage.list({prefix:GROWTH289,reverse:true,limit:PAGE289+1,...(cursor?{end:cursor}:{})});
 const entries=[...data.entries()],page=entries.slice(0,PAGE289),rows=page.flatMap(([,rs])=>rs).filter(e=>growthRecord289(e)).sort((a,b)=>b.at-a.at||b.delta-a.delta||a.id.localeCompare(b.id));
 return {status:'ok',retention:'no-expiry',checkedAt:now,rows,nextCursor:entries.length>PAGE289?page.at(-1)[0]:null};
}

// Recent correction evidence is independent of which archive page is visible.
export async function recentRaidEvidence290(storage,state,now=Date.now()){
 const events=(state?.events||[]).filter(e=>e.at<=now&&now-e.at<3*H&&(e.sourceStatus==='correlated'||e.departureCheck||suppliedReference288(e))).slice(0,100);
 if(!events.length)return [];
 const saved=await storage.get(events.map(archiveKey288));
 return events.flatMap(e=>{const row=saved.get(archiveKey288(e))||archiveEvent288(e);if(!row||!(row.sourceStatus==='correlated'||row.sourceStatus==='ended-candidate'||row.reference))return [];const {departureCheck,...out}=row;return [out];});
}

export async function saveRaidFollowups290(storage,updates){
 if(!Array.isArray(updates)||!updates.length)return;
 const grouped=new Map();for(const q of updates){if(!validId(q?.id)||!time(q.start)||!time(q.at)||q.start>q.at||![15,30].includes(q.minutes)||!time(q.observedAt)||q.observedAt<q.at+q.minutes*60000||q.observedAt>q.at+q.minutes*60000+90000||!count(q.viewers))continue;const k=archiveKey288(q);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(q);}
 const keys=[...grouped.keys()];if(!keys.length)return;const saved=await storage.get(keys),write={};
 for(const [key,qs] of grouped){const row=saved.get(key);if(!row)continue;const followups={...row.followups};let changed=false;for(const q of qs)if(!followups[q.minutes]){followups[q.minutes]={at:q.observedAt,viewers:q.viewers};changed=true;}if(changed)write[key]={...row,followups};}
 if(Object.keys(write).length)await storage.put(write);
}
