import {saveCreatorDirectory307} from './creator-search.mjs';
// Public creator identity and observed programme records. Never key by display name.
const uid=x=>/^[1-9]\d{0,14}$/.test(String(x??''))?String(x):'';
const slug=x=>typeof x==='string'&&/^[a-z0-9_-]{1,40}$/.test(x);
const count=x=>Number.isSafeInteger(x)&&x>=0?x:null;
const stamp=x=>typeof x==='number'?x:Date.parse(x);
const str=(x,n=250)=>typeof x==='string'?x.trim().slice(0,n):'';
export function creatorKey292(p,r){
 if(p==='kick')return slug(r?.id)?(uid(r.viewerBroadcasterId288)?'u'+uid(r.viewerBroadcasterId288):'s'+r.id):'';
 if(p!=='nico'||!r)return '';
 const url=String(r.profileUrl||r.publicProfile?.url||''),u=/^https:\/\/(?:www\.)?nicovideo\.jp\/user\/([1-9]\d{0,14})(?:\/live_programs)?\/?$/.exec(url)?.[1]||'',c=/^https:\/\/ch\.nicovideo\.jp\/ch([1-9]\d{0,14})\/?$/.exec(url)?.[1]||'',channel=uid(String(r.channelId||'').replace(/^ch/,'')),user=uid(r.userId);
 if(channel||c||['channel','official'].includes(String(r.providerKind||'').toLowerCase()))return (channel&&c&&channel!==c)||u?'':channel||c?'c'+(channel||c):'';
 return user&&u&&user!==u?'':user||u?'u'+(user||u):'';
}
export const validCreator292=(p,id)=>p==='nico'?/^[uc][1-9]\d{0,14}$/.test(id||''):p==='kick'?/^(?:u[1-9]\d{0,14}|s[a-z0-9_-]{1,40})$/.test(id||''):false;
export function creatorOfficial292(p,id,kickSlug){
 if(!validCreator292(p,id))return '';
 if(p==='nico')return id[0]==='c'?'https://ch.nicovideo.jp/ch'+id.slice(1):'https://www.nicovideo.jp/user/'+id.slice(1);
 return slug(kickSlug)?'https://kick.com/'+kickSlug:id[0]==='s'?'https://kick.com/'+id.slice(1):'';
}
const PREFIX='creator-record-292:';
const prefix=(p,id)=>PREFIX+p+':'+id+':';
function recordKey(q){return prefix(q.platform,q.creator)+(q.platform==='nico'?q.program.slice(2).padStart(15,'0'):String(q.startedAt).padStart(15,'0'));}
export function creatorObservation292(p,frame,now=Date.now()){
 const a=stamp(frame?.fetchedAt);if(frame?.home!==true||frame.status!=='ok'||frame.stale||!Number.isSafeInteger(a)||a>now||now-a>180000||!Array.isArray(frame.entries))return [];
 const rows=frame.entries.slice(0,p==='nico'?100:50).flatMap((r,i)=>{
  const creator=creatorKey292(p,r),start=stamp(r.startedAt),at=p==='kick'?r.viewerObservedAt287:a;
  if(!creator||r.creatorRecordEligible292===false||r.stale||r.held||r.live===false||!Number.isSafeInteger(start)||start<=0||!Number.isSafeInteger(at)||at<start||at>now||now-at>180000)return [];
  if(p==='nico'&&!/^lv\d{5,15}$/.test(r.id)||p==='kick'&&(r.viewerObservationVerified287!==true||count(r.viewers)===null))return [];
  const metrics={};const add=(k,v)=>{if(count(v)!==null)metrics[k]=v;};
  if(p==='nico'){for(const k of ['visitors','comments','gift','advertising'])add(k,r[k]);if(Number.isSafeInteger(r.nicoConcurrentEstimate?.at)&&r.nicoConcurrentEstimate.at>=start&&r.nicoConcurrentEstimate.at<=now&&now-r.nicoConcurrentEstimate.at<=180000)add('estimatedConcurrent',r.nicoConcurrentEstimate.value);}
  else{add('viewers',r.viewers);const t=stamp(r.webhookChatSampledAt);if(r.chatSubscriptionVerified&&Number.isSafeInteger(t)&&t>=start&&t<=now&&now-t<=45000){if(r.webhookChatWindowSeconds===30)add('receivedComments30',r.webhookChatReceived);if(r.webhookActiveWindowSeconds===600)add('active600',r.webhookActiveReceived);}}
  const image=p==='kick'&&/^https:\/\/files\.kick\.com\/images\/user\/\d+\/profile_image\/[a-zA-Z0-9_./-]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s]*)?$/.test(r.profilePicture||'')?r.profilePicture:p==='nico'&&/^https:\/\/(?:img\.nicoprofile\.nimg\.jp|secure-dcdn\.cdn\.nimg\.jp)\/[^<>\s]+$/.test(r.publicProfile?.avatar||'')?r.publicProfile.avatar:'';
  return [{platform:p,creator,program:r.id,slug:p==='kick'?r.id:'',name:str(r.name,100)||r.id,title:str(r.title),startedAt:start,at,rank:i+1,metrics,avatar:image}];
 });
 // Save comparable per-program rankings at each observed snapshot, independently of creator/day aggregates.
 const source=new Map(frame.entries.map(r=>[r.id,r]));
 const keys=p==='nico'?['estimatedConcurrent','visitors','comments','gift','advertising']:['viewers','receivedComments30','active600'];
 for(const q of rows)q.metricRanks={};
 for(const metric of keys){
  const sorted=rows.filter(q=>count(q.metrics[metric])!==null&&!(metric==='gift'&&source.get(q.program)?.nicoGiftEnabled===false)).sort((a,b)=>b.metrics[metric]-a.metrics[metric]||a.rank-b.rank);
  let rank=0,prior=null;for(let i=0;i<sorted.length;i++){const q=sorted[i],value=q.metrics[metric];if(i===0||value!==prior)rank=i+1;prior=value;q.metricRanks[metric]={rank,compared:sorted.length};}
 }
 return rows;
}
function validRecord(q,p,now){
 return q?.platform===p&&validCreator292(p,q.creator)&&Number.isSafeInteger(q.startedAt)&&q.startedAt>0&&Number.isSafeInteger(q.at)&&q.at>=q.startedAt&&q.at<=now&&now-q.at<=180000&&Number.isInteger(q.rank)&&q.rank>=1&&q.rank<=100&&(p==='nico'?/^lv\d{5,15}$/.test(q.program):slug(q.program)&&q.slug===q.program)&&q.metrics&&Object.values(q.metrics).every(x=>count(x)!==null);
}
// A single batch per 3 minutes per service; rereads don't create fictitious samples.
// Stable programme ID (Nico) / numeric broadcaster and session start (Kick). No TTL.
export async function saveCreatorObservations292(storage,p,rows,now=Date.now()){
 if(!['nico','kick'].includes(p)||!Array.isArray(rows))return 0;
 const throttle='creator-last-write-292:'+p,prior=await storage.get(throttle);
 if(Number.isSafeInteger(prior)&&now-prior<150000)return 0;
 const good=rows.slice(0,p==='nico'?100:50).filter(q=>validRecord(q,p,now)),by=new Map();
 for(const q of good){const k=recordKey(q);if(!by.has(k)||by.get(k).at<q.at)by.set(k,q);}
 if(!by.size)return 0;
 const old=await storage.get([...by.keys()]),write={};let saved=0;
 for(const [k,q] of by){const prev=old.get(k);if(prev&&prev.lastSeen>=q.at)continue;const metrics={...(prev?.metrics||{})};
  for(const [name,value] of Object.entries(q.metrics)){const m=metrics[name],priorSamples=Number.isSafeInteger(m?.averageSamples)&&m.averageSamples>0?m.averageSamples:count(m?.last)!==null?1:0,priorSum=Number.isFinite(m?.sum)&&m.sum>=0?m.sum:priorSamples?(m.last??0):0,sum=priorSum+value,n=priorSamples+1;metrics[name]={last:value,peak:Math.max(m?.peak??value,value),at:q.at,average:Math.round(sum/n*10)/10,averageSamples:n,sum};}
  const rankings={...(prev?.rankings||{})};
  for(const [name,r] of Object.entries(q.metricRanks||{})){if(!Object.hasOwn(q.metrics,name)||!Number.isSafeInteger(r?.rank)||!Number.isSafeInteger(r?.compared)||r.rank<1||r.rank>r.compared||r.compared>100)continue;
   const old=rankings[name];rankings[name]={bestRank:Math.min(old?.bestRank??r.rank,r.rank),lastRank:r.rank,bestAt:!old||r.rank<old.bestRank?q.at:old.bestAt,lastAt:q.at,compared:r.compared};}
  write[k]={platform:p,creator:q.creator,program:q.program,slug:q.slug,name:q.name,title:q.title,avatar:q.avatar||prev?.avatar||'',startedAt:prev?.startedAt??q.startedAt,firstSeen:prev?.firstSeen??q.at,lastSeen:q.at,samples:(prev?.samples||0)+1,bestRank:Math.min(prev?.bestRank??q.rank,q.rank),lastRank:q.rank,metrics,rankings};
  saved++;
 }
 if(saved){write[throttle]=now;await storage.put(write);await saveCreatorDirectory307(storage,p,Object.values(write).filter(r=>r?.creator),now);}return saved;
}
export function validCreatorCursor292(p,id,c){return typeof c==='string'&&c.startsWith(prefix(p,id))&&/^\d{15}$/.test(c.slice(prefix(p,id).length));}
export async function readCreatorRecords292(storage,p,id,cursor=null,now=Date.now()){
 if(!validCreator292(p,id)||cursor!==null&&!validCreatorCursor292(p,id,cursor))throw Error('invalid creator');
 const opts={prefix:prefix(p,id),reverse:true,limit:21};if(cursor)opts.end=cursor;
 const raw=[...(await storage.list(opts)).entries()],page=raw.slice(0,20),rows=page.map(([,q])=>q).sort((a,b)=>b.startedAt-a.startedAt),latest=rows.slice().sort((a,b)=>b.lastSeen-a.lastSeen)[0];
 let profile=latest;if(cursor){const top=[...(await storage.list({prefix:prefix(p,id),reverse:true,limit:1})).values()][0];if(top)profile=top;}
 const official=creatorOfficial292(p,id,profile?.slug);
 return {status:'ok',platform:p,id,profile:profile?{name:profile.name,slug:profile.slug,avatar:profile.avatar,official,lastSeen:profile.lastSeen}:null,official,rows,nextCursor:raw.length>20?page.at(-1)[0]:null,retention:'no-expiry',checkedAt:now};
}
// Exact key lookup for any paginated official history: no scan of the most recent 20 records.
export async function matchOfficialRanks299(storage,p,id,handle,rows){
 if(!validCreator292(p,id)||!Array.isArray(rows)||p==='kick'&&!slug(handle))throw Error('invalid creator');
 const entries=[];
 for(const r of rows.slice(0,p==='nico'?20:100)){
  if(p==='nico'&&!/^lv\d{5,15}$/.test(r?.program||''))continue;
  if(p==='kick'&&(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(r?.program||'')||!Number.isSafeInteger(r.startedAt)||r.startedAt<=0))continue;
  entries.push([r,recordKey({platform:p,creator:id,program:r.program,startedAt:r.startedAt})]);
 }
 if(!entries.length)return [];
 const found=await storage.get([...new Set(entries.map(x=>x[1]))]),out=[];
 for(const [r,key] of entries){const q=found.get(key);if(!q||q.platform!==p||q.creator!==id)continue;
  if(p==='nico'&&q.program!==r.program||p==='kick'&&(q.startedAt!==r.startedAt||id[0]==='s'&&q.slug!==handle))continue;
  out.push({program:r.program,ranking:{startedAt:q.startedAt,firstSeen:q.firstSeen,lastSeen:q.lastSeen,samples:q.samples,bestRank:q.bestRank,lastRank:q.lastRank,metrics:q.metrics||{},rankings:q.rankings||{}}});
 }
 return out;
}
const isoSeconds=x=>Number.isSafeInteger(x?.seconds)&&x.seconds>0?x.seconds*1000:null;
// Official availability metadata only. Never obtain or store media URLs, cookies or recordings.
export function nicoArchive356(r,live,now=Date.now()){
 const t=r.timeshiftSetting,until=isoSeconds(t?.endTime),reservationDeadline=isoSeconds(t?.reservationDeadline);
 const state=live?'live':t===null?'no-timeshift':!t?'unknown':t.status==='CLOSED'||until!==null&&until<=now?'expired':t.status==='OPENED'&&until!==null&&until>now?'available-period':t.status==='BEFORE_OPEN'?'scheduled':'unknown';
 return {kind:'nico-timeshift',state,until,reservationDeadline,reservationRequired:t?.requirement==='RESERVATION',loginRequired:r.audienceLimitation?.loginLimitation==='LOGGED_IN',memberOnly:Array.isArray(r.features?.enabledList)&&r.features.enabledList.includes('MEMBER_ONLY'),checkedAt:now};
}
// Prefer the official listing's compact per-program image, not the provider's avatar.
export function nicoHistoryThumbnail298(row){
 if(row?.socialGroup?.isSafeThumbnail?.value===false||row?.socialGroup?.isSafeThumbnail===false)return null;
 const t=row?.thumbnail,l=t?.listing,s=t?.screenshot;
 for(const raw of [l?.middle,s?.small,l?.large,s?.middle,l?.xlarge,s?.large,s?.micro]){
  const value=typeof raw==='string'?raw:raw?.value;
  if(typeof value!=='string'||value.length>1500)continue;
  try{const u=new URL(value);
   if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!(/^(?:nicolive\.cdn\.nimg\.jp|secure-dcdn\.cdn\.nimg\.jp|asset\d{0,2}\.dlive\.nicovideo\.jp)$/.test(u.hostname))||! /\.(?:jpe?g|png|webp)$/i.test(u.pathname))continue;
   return u.href;
  }catch{}
 }
 return null;
}
// Only matched public RELEASED rows. A full history page can prove coverage of its future prefix
// only if a valid past/live row follows the future rows; never infer unknown future rows.
export function nicoReservedRows587(payload,id,now=Date.now()){
 if(!validCreator292('nico',id)||payload?.meta?.status!==200||!Array.isArray(payload?.data?.programsList)||payload.data.programsList.length>20)return null;
 const expected=id.slice(1),data=payload.data.programsList,rows=[],seen=new Set();let boundary=false,complete=true;
 for(const r of data){const p=r?.program,owner=r?.programProvider,program=r?.id?.value,at=isoSeconds(p?.schedule?.beginTime),type=owner?.type,state=p?.schedule?.status;
  if(r?.publicStatus!==0||String(owner?.programProviderId?.value)!==expected||!(id[0]==='u'?['COMMUNITY','USER'].includes(type):['CHANNEL','OFFICIAL'].includes(type))||!/^lv\d{5,15}$/.test(program||'')||!at||seen.has(program)){complete=false;continue;}
  seen.add(program);
  if(state==='RELEASED'){if(boundary)complete=false;rows.push({id:program,owner:id,status:'scheduled',start:at,name:str(owner.name,100),title:str(p.title),url:'https://live.nicovideo.jp/watch/'+program});}
  else if(['ENDED','ON_AIR'].includes(state)&&at<=now)boundary=true;
  else complete=false;
 }
 if(!boundary&&payload.data.hasNext!==false)complete=false;
 return {id,complete,rows,source:'ニコニコ公式公開予約枠'};
}

