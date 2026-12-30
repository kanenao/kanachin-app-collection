// Draft only: allowlisted shared read-model for the later Worker relay.
// Disabled/legacy home response must not be mistaken for an empty archive.
const DAY=86400000,MONTH=30*DAY,validTime=(t,now)=>Number.isSafeInteger(t)&&t>0&&t<=now+60000;
const id=v=>typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v),slug=v=>typeof v==='string'&&/^[a-z0-9_-]{1,40}$/.test(v);
function icon(raw,x){if(typeof raw!=='string'||raw.length>512||!id(x))return null;try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname==='files.kick.com'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&new RegExp('^/images/user/'+x+'/profile_image/(?:conversion/)?[a-zA-Z0-9_-]{1,160}\\.(?:webp|png|jpe?g)$','i').test(u.pathname)?u.href:null}catch{return null}}
export function projectKickBansShared697(raw,now=Date.now()){
 if(raw?.shared!==true||raw.official!==false||raw.source!=='KickBans'||raw.scope!=='verified-japanese-ranking-observations'||raw.retentionDays!==30||raw.completeHistory!==false||!Array.isArray(raw.rows)||raw.rows.length>300||!['waiting','ok','unavailable'].includes(raw.status)||!['waiting','ok','unavailable'].includes(raw.sourceStatus))return null;
 const observedSince=validTime(raw.observedSince,now)?raw.observedSince:null,checkedAt=validTime(raw.checkedAt,now)?raw.checkedAt:null;
 if(raw.status==='ok'&&(!observedSince||!checkedAt||checkedAt<observedSince))return null;
 const rows=[],seen=new Set();
 for(const x of raw.rows){
  const photo=icon(x?.profileIcon,x?.accountId),r=x?.releaseAt,b=x?.banAt,t=x?.reportedAt;
  if(!photo||!slug(x.slug)||typeof x.name!=='string'||!x.name.trim()||x.name.length>100||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(x.name)||!validTime(x.identityAt,now)||!validTime(t,now))continue;
  if(x.type==='ban-report'){if(b!==t||r!==null||x.expiresAt!==null||x.reportIntervalMs!==null)continue;}
  else if(x.type==='unban-report'){if(r!==t||r<now-MONTH||x.expiresAt!==r+MONTH||b!==null&&(!validTime(b,now)||b>=r)||x.reportIntervalMs!==(b===null?null:r-b))continue;}
  else continue;
  const k=x.accountId+'|'+x.type+'|'+t;if(seen.has(k))continue;seen.add(k);
  rows.push({slug:x.slug,accountId:x.accountId,profileIcon:photo,name:x.name,type:x.type,reportedAt:t,banAt:b,releaseAt:r,expiresAt:x.expiresAt,reportIntervalMs:x.reportIntervalMs,identityAt:x.identityAt,accountCheckedAt:validTime(x.accountCheckedAt,now)&&x.accountCheckedAt>=t?x.accountCheckedAt:null});
 }
 return {status:raw.status,source:'KickBans',official:false,scope:'verified-japanese-ranking-observations',retentionDays:30,completeHistory:false,shared:true,observedSince,checkedAt,sourceStatus:raw.sourceStatus,stale:raw.stale===true||!checkedAt||now-checkedAt>300000||raw.sourceStatus!=='ok',capacityLimited:raw.capacityLimited===true,rows};
}
