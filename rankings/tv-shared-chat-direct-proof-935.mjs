// Strict projection of authoritative home collector frames already in memory.
// Never make a new remote HTTP request to obtain identity; a missing, stale,
// ambiguous or out-of-ranking stream fails closed. Offline fixed accounts
// need a separately vetted official-history proof; do not invent it.
const sources={nico:'自宅サーバー / ニコニコ生放送・公式直接取得',kick:'自宅サーバー / Kick公式API'};
const ids=v=>typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v);
const milli=v=>typeof v==='number'?v:typeof v==='string'?Date.parse(v):NaN;
const fresh=(n,now,age)=>Number.isSafeInteger(n)&&n<=now+1000&&now-n<=age;
function frame(snapshot,p,now,age){
 const f=snapshot?.frames?.[p],fetched=milli(f?.fetchedAt),taken=milli(f?.snapshotAt);
 if(snapshot?.status!=='ok'||snapshot.homeConnected!==true||f?.home!==true||f.status!=='ok'||f.stale!==false||f.source!==sources[p]||!fresh(fetched,now,age)||!fresh(taken,now,age)||taken<fetched||!Array.isArray(f.entries)||f.entries.length>150)return null;
 return {rows:f.entries,at:fetched};
}
function nico(r,at,now){
 const p=r?.providerKind,user=r?.userId,ch=r?.channelId,start=milli(r?.startedAt);
 if(r?.home!==true||!/^lv\d{5,15}$/.test(r?.id||'')||!Number.isSafeInteger(start)||start<=0||start>at||start>now)return null;
 if(p==='user'&&ids(user)&&!ch)return {id:r.id,start,owner:'u'+user,row:{id:r.id,providerKind:p,userId:user,live:true},creator:{kind:p,userId:user},at};
 if(['channel','official'].includes(p)&&!user&&typeof ch==='string'&&ids(ch.replace(/^ch/,''))){const c=ch.replace(/^ch/,'');return {id:r.id,start,owner:'c'+c,row:{id:r.id,providerKind:p,channelId:'ch'+c,live:true},creator:{kind:p,channelId:'ch'+c},at};}
 return null;
}
function kick(r,at,now,age){
 const uid=String(r?.viewerBroadcasterId288||''),observed=milli(r?.viewerObservedAt287),start=milli(r?.startedAt);
 if(r?.home!==true||! /^[a-z0-9_-]{1,40}$/.test(r?.id||'')||r.viewerObservationVerified287!==true||!ids(uid)||!fresh(observed,now,age)||!Number.isSafeInteger(start)||start<=0||start>Math.min(at,observed))return null;
 return {id:r.id,start,owner:r.id,row:{id:r.id,kickOfficialId:uid,live:true},creator:{uid},at:Math.min(at,observed)};
}
// readSnapshot MUST be the existing home collector projection (not a browser
// value or externally fetched JSON). This keeps every polling operation local.
export function createHomeFrameProof935({readSnapshot,clock=Date.now}={}){
 if(typeof readSnapshot!=='function')throw Error('trusted home snapshot reader required');
 async function matches(t,age){
  const now=clock(),s=await readSnapshot(),f=frame(s,t.p,now,age);if(!f)return [];
  const rows=f.rows.map(r=>t.p==='nico'?nico(r,f.at,now):kick(r,f.at,now,age)).filter(r=>r&&r.owner===t.id);
  if(rows.length>20||new Set(rows.map(r=>r.id)).size!==rows.length||t.p==='kick'&&rows.length!==1)return [];
  return rows;
 }
 return {
  async proof(t){
   const rows=await matches(t,60000);if(!rows.length)return null;
   const checkedAt=Math.min(...rows.map(r=>r.at));
   return t.p==='kick'?{p:t.p,id:t.id,checkedAt,source:sources.kick,status:'live',uid:rows[0].creator.uid,rows:rows.map(r=>r.row)}:{p:t.p,id:t.id,checkedAt,source:sources.nico,status:'live',rows:rows.map(r=>r.row)};
  },
  async programProof(t){
   const candidates=(await matches(t,30000)).filter(r=>r.id===t.program&&r.start===t.start&&(t.p!=='kick'||r.creator.uid===t.uid));
   if(candidates.length!==1)return null;
   const r=candidates[0];
   return {p:t.p,id:t.program,start:r.start,checkedAt:r.at,stateOnly:true,status:'ok',programState774:{p:t.p,id:t.program,start:r.start,state:'live',checkedAt:r.at,creator:r.creator}};
  }
 };
}
// Production integration must instead use the original collector rows:
// Nico may carry adjacent observations in ranking data for continuity, so
// use each row's nicoObservedAt, NOT the newest frame timestamp.
// Kick exact broadcaster ID is from the official list row, not enrichment.
export function createRawCollectorProof935({readRaw,clock=Date.now}={}){
 if(typeof readRaw!=='function')throw Error('trusted raw collector required');
 function snapshot(){
  const raw=readRaw(),now=clock(),frames={};
  for(const [p,k] of [['nico','niconico'],['kick','kick']]){
   const f=raw?.[k],stamp=milli(f?.at),source=p==='nico'?'ニコニコ生放送・公式直接取得':'Kick公式API';
   if(raw?.errors?.[k]||f?.source!==source||f.stale!==false||!fresh(stamp,now,60000)||!Array.isArray(f.rows)||f.rows.length>150)continue;
   const entries=[];
   for(const r of f.rows){
    if(p==='nico'){
     const observed=r?.nicoObservedAt;if(!fresh(observed,now,60000)||observed>stamp||!fresh(Math.min(stamp,observed),now,60000))continue;
     entries.push({...r,home:true,_officialObserved935:observed});
    }else if(ids(r?.kickBroadcasterId)){
     entries.push({id:r.id,startedAt:r.startedAt,home:true,viewerBroadcasterId288:r.kickBroadcasterId,viewerObservedAt287:stamp,viewerObservationVerified287:true});
    }
   }
   frames[p]={home:true,status:'ok',stale:false,source:sources[p],fetchedAt:stamp,snapshotAt:stamp,entries};
  }
  return {status:'ok',homeConnected:true,frames};
 }
 // Reject a raw Nico row if its own confirmation has aged beyond the
 // scope's freshness. Do not let the new frame timestamp refresh it.
 const filtered=(t,age)=>()=>{const d=snapshot(),now=clock(),f=d.frames.nico;if(f&&t.p==='nico'){f.entries=f.entries.filter(r=>fresh(r._officialObserved935,now,age)&&(t.id[0]==='u'?'u'+r.userId===t.id:'c'+String(r.channelId||'').replace(/^ch/,'')===t.id)&&(!t.program||r.id===t.program));if(f.entries.length)f.fetchedAt=Math.min(f.fetchedAt,...f.entries.map(r=>r._officialObserved935));}return d;};
 return {proof:t=>createHomeFrameProof935({readSnapshot:filtered(t,60000),clock}).proof(t),programProof:t=>createHomeFrameProof935({readSnapshot:filtered(t,30000),clock}).programProof(t)};
}
