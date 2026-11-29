// Official audition CAPI schema captured in a user-provided HAR. No cookies, tokens, or captured personal data are included.
const TEAMS={
  "aka": {
    "key": "202611-kohaku-aka",
    "title": "紅白歌枠合戦2026・紅組出演者オーディション"
  },
  "shiro": {
    "key": "202611-kohaku-shiro",
    "title": "紅白歌枠合戦2026・白組出演者オーディション"
  }
};
function count(v){return Number.isSafeInteger(v)&&v>=0?v:null;}

function id(v){return (typeof v==="string"||Number.isSafeInteger(v))&&/^[1-9]\d{0,14}$/.test(String(v))?String(v):null;}

function label(v){return typeof v==="string"?v.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,100):"";}

function icon(v){try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash&&u.hostname==="img.nicoprofile.nimg.jp"&&/^\/usericon\/(?:\d+\/\d+|defaults\/blank)\.(?:jpg|png|webp)$/.test(u.pathname)?u.href:null;}catch{return null;}}

function payload(raw){if(!raw||raw.meta?.status!==200||!raw.data||typeof raw.data!=="object")throw Error("invalid response");return raw.data;}

function entry(r){const entryId=id(r?.id),userId=id(r?.item_id),rank=count(r?.rank),points=count(r?.total_score),name=label(r?.name);if(r?.item_type!=="user"||r.status!=="enable"||!entryId||!userId||!rank||points===null||!name)return null;return {entryId,userId,rank,points,name,iconUrl:icon(r.thumbnail_url)};}

function ranking(raw){const d=payload(raw);if(!Array.isArray(d.entry_items)||count(d.total_count)===null||d.entry_items.length>d.total_count||d.entry_items.length>25)throw Error("invalid rankings");const rows=d.entry_items.map(entry),unique=new Set(rows.map(r=>r?.entryId)),users=new Set(rows.map(r=>r?.userId));if(rows.some(r=>!r)||unique.size!==rows.length||users.size!==rows.length||(!rows.length&&d.total_count>0))throw Error("invalid ranking rows");rows.sort((a,b)=>a.rank-b.rank);return {rows,totalCount:d.total_count,complete:rows.length===d.total_count};}

function detail(raw,entryId){const d=payload(raw),r=entry(d);if(!r||r.entryId!==entryId)throw Error("entry mismatch");return {...r,scoreToNextRank:count(d.score_to_next_rank)};}

function supporters(raw){const d=payload(raw);if(!Array.isArray(d.users)||d.users.length>20)throw Error("invalid supporters");const rows=d.users.map(r=>{const rank=count(r?.rank),points=count(r?.score),name=label(r?.nickname);if(!rank||points===null||!name)return null;return {rank,points,name,iconUrl:icon(r.icon_url)};});if(rows.some(r=>!r))throw Error("invalid supporter");return rows.sort((a,b)=>a.rank-b.rank);}

async function collectTeam(team,read,now=Date.now()){if(!Object.hasOwn(TEAMS,team))throw Error("unknown team");const e=TEAMS[team];const url="https://audition.nicovideo.jp/capi/v1/auditions/"+e.key+"/rankings?limit=25";const data=ranking(await read(url));return {key:e.key,title:e.title,url:"https://koken.nicovideo.jp/campaign/event/"+e.key,category:"ranking",final:false,status:"ok",fetchedAt:new Date(now).toISOString(),...data};}

async function collectDetails(entryId,read){if(!id(entryId)||typeof entryId!=="string")throw Error("invalid entry id");const base="https://audition.nicovideo.jp/capi/v1/entry_items/"+entryId;const d=detail(await read(base),entryId);let rows=null;try{rows=supporters(await read(base+"/voting_user_ranking?limit=20"));}catch{}return {...d,supporters:rows};}

async function readJson(url){const u=new URL(url);if(u.origin!=="https://audition.nicovideo.jp"||!/^\/capi\/v1\/(?:auditions\/202611-kohaku-(?:aka|shiro)\/rankings|entry_items\/[1-9]\d{0,14}(?:\/voting_user_ranking)?)$/.test(u.pathname))throw Error("invalid URL");const r=await fetch(u,{redirect:"manual",signal:AbortSignal.timeout(4500),headers:{accept:"application/json"}});if(!r.ok||!r.body||!/^application\/json\b/i.test(r.headers.get("content-type")||"")){await r.body?.cancel();throw Error("HTTP "+r.status);}const reader=r.body.getReader();const decoder=new TextDecoder();let n=0,s="";try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>262144){await reader.cancel();throw Error("size");}s+=decoder.decode(value,{stream:true});}return JSON.parse(s+decoder.decode());}finally{reader.releaseLock();}}

async function auditionResponse(request,cache,read=readJson,now=Date.now()){
 const url=new URL(request.url),team=url.searchParams.get("team"),entryId=url.searchParams.get("entry");
 const response=(d,status=200,ttl=0)=>new Response(JSON.stringify(d),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":ttl?"public, max-age="+ttl:"no-store","x-content-type-options":"nosniff"}});
 if(request.method!=="GET")return response({status:"error"},405);
 if([...url.searchParams.keys()].some(k=>!["team","entry"].includes(k))||url.searchParams.getAll("team").length>1||url.searchParams.getAll("entry").length>1||(entryId!==null&&(!Object.hasOwn(TEAMS,team)||!id(entryId)))||(team!==null&&!Object.hasOwn(TEAMS,team)))return response({status:"error"},400);
 if(now<Date.parse("2026-11-16T00:00:00+09:00")||now>=Date.parse("2026-12-03T00:00:00+09:00"))return response({status:"inactive",events:[]});
 async function cached(path,work){const key=new Request(url.origin+"/__cache/nico-audition-v1/"+path);try{const hit=await cache.match(key);if(hit)return await hit.json();}catch{}let data;try{data=await work();}catch{data={status:"unavailable"};}try{await cache.put(key,response(data,200,data.status==="unavailable"?300:60));}catch{}return data;}
 async function getTeam(t){return cached(t,()=>collectTeam(t,read,now));}
 if(entryId!==null){const event=await getTeam(team);if(event.status!=="ok")return response({status:"unavailable"},503);if(!event.rows.some(r=>r.entryId===entryId))return response({status:"not-found"},404);const d=await cached(team+"/"+entryId,async()=>({...await collectDetails(entryId,read),status:"ok",fetchedAt:new Date(now).toISOString()}));return response(d,d.status==="ok"?200:503);}
 const events=[];for(const t of team?[team]:Object.keys(TEAMS)){const d=await getTeam(t);events.push(d.status==="ok"?d:{key:TEAMS[t].key,title:TEAMS[t].title,url:"https://koken.nicovideo.jp/campaign/event/"+TEAMS[t].key,category:"ranking",status:"unparsed",rows:[]});}
 return response({status:events.every(e=>e.status==="ok")?"ok":events.some(e=>e.status==="ok")?"partial":"unavailable",events,checkedAt:new Date(now).toISOString()});
}
export {ranking,detail,supporters,collectTeam,collectDetails,auditionResponse};
