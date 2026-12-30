// A creator's fixed page resolves the current public broadcast only. No capture,
// media URLs, archived comment bodies or private profile records.
import {kickNameRow720} from './kick-display-names-720.mjs';
import {makeKeyedSnapshotGate812} from './snapshot-gate-780.mjs';
import {nicoHistoryCounts748,kickUid748,kickProfilePicture748,kickViewerMeta748} from './viewer-meta-748.mjs';
export function watchCreatorTarget741(path){
 const user=/^\/KANACHINTV\/watch\/user\/([1-9]\d{0,14})\/?$/.exec(path);if(user)return {p:'nico',id:'u'+user[1]};
 const m=/^\/KANACHINTV\/creator\/(nico|kick)\/([a-z0-9_-]{1,41})\/?$/.exec(path);
 if(!m)return null;
 const [,p,id]=m;
 if(p==='nico'?!/^[uc][1-9]\d{0,14}$/.test(id):!/^[a-z0-9_-]{1,40}$/.test(id)||['events','browse','categories','login','signup','settings','search','dashboard','privacy','terms','about','following','videos','clips','api'].includes(id))return null;
 return {p,id};
}
export function watchCreatorHref741(r){
 if(r?.p==='kick'&&/^[a-z0-9_-]{1,40}$/.test(r.id||''))return '/KANACHINTV/creator/kick/'+r.id;
 if(r?.p!=='nico')return null;
 const user=String(r.userId||r.channel||''),ch=String(r.channelId||r.channel||'').replace(/^ch/,'');
 if(r.kind==='user'&&/^[1-9]\d{0,14}$/.test(user)&&!r.channelId)return '/KANACHINTV/watch/user/'+user;
 if(['official','channel'].includes(r.kind)&&/^[1-9]\d{0,14}$/.test(ch)&&!r.userId)return '/KANACHINTV/creator/nico/c'+ch;
 return null;
}
export function nicoFixedAddress743(raw){
 if(typeof raw!=='string'||raw.length>300)return null;
 try{const u=new URL(raw.trim());if(u.protocol!=='https:'||u.hostname!=='live.nicovideo.jp'||u.username||u.password||u.port)return null;const m=/^\/watch\/user\/([1-9]\d{0,14})\/?$/.exec(u.pathname);return m?'/KANACHINTV/watch/user/'+m[1]:null;}catch{return null;}
}
const label=(v,n=160)=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,n):'';
function timestamp(v){if(typeof v==='number'||/^\d{10,13}$/.test(String(v||''))){const x=Number(v);return Number.isSafeInteger(x)&&x>1e9?x<1e12?x*1000:x:NaN;}return typeof v==='string'?Date.parse(/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d+)?$/.test(v)?v.replace(' ','T')+'Z':v):NaN;}
export function nicoCreatorLive741(d,id,now,observedAt=now){
 if(d?.meta?.status!==200||!Array.isArray(d.data?.programsList)||d.data.programsList.length>20)return null;
 const owner=id.slice(1),kind=id[0],rows=[],seen=new Set(),ended=[];let name='',matched=0,uncertain=false;
 for(const r of d.data.programsList){
  const o=r?.programProvider,p=r?.program,pr=r?.id?.value,t=o?.type;
  if(String(o?.programProviderId?.value)!==owner||!(kind==='u'?['COMMUNITY','USER'].includes(t):['CHANNEL','OFFICIAL'].includes(t)))continue;
  matched++;name||=label(o.name);if(r.publicStatus!==0)continue;if(p?.schedule?.status==='ENDED'&&/^lv\d{5,15}$/.test(pr||''))ended.push(pr);if(p?.schedule?.status!=='ON_AIR')continue;
  const start=timestamp(p.schedule.beginTime),end=timestamp(p.schedule.endTime);
  if(!/^lv\d{5,15}$/.test(pr||'')||!Number.isSafeInteger(start)||start>now||seen.has(pr)){uncertain=true;continue;}
  seen.add(pr);rows.push({id:pr,name,title:label(p.title,300),startedAt:new Date(start).toISOString(),scheduledEndAt:Number.isSafeInteger(end)&&end>start&&end-start<=7*86400000?new Date(end).toISOString():null,providerKind:kind==='u'?'user':t==='OFFICIAL'?'official':'channel',...(kind==='u'?{userId:owner}:{channelId:'ch'+owner}),...nicoHistoryCounts748(p,r),observedAt,live:true});
 }
 if(!matched||uncertain&&!rows.length)return null;
 return {name:name||id,rows,status:rows.length?'live':'not-found',partial:uncertain||d.data.hasNext!==false,ended,source:'ニコニコ公式公開番組履歴'};
}
// Channel artwork differs from the offline player artwork and the user avatar.
export function kickChannelBanner759(c){
 const id=String(c?.id??''),raw=c?.banner_image?.url;
 if(!/^[1-9]\d{0,14}$/.test(id)||typeof raw!=='string'||raw.length>350)return null;
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.hostname!=='files.kick.com'||u.username||u.password||u.port||u.search||u.hash)return null;
  if(!new RegExp('^/images/channel/'+id+'/banner_image/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\\.(?:jpe?g|png|webp|avif))?$','i').test(u.pathname)||u.href!==raw)return null;return {channelId:id,url:u.href};
 }catch{return null;}
}
// Only the public fields of the same official channel owner. Never forward arbitrary URLs.
export function kickCreatorAbout761(c,uid){
 const u=c?.user;if(!u||String(u.id??'')!==uid)return null;
 const bio=typeof u.bio==='string'?u.bio.replace(/\r\n?/g,'\n').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,1000):'';
 const links=[];
 for(const [service,pattern] of [['twitter',/^[A-Za-z0-9_]{1,15}$/],['instagram',/^[A-Za-z0-9_][A-Za-z0-9_.]{0,29}$/],['youtube',/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,39}$/],['tiktok',/^[A-Za-z0-9_][A-Za-z0-9_.]{0,23}$/],['facebook',/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,79}$/]]){
  const h=typeof u[service]==='string'?u[service].trim().replace(/^@/,''):'';
  if(pattern.test(h)&&h!=='.'&&h!=='..')links.push({service,handle:h});
 }
 return {bio,links};
}
export function kickCreatorLive741(d,id,now,observedAt=now){
 const c=d?.data&&typeof d.data==='object'&&!Array.isArray(d.data)?d.data:d,uid=kickUid748(c);
 if(c?.slug?.toLowerCase()!==id||!/^[1-9]\d{0,14}$/.test(uid))return null;
 const creatorAbout761=kickCreatorAbout761(c,uid),channelBanner759=kickChannelBanner759(c),profilePicture=kickProfilePicture748(c.user?.profile_pic,uid),named=kickNameRow720({id,viewerBroadcasterId288:uid,name:label(c.user?.username)||id,profilePicture}),name=named.name,reference=named.kickNameReference720?{kickOriginalName:named.kickOriginalName,kickNameReference720:named.kickNameReference720}:{},base={name,uid,...reference,...(creatorAbout761?{creatorAbout761}:{}),...(channelBanner759?{channelBanner759}:{}),...(profilePicture?{profilePicture}:{}),source:'Kick公式公開チャンネル'};
 if(c.livestream===null||c.is_live===false)return {...base,status:'offline',rows:[]};
 const live=c.livestream,start=timestamp(live?.start_time??live?.created_at??live?.started_at);
 if(!live||live.is_live===false||!Number.isSafeInteger(start)||start>now)return null;
 const meta=kickViewerMeta748(c,id,start,observedAt);return {...base,status:'live',rows:[{id,name,...reference,title:label(live.session_title??live.title,300),startedAt:new Date(start).toISOString(),kickOfficialId:uid,viewerBroadcasterId288:Number(uid),...(meta?.viewers!==undefined?{viewers:meta.viewers,viewerObservationVerified287:true,viewerObservedAt287:meta.observedAt}:{}),...(profilePicture?{profilePicture}:{}),live:true}]};
}
// Fresh cached official new-programme listing fallback, never infer offline
// from missing rows; exact provider ID and type only, no broad new crawling.
export function nicoCreatorRecent742(pages,id,now,excluded=[]){
 const owner=id.slice(1),kind=id[0],rows=[],seen=new Set();let name='';
 for(const d of pages){
  if(d?.status!=='ok'||d.source!=='ニコニコ公式 新着放送'||!Number.isSafeInteger(d.checkedAt)||d.checkedAt>now+30000||now-d.checkedAt>90000||!Array.isArray(d.rows)||d.rows.length>70)continue;
  for(const r of d.rows){
   if(r?.status!=='live'||!/^lv\d{5,15}$/.test(r.id||'')||seen.has(r.id)||excluded.includes(r.id)||!Number.isSafeInteger(r.start)||r.start>now)continue;
   if(kind==='u'?r.kind!=='user'||String(r.channel)!==owner:!['channel','official'].includes(r.kind)||String(r.channel)!=='ch'+owner)continue;
   seen.add(r.id);name||=label(r.name);rows.push({id:r.id,name:label(r.name)||id,title:label(r.title,300),startedAt:new Date(r.start).toISOString(),scheduledEndAt:Number.isSafeInteger(r.end)&&r.end>r.start&&r.end-r.start<=7*86400000?new Date(r.end).toISOString():null,providerKind:r.kind,...(kind==='u'?{userId:owner}:{channelId:'ch'+owner}),live:true});if(rows.length>=20)break;
  }
  if(rows.length>=20)break;
 }
 return rows.length?{status:'live',name:name||id,rows,partial:true,source:'ニコニコ公式 新着放送（取得範囲）'}:null;
}
export function makeWatchCreatorLive812(){
 const creatorGate812=makeKeyedSnapshotGate812({maxKeys:96,maxActive:6,leaseMs:30000}),creatorPause812=new Map();
 return async function watchCreatorLive741(request,{read,cache,json,recent,clock=Date.now},now=Date.now()){
 const u=new URL(request.url),p=u.searchParams.get('platform'),id=u.searchParams.get('id'),target=watchCreatorTarget741('/KANACHINTV/creator/'+p+'/'+id);
 if(request.method!=='GET'||!target||u.searchParams.getAll('platform').length!==1||u.searchParams.getAll('id').length!==1||[...u.searchParams.keys()].some(k=>!['platform','id'].includes(k)))return json({status:'error'},400,'no-store');
 const key=new Request(new URL('/__cache/watch-creator-741/'+p+'/'+id,u.origin));
 const current=()=>Math.max(now,clock()),unavailable=()=>({status:'unavailable',p,id,checkedAt:current(),rows:[]}),usable=d=>d?.p===p&&d.id===id&&Number.isSafeInteger(d.checkedAt)&&current()-d.checkedAt>=0&&current()-d.checkedAt<(d.status==='unavailable'?15000:25000);
 const d=await creatorGate812({key:key.url,usable,fallback:unavailable,refresh:async()=>{
 try{const r=await cache.match(key);if(r){const d=await r.json();if(usable(d))return d;}}catch{}
 if(current()<(creatorPause812.get(p)||0))return unavailable();
 let result=null;try{
  const url=p==='nico'?'https://live.nicovideo.jp/front/api/v2/user-broadcast-history?providerType='+(id[0]==='c'?'channel':'user')+'&isIncludeNonPublic=false&offset=0&limit=20&withTotalCount=true&providerId='+id.slice(1):'https://kick.com/api/v2/channels/'+encodeURIComponent(id);
  const data=JSON.parse(await read(url,{headers:{accept:'application/json',...(p==='nico'?{'X-Frontend-Id':'9'}:{})}},p==='nico'?3500000:1048576));const observedAt=clock();result=p==='nico'?nicoCreatorLive741(data,id,now,observedAt):kickCreatorLive741(data,id,now,observedAt);
 }catch(e){if(/^HTTP 429\b/.test(String(e?.message))||e?.message==='rate-limited')creatorPause812.set(p,current()+45000);}
 if(p==='nico'&&result?.status!=='live'&&recent&&current()>=(creatorPause812.get(p)||0)){try{const pages=await recent(u.origin);const current=nicoCreatorRecent742(pages,id,now,result?.ended||[]);if(current)result=current;}catch{}}
 let d;try{if(!result)throw Error('unverified');const {ended,...publicResult}=result;d={...publicResult,p,id,checkedAt:now};}catch{d=unavailable();}
 try{await cache.put(key,json(d,200,'public,max-age='+(d.status==='unavailable'?15:25)));}catch{}return d;
 }});return json(d,200,'no-store');
}
}
export const watchCreatorLive741=makeWatchCreatorLive812();
