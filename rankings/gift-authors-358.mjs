// First-party public gift history metadata only. Never retain sender names, IDs or messages.
// Receipt aggregation is still by name; attribution is for the exact representative image.
const uid=v=>/^[1-9]\d{0,14}$/.test(String(v??''))?String(v):'';
const program=v=>/^lv\d{5,15}$/.test(v||'');
const clean=v=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,100):'';
export function giftAuthorImage358(raw){
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!['ir.cdn.nimg.jp','secure-dcdn.cdn.nimg.jp'].includes(u.hostname))return null;
  const m=/^\/(?:nicoad\/)?res\/nage\/thumbnail\/(user([1-9]\d{0,14})_[a-z0-9_-]+\.(?:png|jpe?g|webp|gif))$/i.exec(u.pathname);if(!m)return null;
  return {asset:m[1],id:m[2]};
 }catch{return null;}
}
export function giftAuthorsFromHistory358(payload){
 if(payload?.meta?.status!==200||!Array.isArray(payload?.data?.histories))return null;
 const map=new Map();
 for(const r of payload.data.histories.slice(0,100)){
  const item=r?.item,img=giftAuthorImage358(item?.thumbnailUrl),name=clean(item?.name),creator=item?.giftCreator,nick=clean(creator?.nickname);
  if(!img||!name||!nick)continue;
  const id=/^https:\/\/www\.nicovideo\.jp\/user\/([1-9]\d{0,14})\/?$/.exec(creator?.userPageUrl||'')?.[1]||'';
  if(id!==img.id)continue;
  const u=new URL(item.thumbnailUrl),updated=u.searchParams.get('updatedAt');u.search='';if(/^\d{1,15}$/.test(updated||''))u.searchParams.set('updatedAt',updated);
  const key=JSON.stringify([name,img.asset]);map.set(key,{name,asset:img.asset,id,nickname:nick,thumbnail:u.href,source:'official-gift-history'});
 }
 return [...map.values()];
}
export function giftAuthorProfile358(payload,id){
 if(payload?.meta?.status!==200||uid(payload?.data?.user?.id)!==uid(id)||!uid(id))return null;
 const nickname=clean(payload.data.user.nickname);return nickname?{id:uid(id),nickname,source:'official-user-profile'}:null;
}
// The official public profile page also exposes the exact public user ID/nickname.
export function giftAuthorProfilePage359(html,id){
 if(typeof html!=='string'||html.length>2500000||!uid(id))return null;
 const tags=[...html.matchAll(/<div\b[^>]*\bid\s*=\s*["']js-initial-userpage-data["'][^>]*>/gi)];
 if(tags.length!==1)return null;
 const raw=/\bdata-initial-data\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tags[0][0]);if(!raw)return null;
 const decode=s=>s.replace(/&(?:quot|amp|lt|gt|apos|#\d{1,7}|#x[0-9a-f]{1,6});/gi,x=>{const v=x.slice(1,-1).toLowerCase(),fixed={quot:'"',amp:'&',lt:'<',gt:'>',apos:"'"};if(Object.hasOwn(fixed,v))return fixed[v];const n=v.startsWith('#x')?parseInt(v.slice(2),16):Number(v.slice(1));return Number.isInteger(n)&&n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):x;});
 try{const d=JSON.parse(decode(raw[1]??raw[2])),details=d?.state?.userDetails?.userDetails,u=details?.user;if(details?.type!=='user'||uid(u?.id)!==uid(id))return null;const nickname=clean(u.nickname);return nickname?{meta:{status:200},data:{user:{id:uid(id),nickname}}}:null;}catch{return null;}
}
const reply=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
export async function giftAuthorRoute358(request,io,now=Date.now()){
 const u=new URL(request.url),users=[...new Set((u.searchParams.get('users')||'').split(',').filter(Boolean))],programs=[...new Set((u.searchParams.get('programs')||'').split(',').filter(Boolean))];
 if(request.method!=='GET')return reply({status:'error'},405);
 if(request.headers.get('sec-fetch-site')==='cross-site'||users.length>12||programs.length>4||users.some(x=>!uid(x))||programs.some(x=>!program(x)))return reply({status:'error'},400);
 const get=async(kind,id)=>{
  const key=new Request(new URL((kind==='profile'?'/__cache/gift-author-413/':'/__cache/gift-author-358/')+kind+'/'+id,u.origin)),ttl=kind==='history'?1800000:86400000;
  try{const hit=await io.cache.match(key);if(hit){const d=await hit.json();if(d.id===id&&now-d.at>=0&&now-d.at<(d.value===null?300000:ttl))return d.value;}}catch{}
  let value=null;try{value=kind==='history'?giftAuthorsFromHistory358(await io.history(id)):giftAuthorProfile358(await io.profile(id),id);}catch{}
  try{await io.cache.put(key,new Response(JSON.stringify({id,at:now,value}),{headers:{'content-type':'application/json','cache-control':'public, max-age='+((value===null?300000:ttl)/1000)}}));}catch{}
  return value;
 };
 const hist=await Promise.all(programs.map(id=>get('history',id))),authors=hist.flatMap(v=>Array.isArray(v)?v:[]),byId=new Map(authors.map(a=>[a.id,a]));
 const missing=users.filter(id=>!byId.has(id)),profiles=(await Promise.all(missing.map(id=>get('profile',id)))).filter(Boolean);
 return reply({status:'ok',checkedAt:now,authors,profiles});
}
