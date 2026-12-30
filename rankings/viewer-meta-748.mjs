// Public programme metadata from the already-read exact selected session.
// Never query upstream here; omit values/identity not explicitly verified.
import {kickNameRow720} from './kick-display-names-720.mjs';
const safeId=v=>typeof v==='string'||typeof v==='number'?(/^[1-9]\d{0,14}$/.test(String(v))?String(v):''):'';
export function viewerCount748(v){if(typeof v==='string'&&/^\d{1,12}$/.test(v))v=Number(v);return Number.isSafeInteger(v)&&v>=0&&v<=999999999999?v:undefined;}
const text=v=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,80):'';
const stamp=(v)=>Number.isSafeInteger(v)&&v>0;
function timestamp(v){if(typeof v==='number'||/^\d{10,13}$/.test(String(v||''))){const n=Number(v);return Number.isSafeInteger(n)&&n>1e9?n<1e12?n*1000:n:NaN;}return typeof v==='string'?Date.parse(/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d+)?$/.test(v)?v.replace(' ','T')+'Z':v):NaN;}
export function kickUid748(c){const raw=[c?.user_id,c?.user?.id].filter(x=>x!==null&&x!==undefined&&x!=='');if(!raw.length)return '';const ids=raw.map(safeId);return ids.every(x=>x&&x===ids[0])?ids[0]:'';}
export function kickProfilePicture748(raw,uid){
 if(!safeId(uid)||typeof raw!=='string'||raw.length>512)return '';
 try{const u=new URL(raw),m=/^\/images\/user\/([1-9]\d{0,14})\/profile_image\/(?:conversion\/)?[a-z0-9_-]{1,160}\.(?:webp|png|jpe?g)$/i.exec(u.pathname);return u.origin==='https://files.kick.com'&&!u.username&&!u.password&&!u.search&&!u.hash&&m?.[1]===String(uid)?u.href:'';}catch{return '';}
}
function pickCount(...values){const valid=values.map(viewerCount748).filter(x=>x!==undefined);return valid.length&&valid.every(x=>x===valid[0])?valid[0]:undefined;}
export function nicoCounts748(p,additional={}){
 const s=p?.statistics??p?.stats??additional?.statistics??{};
 const visitors=pickCount(s.watchCount,s.visitorCount,s.viewCount,p?.watchCount),comments=pickCount(s.commentCount,s.comments,p?.commentCount);
 return {...(visitors!==undefined?{visitors}:{}),...(comments!==undefined?{comments}:{})};
}
export function nicoHistoryCounts748(p,row){
 // The official broadcast-history resource uses {statistics:{viewers:{value},comments:{value}}}
 // and its viewers are the programme cumulative visitor total, not simultaneous viewers.
 const counts=nicoCounts748(p),s=row?.statistics||{};
 const visitors=pickCount(counts.visitors,s.viewers?.value),comments=pickCount(counts.comments,s.comments?.value);
 return {...(visitors!==undefined?{visitors}:{}),...(comments!==undefined?{comments}:{})};
}
export function nicoViewerMeta748(p,data,detail,observedAt,start){
 if(!detail?.publicViewer||!stamp(start)||!stamp(observedAt)||start>observedAt)return undefined;
 const supplier=p?.supplier??p?.programProvider??p?.provider??data?.supplier??data?.programProvider??{};
 const kinds=[p?.providerType,supplier.programProviderType,supplier.supplierType,supplier.type].filter(v=>typeof v==='string').map(v=>v.toLowerCase());
 const user= safeId(detail.historyOwner),channel=safeId(detail.channelOwner);
 const exactUser=/^https:\/\/www\.nicovideo\.jp\/user\/([1-9]\d{0,14})$/.exec(detail.profileUrl||'')?.[1];
 let identity={};if(detail.providerKind==='user'&&user&&exactUser===user&&!channel&&!kinds.some(k=>k==='channel'||k==='official'))identity={kind:'user',userId:user};
 else if(detail.providerKind==='channel'&&channel&&!user&&!kinds.includes('user'))identity={kind:kinds.includes('official')?'official':'channel',channelId:'ch'+channel};
 const name=text(detail.name);
 return {observedAt,start,...nicoCounts748(p,data),...identity,...(name?{name}:{})};
}
export function kickViewerMeta748(c,id,start,observedAt){
 const live=c?.livestream;if(!live||c?.slug?.toLowerCase()!==id||live.is_live===false||c.is_live===false||!stamp(start)||!stamp(observedAt)||start>observedAt||timestamp(live.start_time??live.created_at??live.started_at)!==start)return undefined;
 const viewers=viewerCount748(live.viewer_count),uid=kickUid748(c),profilePicture=kickProfilePicture748(c.user?.profile_pic,uid),name=text(kickNameRow720({id,viewerBroadcasterId288:uid,name:text(c.user?.username),profilePicture}).name);
 return {observedAt,start,...(viewers!==undefined?{viewers}:{}),...(uid?{userId:uid}:{}),...(uid&&name?{name}:{}),...(profilePicture?{profilePicture}:{})};
}
export function validateViewerMeta748(p,m,start,now=Date.now()){
 if(!m||!stamp(start)||m.start!==start||!stamp(m.observedAt)||m.observedAt<start||m.observedAt>now||now-m.observedAt>90000)return undefined;
 const result={observedAt:m.observedAt,start};const name=text(m.name);if(name)result.name=name;
 if(p==='nico'){
  for(const k of ['visitors','comments']){const x=viewerCount748(m[k]);if(x!==undefined)result[k]=x;}
  const user=safeId(m.userId),ch=/^ch([1-9]\d{0,14})$/.exec(m.channelId||'')?.[1];
  if(m.kind==='user'&&user&&!ch){result.kind='user';result.userId=user;}
  else if(['channel','official'].includes(m.kind)&&ch&&!user){result.kind=m.kind;result.channelId='ch'+ch;}
 }else if(p==='kick'){
  const v=viewerCount748(m.viewers),uid=safeId(m.userId);if(v!==undefined)result.viewers=v;if(uid){result.userId=uid;const picture=kickProfilePicture748(m.profilePicture,uid);if(picture)result.profilePicture=picture;}
 }else return undefined;
 return Object.keys(result).length>2?result:undefined;
}
