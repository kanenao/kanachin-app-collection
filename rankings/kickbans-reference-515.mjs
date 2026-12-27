// KickBans is an independent public report source, never an official Kick suspension signal.
export const KICKBANS_RECENT515='https://api.kickbans.app/actions/recent';
const SOURCE='KickBans',PERIOD=120000,MAX_BYTES=16384;
export function kickBansProfileIcon521(raw,id){
 if(!/^[1-9]\d{0,14}$/.test(id||'')||typeof raw!=='string'||raw.length>512)return null;
 try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname==='files.kick.com'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&new RegExp('^/images/user/'+id+'/profile_image/(?:conversion/)?[a-zA-Z0-9_-]{1,160}\\.(?:webp|png|jpe?g)$','i').test(u.pathname)?u.href:null;}catch{return null;}
}
export function kickBansOfficialAccountId524(raw){
 if(typeof raw!=='string'||raw.length>512)return null;
 try{const u=new URL(raw),id=u.pathname.match(/^\/images\/user\/([1-9]\d{0,14})\/profile_image\//)?.[1];return id&&kickBansProfileIcon521(raw,id)?id:null;}catch{return null;}
}
export function mergeKickBansReports524(previous,next,now){
 const seen=new Map();for(const x of [...previous,...next])if(x.reportedAt>=now-12*3600000&&x.reportedAt<=now+60000)seen.set(x.slug+'|'+x.type+'|'+x.reportedAt,x);
 return [...seen.values()].sort((a,b)=>b.reportedAt-a.reportedAt||a.slug.localeCompare(b.slug)).slice(0,30);
}
export function normalizeKickBansRecent515(value,now=Date.now()){
 if(!Array.isArray(value)||value.length>30)throw Error('invalid list');
 const rows=[],seen=new Set();
 for(const item of value){
  if(!item||typeof item.slug!=='string'||!/^[a-zA-Z0-9_-]{1,40}$/.test(item.slug)||!['BAN','UNBAN'].includes(item.type)||typeof item.createdAt!=='string'||!/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(item.createdAt))continue;
  // The public KickBans client interprets its unzoned timestamps as UTC.
  const iso=item.createdAt.replace(' ','T')+'.000Z',at=Date.parse(iso);
  if(!Number.isSafeInteger(at)||at>now+60000||at<now-30*86400000||new Date(at).toISOString()!==iso)continue;
  const slug=item.slug.toLowerCase(),key=slug+'|'+item.type+'|'+at;if(seen.has(key))continue;seen.add(key);
  // KickBans userId is not the official Kick user ID; validate the official CDN path instead.
  const accountId=kickBansOfficialAccountId524(item.profilePicture),profileIcon=kickBansProfileIcon521(item.profilePicture,accountId);
  rows.push({slug,type:item.type==='BAN'?'ban-report':'unban-report',reportedAt:at,...(accountId?{accountId}:{}),...(profileIcon?{profileIcon}:{})});
 }
 if(value.length&&!rows.length)throw Error('no valid public reports');
 return rows.sort((a,b)=>b.reportedAt-a.reportedAt||a.slug.localeCompare(b.slug)).slice(0,10);
}
export function createKickBansReference515({fetcher=fetch,clock=Date.now}={}){
 let pending=null,doc=null,due=0,recent=[];
 const unavailable=(reason='network',upstreamStatus=null)=>({status:'unavailable',source:SOURCE,official:false,checkedAt:clock(),reason,...(Number.isSafeInteger(upstreamStatus)?{upstreamStatus}:{}),rows:[]});
 async function refresh(){
  let stage='network';try{
   const response=await fetcher(KICKBANS_RECENT515,{method:'GET',redirect:'error',signal:AbortSignal.timeout(8000),headers:{accept:'application/json'}});
   if(!response.ok){const retry=Number(response.headers.get('retry-after'));due=clock()+Math.max(300000,Number.isFinite(retry)&&retry>0?Math.min(3600000,retry*1000):0);await response.body?.cancel();return unavailable('upstream-http',response.status);}
   stage='response-type';if(!/^application\/json(?:;|$)/i.test(response.headers.get('content-type')||'')||!response.body||Number(response.headers.get('content-length'))>MAX_BYTES){await response.body?.cancel();throw Error('invalid response');}
   stage='response-read';const reader=response.body.getReader(),parts=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BYTES){await reader.cancel();throw Error('response too large');}parts.push(value);}}finally{reader.releaseLock();}
   const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
   stage='response-validate';const checkedAt=clock(),rows=normalizeKickBansRecent515(JSON.parse(new TextDecoder().decode(bytes)),checkedAt);recent=mergeKickBansReports524(recent,rows,checkedAt);due=checkedAt+PERIOD;
   return {status:'ok',source:SOURCE,official:false,checkedAt,rows:recent};
  }catch{due=clock()+300000;return unavailable(stage);}
 }
 return {get(){const now=clock();if(pending)return pending;if(doc&&now<due)return Promise.resolve(doc);pending=refresh().then(d=>{doc=d;return d;}).finally(()=>{pending=null;});return pending;}};
}
