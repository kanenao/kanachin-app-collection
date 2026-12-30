// Selected programme state only, using the existing read-only official metadata.
import {kickUid748} from './viewer-meta-748.mjs';
const uid=v=>typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v)?v:'';
function timestamp774(v){if(typeof v==='number'||/^\d{10,13}$/.test(String(v||''))){const n=Number(v);return Number.isSafeInteger(n)&&n>1e9?(n<1e12?n*1000:n):null;}if(typeof v==='string'&&/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)?$/.test(v)){const n=Date.parse(/(?:Z|[+-]\d\d:\d\d)$/.test(v)?v:v.replace(' ','T')+'Z');return Number.isSafeInteger(n)?n:null;}return null;}
export function kickProgramState774(c,id,at){
 const account=kickUid748(c);if(c?.slug?.toLowerCase()!==id||!/^[a-z0-9_-]{1,40}$/.test(id)||!uid(account)||!Number.isSafeInteger(at))return null;
 const live=c.livestream,start=timestamp774(live?.start_time??live?.created_at??live?.started_at);
 if(live&&live.is_live!==false&&c.is_live!==false&&start&&start<=at)return {state:'live',p:'kick',id,checkedAt:at,start,creator:{uid:account}};
 if((live===null&&c.is_live!==true)||(c.is_live===false&&(!live||live.is_live===false))||(live?.is_live===false&&c.is_live!==true))return {state:'offline',p:'kick',id,checkedAt:at,creator:{uid:account}};
 return null;
}
function nicoOwner774(p){
 const o=p?.supplier??p?.programProvider??p?.provider??{},declared=String(o.programProviderId??o.supplierId??o.id?.value??o.id??''),type=String(o.supplierType??o.programProviderType??o.type??'').toLowerCase(),kind=String(p?.providerType||'').toLowerCase();
 if(type==='user'&&!['channel','official'].includes(kind)&&uid(declared)){
  const urls=[o.pageUrl,o.url,o.userPageUrl,o.profileUrl].filter(x=>typeof x==='string'&&x);
  if(urls.some(x=>!/^(?:https?):\/\/(?:www\.)?nicovideo\.jp\/user\/[1-9]\d{0,14}\/?(?:[?#][^\s]*)?$/.test(x)||x.match(/\/user\/(\d+)/)?.[1]!==declared))return null;
  return {kind:'user',userId:declared};
 }
 if(['official','channel'].includes(kind)||type==='channel'||type==='official'){
  const ids=new Set();const d=uid(declared.replace(/^ch/,''));if(d&&['channel','official'].includes(type))ids.add(d);
  for(const x of [o.pageUrl,o.url,o.channelPageUrl]){if(typeof x==='string'&&x){const m=/^https:\/\/ch\.nicovideo\.jp\/ch([1-9]\d{0,14})(?:[/?#]|$)/.exec(x);if(m)ids.add(m[1]);}}
  if(ids.size===1)return {kind:kind==='official'?'official':'channel',channelId:'ch'+[...ids][0]};
 }
 return null;
}
export function nicoProgramState774(html,id,at){
 if(typeof html!=='string'||html.length>3500000||!/^lv\d{5,15}$/.test(id)||!Number.isSafeInteger(at))return null;
 for(const tag of html.matchAll(/<[^>]+\bid\s*=\s*(["'])embedded-data\1[^>]*>/gi)){
  const attr=tag[0].match(/\bdata-props\s*=\s*(["'])([\s\S]*?)\1/i)?.[2];if(!attr)continue;
  try{const d=JSON.parse(attr.replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&")),p=d?.program;
   if(!p||String(p.nicoliveProgramId??p.programId??p.liveId??p.id?.value??p.id)!==id||p.isPrivate===true||p.isTest===true||p.isFollowerOnly===true)continue;
   const states=new Set();for(const v of [p.schedule?.status,p.liveStatus,p.status]){const raw=String(v??'').toUpperCase(),state=['ON_AIR','ONAIR','LIVE','ON AIR'].includes(raw)?'live':raw==='ENDED'?'ended':raw==='RELEASED'?'scheduled':null;if(state)states.add(state);}if(states.size!==1)return null;const state=[...states][0];const start=timestamp774(p.schedule?.beginTime??p.beginTime??p.beginAt??p.startTime??p.startedAt);if(state==='live'&&(!start||start>at))return null;
   const creator=nicoOwner774(p);return {state,p:'nico',id,checkedAt:at,...(start?{start}:{}),...(creator?{creator}:{})};
  }catch{}
 }
 return null;
}
export function validateProgramState774(d,p,id,now){
 if(!d||d.p!==p||d.id!==id||!Number.isSafeInteger(d.checkedAt)||d.checkedAt>now+1000||now-d.checkedAt>90000)return null;
 if(p==='kick'?!['live','offline'].includes(d.state):p==='nico'?!['live','ended','scheduled'].includes(d.state):true)return null;
 if(d.state==='live'&&(!Number.isSafeInteger(d.start)||d.start<=0||d.start>d.checkedAt))return null;
 const c=d.creator,creator=p==='kick'&&uid(c?.uid)?{uid:c.uid}:p==='nico'&&c?.kind==='user'&&uid(c.userId)&&!c.channelId?{kind:'user',userId:c.userId}:p==='nico'&&['official','channel'].includes(c?.kind)&&/^ch[1-9]\d{0,14}$/.test(c.channelId||'')&&!c.userId?{kind:c.kind,channelId:c.channelId}:null;
 if(p==='kick'&&!creator)return null;
 return {state:d.state,p,id,checkedAt:d.checkedAt,...(Number.isSafeInteger(d.start)&&d.start>0?{start:d.start}:{}),...(creator?{creator}:{})};
}
