'use strict';
// Offline candidate. Retain only public KickBans report metadata for exact
// accounts previously observed in the Japanese ranking archive. No new DB.
const DAY=86400000,MONTH=30*DAY,KEY='kickbans-shared-observations-697',BASE='https://api.kickbans.app',MAX_ACCOUNTS=100,MAX_EVENTS=100;
const slug=v=>typeof v==='string'&&/^[a-z0-9_-]{1,40}$/.test(v),uid=v=>typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v);
function iconId(raw){
 if(typeof raw!=='string'||raw.length>512)return null;
 try{const u=new URL(raw),id=/^\/images\/user\/([1-9]\d{0,14})\/profile_image\/(?:conversion\/)?[a-zA-Z0-9_-]{1,160}\.(?:webp|png|jpe?g)$/i.exec(u.pathname)?.[1];return u.protocol==='https:'&&u.hostname==='files.kick.com'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&id?id:null}catch{return null}
}
const stamp=(v,now)=>{if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(v))return null;const iso=v.replace(' ','T')+'.000Z',at=Date.parse(iso);return Number.isSafeInteger(at)&&at>0&&at<=now+60000&&new Date(at).toISOString()===iso?at:null};
const type=v=>v==='BAN'?'ban-report':v==='UNBAN'?'unban-report':null;
function parseRecent(raw,now){
 if(!Array.isArray(raw)||raw.length>30||raw.length&&!raw.some(x=>slug(typeof x?.slug==='string'?x.slug.toLowerCase():'')&&type(x?.type)&&stamp(x?.createdAt,now)!==null))throw Error('invalid recent');
 return raw.flatMap(x=>{const id=iconId(x?.profilePicture),at=stamp(x?.createdAt,now),t=type(x?.type),s=typeof x?.slug==='string'?x.slug.toLowerCase():'';return id&&slug(s)&&t&&at!==null&&at>=now-MONTH?[{slug:s,accountId:id,profileIcon:x.profilePicture,type:t,reportedAt:at}]:[]}).sort((a,b)=>b.reportedAt-a.reportedAt).slice(0,10);
}
function parseAccount(raw,identity,now){
 if(raw?.slug!==identity.slug||iconId(raw.profilePicture)!==identity.accountId||typeof raw.isBanned!=='boolean'||!Array.isArray(raw.actions)||raw.actions.length>100)return null;
 const events=raw.actions.flatMap(x=>{const at=stamp(x?.createdAt,now),t=type(x?.type);return t&&at!==null?[{type:t,reportedAt:at}]:[]}).sort((a,b)=>b.reportedAt-a.reportedAt);
 const top=events[0];if(!top||top.reportedAt<identity.latestAt||events.some(e=>e.reportedAt===top.reportedAt&&e.type!==top.type)||raw.isBanned!==(top.type==='ban-report'))return null;
 return {events,profileIcon:raw.profilePicture};
}
function normalizeEvents(rows,now){
 const seen=new Map();for(const e of rows){if(!['ban-report','unban-report'].includes(e?.type)||!Number.isSafeInteger(e.reportedAt)||e.reportedAt<=0||e.reportedAt>now+60000)continue;seen.set(e.type+'|'+e.reportedAt,{type:e.type,reportedAt:e.reportedAt});}return [...seen.values()].sort((a,b)=>a.reportedAt-b.reportedAt);
}
function episodes(rows,now){
 const groups=new Map();for(const e of normalizeEvents(rows,now)){const a=groups.get(e.reportedAt)||[];a.push(e);groups.set(e.reportedAt,a)}
 let ban=null,release=null;const out=[];for(const es of groups.values()){if(es.length!==1)continue;const e=es[0];if(e.type==='ban-report'){if(release){out.push({ban,release});ban=null;release=null;}ban=e}else release=e;}
 if(release)out.push({ban,release});else if(ban)out.push({ban,release:null});
 return out.filter(x=>!x.release||x.release.reportedAt>=now-MONTH).sort((a,b)=>Number(!!a.release)-Number(!!b.release)||(b.release||b.ban).reportedAt-(a.release||a.ban).reportedAt);
}
function compactEvents(rows,now){
 const norm=normalizeEvents(rows,now),latest=norm.at(-1),kept=episodes(norm,now).flatMap(e=>[e.ban,e.release].filter(Boolean));
 // Keep recent contradictory timestamps explicitly, and latest old release as
 // a monotonic tombstone while account remains tracked. Never infer an unban.
 const conflicting=norm.filter(e=>(e.reportedAt>=now-MONTH||e.reportedAt===latest?.reportedAt)&&norm.some(f=>f.reportedAt===e.reportedAt&&f.type!==e.type));
 const all=normalizeEvents([...kept,...conflicting,...(latest?[latest]:[])],now);
 if(all.length<=MAX_EVENTS)return all;
 // Do not split a pair to fit a cap: prioritize latest unresolved and recent pairs.
 const limited=episodes(all,now).slice(0,45).flatMap(e=>[e.ban,e.release].filter(Boolean));
 return normalizeEvents([...limited,...conflicting.slice(-8),...(latest?[latest]:[])],now).slice(-MAX_EVENTS);
}
const latestVerified=(events,now)=>{const xs=normalizeEvents(events,now);for(let i=xs.length-1;i>=0;i--)if(!xs.some(y=>y.reportedAt===xs[i].reportedAt&&y.type!==xs[i].type))return xs[i];return null};
const empty=()=>({schema:1,observedSince:null,checkedAt:null,lastAttempt:null,recentDue:0,sourceStatus:'waiting',accounts:{},capacityLimited:false});
function effective(state,now){
 const s=state?.schema===1?state:empty(),accounts={};
 for(const x of Object.values(s.accounts||{})){
  if(!uid(x?.accountId)||!slug(x.slug)||iconId(x.profileIcon)!==x.accountId||typeof x.name!=='string'||!x.name||x.name.length>100||!Number.isSafeInteger(x.identityAt)||!Array.isArray(x.events))continue;
  const events=compactEvents(x.events,now),latest=latestVerified(events,now);if(!latest)continue;
  if(latest.type==='unban-report'&&latest.reportedAt<now-MONTH)continue;
  accounts[x.accountId]={...x,events};
 }
 return {...s,accounts};
}
function publicView(state,now){
 const s=effective(state,now),rows=[];
 for(const x of Object.values(s.accounts)){for(const e of episodes(x.events,now)){const report=e.release||e.ban;rows.push({slug:x.slug,accountId:x.accountId,profileIcon:x.profileIcon,name:x.name,type:e.release?'unban-report':'ban-report',reportedAt:report.reportedAt,banAt:e.ban?.reportedAt??null,releaseAt:e.release?.reportedAt??null,expiresAt:e.release?e.release.reportedAt+MONTH:null,reportIntervalMs:e.release&&e.ban?e.release.reportedAt-e.ban.reportedAt:null,accountCheckedAt:x.accountCheckedAt||null,identityAt:x.identityAt});}}
 rows.sort((a,b)=>Number(!!a.releaseAt)-Number(!!b.releaseAt)||b.reportedAt-a.reportedAt);return {status:s.checkedAt===null?(s.sourceStatus==='unavailable'?'unavailable':'waiting'):'ok',source:'KickBans',official:false,scope:'verified-japanese-ranking-observations',retentionDays:30,completeHistory:false,shared:true,observedSince:s.observedSince,checkedAt:s.checkedAt,sourceStatus:s.sourceStatus,stale:!s.checkedAt||now-s.checkedAt>300000||s.sourceStatus!=='ok',capacityLimited:s.capacityLimited||rows.length>300,rows:rows.slice(0,300)};
}
async function readJson(fetcher,path,limit,signal){
 const r=await fetcher(BASE+path,{method:'GET',headers:{accept:'application/json'},redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(8000)])});
 if(!r.ok){const retry=Number(r.headers.get('retry-after'));await r.body?.cancel();const e=Error('upstream-http');e.http=r.status;e.retry=Math.max(300000,Number.isFinite(retry)&&retry>0?Math.min(3600000,retry*1000):0);throw e}
 if(!r.body||!/^application\/json(?:;|$)/i.test(r.headers.get('content-type')||'')||Number(r.headers.get('content-length'))>limit){await r.body?.cancel();throw Error('invalid response')}
 const reader=r.body.getReader(),parts=[];let n=0;try{for(;;){const q=await reader.read();if(q.done)break;n+=q.value.length;if(n>limit){await reader.cancel();throw Error('response too large')}parts.push(q.value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(n);let off=0;for(const q of parts){bytes.set(q,off);off+=q.length}return JSON.parse(new TextDecoder().decode(bytes));
}
function createKickBansShared697(db,m,{fetcher=fetch,clock=Date.now,enabled=false}={}){
 let running=false,stopped=false,controller=null,next=0;
 async function identity(x,now){
  return db.tx(async storage=>{const d=await m.readCreatorRecords292(storage,'kick','u'+x.accountId,null,now);
   const q=d?.rows?.find(r=>r?.platform==='kick'&&r.creator==='u'+x.accountId&&r.slug===x.slug&&Number.isSafeInteger(r.lastSeen)&&r.lastSeen<=now);
   if(!q||d.profile?.slug!==x.slug||d.official!=='https://kick.com/'+x.slug)return null;
   const name=typeof q.name==='string'?q.name.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,100):'';
   return {name:name||x.slug,identityAt:q.lastSeen};
  });
 }
 async function tick(){
  if(!enabled||stopped||running||clock()<next)return;running=true;controller=new AbortController();const now=clock();next=now+120000;
  try{
   let s=effective(await db.storage.get(KEY),now);if(now<s.recentDue){next=s.recentDue;return}let recent;
   try{recent=parseRecent(await readJson(fetcher,'/actions/recent',16384,controller.signal),now);}catch(e){s.lastAttempt=now;s.sourceStatus='unavailable';s.recentDue=now+(e.retry||300000);next=s.recentDue;if(!stopped)await db.tx(st=>st.put(KEY,s));return}
   s.lastAttempt=now;s.checkedAt=now;s.observedSince??=now;s.sourceStatus='ok';s.recentDue=now+120000;
   for(const r of recent){
    if(stopped)return;let x=s.accounts[r.accountId];
    if(x&&x.slug!==r.slug)continue;
    if(!x){if(Object.keys(s.accounts).length>=MAX_ACCOUNTS){s.capacityLimited=true;continue;}const known=await identity(r,now);if(!known)continue;x=s.accounts[r.accountId]={...known,slug:r.slug,accountId:r.accountId,profileIcon:r.profileIcon,events:[],accountCheckedAt:null,accountDue:0};}
    x.events=compactEvents([...x.events,r],now);
   }
   // Existing rate cap: no more than two known profiles per cycle, each
   // independently due after at least 15 minutes; no global account scan.
   const due=Object.values(s.accounts).filter(x=>{const l=latestVerified(x.events,now);return l&&(l.type==='ban-report'||l.type==='unban-report'&&l.reportedAt>=now-MONTH&&!episodes(x.events,now).some(e=>e.release?.reportedAt===l.reportedAt&&e.ban)&&!x.accountCheckedAt)&&now>=(x.accountDue||0)}).sort((a,b)=>(a.accountCheckedAt||0)-(b.accountCheckedAt||0)).slice(0,2);
   for(const x of due){if(stopped)return;x.accountDue=now+900000;try{const l=latestVerified(x.events,now),raw=await readJson(fetcher,'/users/'+encodeURIComponent(x.slug),32768,controller.signal),r=parseAccount(raw,{...x,latestAt:l.reportedAt},now);if(r){x.events=compactEvents([...x.events,...r.events],now);x.profileIcon=r.profileIcon;x.accountCheckedAt=now;}}catch(e){if(e.http===403||e.http===429){s.recentDue=now+(e.retry||300000);next=s.recentDue;break;}}}
   if(!stopped)await db.tx(st=>st.put(KEY,effective(s,now)));
  }finally{running=false;controller=null}
 }
 return {tick,read:async()=>enabled?publicView(await db.storage.get(KEY),clock()):{status:'waiting',source:'KickBans',official:false,shared:false,featureReady:false,rows:[]},stop(){stopped=true;controller?.abort()}};
}
module.exports={createKickBansShared697,publicView,parseRecent,parseAccount,episodes,compactEvents,KEY};
