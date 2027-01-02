// KANACHINTV directory: public LIVE metadata, independent of ranking limits.
import {makeKeyedSnapshotGate812} from './snapshot-gate-780.mjs';
const gate929=makeKeyedSnapshotGate812({maxKeys:8,maxActive:2,leaseMs:45000,retainMs:360000}),MAX_PAGES=3,MAX_PAGE=1000;
const clean=(x,n)=>typeof x==='string'?x.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,n):'';
const validId=x=>typeof x==='string'&&/^[a-z0-9_-]{1,40}$/.test(x)&&!['events','browse','categories','login','signup','settings','search','dashboard','privacy','terms','about','following','videos','clips','api'].includes(x);
function image(x){if(typeof x!=='string'||x.length>2000)return null;try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&/^(?:files|images|cdn|content)\.kick\.com$/.test(u.hostname)?u.href:null;}catch{return null;}}
export async function collectKickWatchLive929({read,parsePage,nameRow=r=>r},now=Date.now()){
 const rows=new Map(),blocked=new Set(),cursors=new Set();let cursor=null,complete=false,partial=false,pages=0,restricted=false;
 for(let i=0;i<MAX_PAGES;i++){
  try{
   const url=new URL('https://api.kick.com/public/v2/livestreams');url.searchParams.set('language_code','ja');url.searchParams.set('limit',String(MAX_PAGE));if(cursor)url.searchParams.set('cursor',cursor);
   const raw=await read(url);
   if(!Array.isArray(raw?.data)||raw.data.length>MAX_PAGE||!raw.pagination||!Object.hasOwn(raw.pagination,'next_cursor'))throw Error('schema');
   const d=parsePage(raw);if(!Array.isArray(d.entries)||d.entries.length>MAX_PAGE||d.cursor!==null&&(typeof d.cursor!=='string'||d.cursor.length>2048))throw Error('page');
   pages++;partial||=d.excluded>0;
   for(const x of d.entries){
    const r=nameRow(x),id=r?.id,start=Date.parse(r?.startedAt),uid=r?.kickOfficialId;
    if(!validId(id)||!Number.isSafeInteger(uid)||uid<=0||!Number.isFinite(start)||start<=0||start>now+30000||r.live===false){partial=true;continue;}
    if(blocked.has(id))continue;
    const previous=rows.get(id);if(previous&&previous.kickOfficialId!==uid){rows.delete(id);blocked.add(id);partial=true;continue;}
    if(!previous||start>=previous.start)rows.set(id,{id,p:'kick',name:clean(r.name,160)||id,title:clean(r.title,300),kind:null,start,thumbnail:image(r.thumbnail),avatar:image(r.profilePicture),kickOfficialId:uid,verified:true,ranked:false,observedAt:now});
   }
   if(!d.cursor){complete=d.complete===true;break;}
   if(cursors.has(d.cursor)||raw.data.length===0){partial=true;break;}cursors.add(d.cursor);cursor=d.cursor;
  }catch(e){restricted=/^HTTP (?:401|403|429)\b/.test(String(e?.message));partial=true;break;}
 }
 if(!pages)return {status:'unavailable',rows:[],restricted,checkedAt:now};
 return {status:'ok',source:'Kick公式API',checkedAt:now,rows:[...rows.values()],partial:partial||!complete,restricted};
}
export async function kickWatchLive929(request,{cache,json,read,parsePage,nameRow},now=Date.now()){
 const url=new URL(request.url);if(request.method!=='GET'||url.search)return json({status:'error',rows:[]},400,'no-store');
 const key=new Request(new URL('/__cache/watch-kick-live-929',url.origin));
 try{const hit=await cache.match(key);if(hit){const d=await hit.json();return json(d,d.status==='ok'?200:503,'no-store');}}catch{}
 const ttl=d=>d.restricted?300:d.status==='ok'?90:45;
 const d=await gate929({key:key.url,usable:v=>Number.isSafeInteger(v.checkedAt)&&now-v.checkedAt>=0&&now-v.checkedAt<ttl(v)*1000,fallback:()=>({status:'unavailable',rows:[],checkedAt:now}),refresh:async()=>{const v=await collectKickWatchLive929({read,parsePage,nameRow},now);try{await cache.put(key,json(v,200,'public,max-age='+ttl(v)));}catch{}return v;}});
 return json(d,d.status==='ok'?200:503,'no-store');
}
