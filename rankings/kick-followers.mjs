// Public Kick channel-page observations, never third-party totals or inferred values.
const validSlug=s=>typeof s==='string'&&/^[a-z0-9_-]{1,40}$/.test(s);
const validCount=n=>Number.isSafeInteger(n)&&n>=0;
const TTL=1800000, RETRY=300000;
export function parseKickFollowerPage(html,slug,now=Date.now()){
 if(!validSlug(slug)||typeof html!=='string'||html.length>6000000||!/<\/html\s*>\s*$/i.test(html))return null;
 const canonical=[...html.matchAll(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi)].map(m=>m[0].match(/\bhref=["']([^"']+)["']/i)?.[1]);
 if(canonical.length!==1||canonical[0]?.replace(/\/$/,'')!=='https://kick.com/'+slug)return null;
 let stream='';
 for(const m of html.matchAll(/self\.__next_f\.push\((\[1,"(?:\\.|[^"\\])*"\])\)<\/script>/g)){
  try{const chunk=JSON.parse(m[1])[1];if(typeof chunk==='string')stream+=chunk;}catch{}
 }
 const values=new Set(),marker='{"queryKey":["Channel","info",'+JSON.stringify(slug)+']';
 for(let i=stream.indexOf(marker);i>=0;i=stream.indexOf(marker,i+marker.length)){
  let depth=0,quote=false,escape=false,end=i;
  for(;end<stream.length;end++){
   const c=stream[end];
   if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quote=false;continue;}
   if(c==='"')quote=true;else if(c==='{')depth++;else if(c==='}'&&--depth===0){end++;break;}
  }
  try{const q=JSON.parse(stream.slice(i,end)),d=q.state?.data;if(d?.slug===slug&&d.is_reserved!==true&&d.is_banned!==true&&validCount(d.followers_count)&&Number.isSafeInteger(d.id)&&d.id>0)values.add(d.followers_count);}catch{}
 }
 return values.size===1?{slug,count:[...values][0],checkedAt:now,source:'Kick公式チャンネルページ'}:null;
}
export async function kickFollowersResponse(request,{read,cache,json,clock=Date.now}){
 if(request.method!=='GET')return json({status:'error',profiles:[]},405);
 const ids=(new URL(request.url).searchParams.get('ids')||'').split(',');
 if(ids.length>5||!ids.every(validSlug))return json({status:'error',profiles:[]},400);
 const load=async slug=>{
  const key=new Request(new URL('/__cache/kick-followers-286/'+slug,request.url));
  try{const cached=await cache.match(key);if(cached){const d=await cached.json(),age=clock()-d.at;if(age>=0&&age<(d.profile?TTL:RETRY)&&(!d.profile||d.profile.slug===slug))return d.profile;}}catch{}
  let profile=null;try{const raw=await read('https://kick.com/'+slug,{headers:{accept:'text/html','accept-language':'en'}},6000000);profile=parseKickFollowerPage(raw,slug,clock());}catch{}
   try{await cache.put(key,json({at:clock(),profile},200,'public, max-age='+(profile?TTL:RETRY)/1000));}catch{}
   return profile;

 };
 const profiles=(await Promise.all([...new Set(ids)].map(load))).filter(Boolean);
 return json({status:profiles.length?'ok':'unavailable',profiles},200,'no-store');
}
