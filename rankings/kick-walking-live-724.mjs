// Event-only read-only status metadata. No media, chat or token issuance.
import {WALK_START418,WALK_END418} from './kick-walking-418.mjs';
import {makeSnapshotGate780} from './snapshot-gate-780.mjs';
export const WALK_ROSTER724=Object.freeze([["yokoyamamidori","56511144"],["shimitchan2525","57830692"],["minaminomao","56791489"],["hashimotokun78","12926647"],["zingisukan2525","57435527"],["hoshishibuya","59801563"],["220ninimaru","9201758"],["kurosawa2525","57143254"],["orehareowakiga","83926653"],["sinyacho","58157738"],["sinzi_jimny","119712976"],["koiwaiking","131890019"],["neji_kouchou","80784156"],["akane_kick","59011932"],["nodazourip","57844209"],["doku_m","57834074"],["nobuheadchef","57502260"],["annonkun","124829353"],["kofunaba_kent","56810108"],["himawari_sunflower","58259129"],["dojou2525","57772149"],["kase10_4","57442720"],["hamu198","62449455"],["itou3","66896148"],["tomii1016","57876146"],["gorori3737","56727504"]].map(x=>Object.freeze(x)));
const bySlug=new Map(WALK_ROSTER724),byId=new Map(WALK_ROSTER724.map(([s,id])=>[id,s]));
const TTL=30000,FAIL_TTL=60000,MAX=131072;
const window724=now=>now>=WALK_START418&&now<WALK_END418;
const validUuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function projectWalkingLive724(raw,now){
 if(!raw||!Array.isArray(raw.data)||raw.data.length>100)throw Error('invalid official response');
 const hits=new Map(),bad=new Set();let partial=false;
 for(const r of raw.data){
  const id=Number.isSafeInteger(r?.broadcaster_user?.id)?String(r.broadcaster_user.id):'',slug=r?.channel?.slug,at=typeof r?.started_at==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/.test(r.started_at)?Date.parse(r.started_at):NaN;
  if(!byId.has(id)||byId.get(id)!==slug||!validUuid(r?.id)||!Number.isFinite(at)||at<=0||at>now+1000){partial=true;if(byId.has(id))bad.add(id);continue;}
  if(hits.has(id)){bad.add(id);partial=true;continue;}hits.set(id,{slug,accountId:id,startedAt:new Date(at).toISOString(),streamKey:r.id.toLowerCase()});
 }
 return {schema:1,status:'ok',source:'official-user-batch',checkedAt:now,requested:WALK_ROSTER724.length,partial,rows:[...hits.entries()].filter(([id])=>!bad.has(id)).map(([,r])=>r)};
}
const unavailable=(status,now)=>({schema:1,status,source:'official-user-batch',checkedAt:now,requested:WALK_ROSTER724.length,partial:true,rows:[]});
function acceptable(d,now){return d?.schema===1&&d.source==='official-user-batch'&&['ok','unavailable'].includes(d.status)&&d.requested===WALK_ROSTER724.length&&Number.isSafeInteger(d.checkedAt)&&d.checkedAt<=now&&now-d.checkedAt<(d.status==='ok'?TTL:FAIL_TTL)&&Array.isArray(d.rows)&&d.rows.length<=WALK_ROSTER724.length&&new Set(d.rows.map(x=>x.accountId)).size===d.rows.length&&d.rows.every(x=>bySlug.get(x.slug)===x.accountId&&validUuid(x.streamKey)&&Number.isFinite(Date.parse(x.startedAt))&&Date.parse(x.startedAt)<=d.checkedAt+1000)&&(d.status==='ok'||d.rows.length===0);}
async function bounded(r){if(!r.ok||r.redirected||!r.body||!/^application\/json(?:;|$)/i.test(r.headers.get('content-type')||'')||Number(r.headers.get('content-length')||0)>MAX)throw Error('request failed');const rd=r.body.getReader(),parts=[];let n=0;try{for(;;){const q=await rd.read();if(q.done)break;n+=q.value.byteLength;if(n>MAX){await rd.cancel();throw Error('oversize')}parts.push(q.value);}}finally{rd.releaseLock()}const bytes=new Uint8Array(n);let off=0;for(const x of parts){bytes.set(x,off);off+=x.byteLength;}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
// Optional public individual status only for the user-designated support channel.
// Keep official batch status untouched; never turn a failed batch into a successful one.
export function walkingSupport854(d,now){
 const r=Array.isArray(d?.rows)&&d.rows.length===1?d.rows[0]:null,at=Date.parse(r?.startedAt||'');
 if(d?.status!=='live'||d.source!=='Kick公式公開チャンネル'||d.p!=='kick'||d.id!=='gorori3737'||String(d.uid)!=='56727504'||!Number.isSafeInteger(d.checkedAt)||d.checkedAt>now+1000||now-d.checkedAt>=90000||r?.id!=='gorori3737'||String(r.kickOfficialId)!=='56727504'||String(r.viewerBroadcasterId288)!=='56727504'||r.live!==true||r.viewerObservationVerified287!==true||r.held||r.stale||!Number.isFinite(at)||at>now+1000||!Number.isSafeInteger(r.viewerObservedAt287)||r.viewerObservedAt287<at||r.viewerObservedAt287>now+1000||now-r.viewerObservedAt287>=90000)return null;
 return {status:'live',source:'Kick公式公開チャンネル',p:'kick',id:'gorori3737',uid:'56727504',checkedAt:d.checkedAt,rows:[{id:'gorori3737',kickOfficialId:'56727504',viewerBroadcasterId288:56727504,viewerObservedAt287:r.viewerObservedAt287,viewerObservationVerified287:true,live:true,startedAt:new Date(at).toISOString()}]};
}
export function makeWalkingLive724(){
 let memo=null;const gate=makeSnapshotGate780({leaseMs:15000,waitSteps:[100,200,400,800,1200,1800,2500,2500]});
 return async function get(request,{cache=null,readCachedToken,readSupport,fetcher=fetch,clock=Date.now,active=true}={}){
  const now=clock();if(request.method!=='GET'||new URL(request.url).search)return {status:'invalid',rows:[]};if(!active||!window724(now))return unavailable('inactive',now);
  if(acceptable(memo,now))return memo;const key=new Request(new URL('/__cache/kick-walking-live-724-support854',request.url));
  try{const hit=await cache?.match(key);const data=hit&&await hit.json();if(acceptable(data,now)){memo=data;return data}}catch{}
  return gate({usable:d=>acceptable(d,clock()),fallback:()=>unavailable(window724(clock())?'unavailable':'inactive',clock()),refresh:async()=>{let d;try{
   // The existing worker token store is read-only here. Never request a new token.
   const token=readCachedToken?.();if(typeof token!=='string'||!token||token.length>8192)throw Error('no cached token');
   const u=new URL('https://api.kick.com/public/v1/users/livestreams');for(const [,id] of WALK_ROSTER724)u.searchParams.append('user_id',id);
   const r=await fetcher(u.toString(),{method:'GET',redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(9000),headers:{authorization:'Bearer '+token,accept:'application/json'}});
   if(r.status>=300&&r.status<400){try{await r.body?.cancel()}catch{}throw Error('redirect rejected');}if(r.url&&r.url!==u.toString())throw Error('response URL mismatch');d=projectWalkingLive724(await bounded(r),clock());
  }catch{d=unavailable('unavailable',clock())}
  if((d.status!=='ok'||d.partial)&&!d.rows.some(r=>r.slug==='gorori3737')&&typeof readSupport==='function'){try{const support=walkingSupport854(await readSupport(),clock());if(support)d={...d,supportLive:support};}catch{}}
  if(!window724(clock()))return unavailable('inactive',clock());memo=d;
  try{await cache?.put(key,new Response(JSON.stringify(d),{headers:{'content-type':'application/json','cache-control':'public, max-age='+(d.status==='ok'?30:60)}}))}catch{}return d;
  }});
 };
}