export function nicoOfficialHistory292(payload,id,now=Date.now()){
 if(!validCreator292('nico',id)||payload?.meta?.status!==200||!Array.isArray(payload?.data?.programsList))return null;
 const expected=id.slice(1),rows=[];
 if(payload.data.programsList.length&&!payload.data.programsList.some(r=>String(r.programProvider?.programProviderId?.value)===expected))return null;
 for(const r of payload.data.programsList.slice(0,20)){
  const p=r.program,owner=r.programProvider,program=r.id?.value,at=isoSeconds(p?.schedule?.beginTime),type=owner?.type;
  if(r.publicStatus!==0||String(owner?.programProviderId?.value)!==expected||!(id[0]==='u'?type==='COMMUNITY'||type==='USER':type==='CHANNEL'||type==='OFFICIAL')||!/^lv\d{5,15}$/.test(program||'')||!at||at>now||!['ENDED','ON_AIR'].includes(p?.schedule?.status))continue;
  const ended=p.schedule.status==='ENDED',end=ended?isoSeconds(p.schedule.endTime):null;
  rows.push({program,title:str(p.title),startedAt:at,endedAt:end&&end>=at&&end<=now?end:null,live:!ended,visitors:count(r.statistics?.viewers?.value),comments:count(r.statistics?.comments?.value),thumbnailUrl:nicoHistoryThumbnail298(r),archive:nicoArchive356(r,!ended,now),url:'https://live.nicovideo.jp/watch/'+program});
 }
 return {name:str(payload.data.programsList.find(r=>String(r.programProvider?.programProviderId?.value)===expected)?.programProvider?.name,100),rows,hasNext:payload.data.hasNext===true,source:'ニコニコ公式公開番組履歴',reserved587:nicoReservedRows587(payload,id,now)};
}
function nextQueries292(html,marker){
 let stream='';for(const m of html.matchAll(/self\.__next_f\.push\((\[1,"(?:\\.|[^"\\])*"\])\)<\/script>/g)){try{stream+=JSON.parse(m[1])[1];}catch{}}
 const out=[];for(let i=stream.indexOf(marker);i>=0;i=stream.indexOf(marker,i+marker.length)){let depth=0,quote=false,escape=false,end=i;
  for(;end<stream.length;end++){const c=stream[end];if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quote=false;continue;}if(c==='"')quote=true;else if(c==='{')depth++;else if(c==='}'&&--depth===0){end++;break;}}
  try{out.push(JSON.parse(stream.slice(i,end)));}catch{}
 }return out;
}
// Official Kick public VOD listing supplies a per-video thumbnail URL, not a channel avatar.
// Bind the UUID and frame number in the path to the same verified video record.
export function kickHistoryThumbnail399(row){
 const program=row?.id,t=row?.thumbnail,raw=t?.src;
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(program||'')||!Number.isSafeInteger(t?.frame_ms)||t.frame_ms<0||typeof raw!=='string'||raw.length>2000)return null;
 try{const u=new URL(raw);
  if(u.protocol!=='https:'||u.hostname!=='web.kick.com'||u.username||u.password||u.port||u.hash||u.pathname!=='/api/v1/videos/'+program+'/thumbnails/'+t.frame_ms+'.jpeg')return null;
  if(u.search&&!/^\?cwt=[A-Za-z0-9_-]{1,1500}$/.test(u.search))return null;
  return u.href;
 }catch{return null;}
}
export function kickOfficialHistory292(html,id,handle,now=Date.now()){
 if(!validCreator292('kick',id)||!slug(handle)||typeof html!=='string'||html.length>6000000||!/<\/html\s*>\s*$/i.test(html))return null;
 const canonical=[...html.matchAll(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi)].map(m=>m[0].match(/\bhref=["']([^"']+)["']/i)?.[1]);
 if(canonical.length!==1||canonical[0]?.replace(/\/$/,'')!=='https://kick.com/'+handle+'/videos')return null;
 const q=nextQueries292(html,'{"queryKey":["Channel","info",'+JSON.stringify(handle)+']').map(q=>q.state?.data).filter(d=>d?.slug===handle&&Number.isSafeInteger(d.id)&&d.id>0&&!d.is_banned&&!d.is_reserved);
 if(q.length!==1)return null;const ch=q[0],owner=/^https:\/\/files\.kick\.com\/images\/user\/([1-9]\d{0,14})\/profile_image\//.exec(ch.user?.profile_pic||'')?.[1];
 if(id[0]==='u'&&owner!==id.slice(1)||id[0]==='s'&&id.slice(1)!==handle)return null;
 const d=nextQueries292(html,'{"queryKey":["WebVideo","lists",'+ch.id+']').map(q=>q.state?.data?.data).filter(Array.isArray);if(d.length!==1)return null;
 const rows=[];for(const r of d[0].slice(0,100)){const at=stamp(r.start_time),program=r.id;if(r.status!=='public'||r.channel?.id!==ch.id||r.channel?.slug!==handle||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(program||'')||!Number.isSafeInteger(at)||at<=0||at>now||typeof r.is_live!=='boolean')continue;
  rows.push({program,title:str(r.title),startedAt:at,live:r.is_live,duration:r.is_live?null:count(r.duration),vodViews:r.is_live?null:count(r.viewer_count),thumbnailUrl:kickHistoryThumbnail399(r),archive:{kind:'kick-vod',state:r.is_live?'live':'public-vod',checkedAt:now},url:'https://kick.com/'+handle+'/videos/'+program});}
 return {name:handle,rows,hasNext:false,source:'Kick公式公開VOD一覧（公開中のみ）'};
}
