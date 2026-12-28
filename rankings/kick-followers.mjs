// Public Kick channel-page observations, never third-party totals or inferred values.
const validSlug=s=>typeof s==='string'&&/^[a-z0-9_-]{1,40}$/.test(s);
const validCount=n=>Number.isSafeInteger(n)&&n>=0;
const TTL=1800000, RETRY=300000;
// Public profile fields are explicit Kick social handles/URLs, never inferred from the streamer name.
const SOCIAL_KINDS366=['twitter','youtube','instagram','tiktok','facebook','discord'];
export function kickSocialUrl366(kind,raw){
 if(!SOCIAL_KINDS366.includes(kind)||typeof raw!=='string'||raw.length>300)return '';
 let v=raw.trim();if(!v||/[\x00-\x20\x7f]/.test(v))return '';
 const hosts={twitter:['x.com','www.x.com','twitter.com','www.twitter.com'],youtube:['youtube.com','www.youtube.com','m.youtube.com'],instagram:['instagram.com','www.instagram.com'],tiktok:['tiktok.com','www.tiktok.com'],facebook:['facebook.com','www.facebook.com','m.facebook.com'],discord:['discord.gg','www.discord.gg','discord.com','www.discord.com']};
 const full=/^https?:\/\//i.test(v);if(full){
  try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.port||!hosts[kind].includes(u.hostname)||u.search||u.hash)return '';v=decodeURIComponent(u.pathname).replace(/^\//,'').replace(/\/$/,'');if(kind==='discord'&&u.hostname.endsWith('discord.com')){if(!v.startsWith('invite/'))return '';v=v.slice(7);}}catch{return '';}
 }else if(/^[@]/.test(v)&&kind!=='youtube'&&kind!=='tiktok')v=v.slice(1);
 if(kind==='twitter'&&/^[A-Za-z0-9_]{1,15}$/.test(v)&&!/^(?:home|search|explore|intent|share|settings|messages)$/i.test(v))return 'https://x.com/'+v;
 if(kind==='instagram'&&/^[A-Za-z0-9_.]{1,30}$/.test(v)&&!/^(?:accounts|explore|reels|direct|p|stories)$/i.test(v))return 'https://www.instagram.com/'+v;
 if(kind==='youtube'){
  if(full&&!/^(?:channel\/|c\/|user\/|@)/.test(v))return '';
  if(/^UC[A-Za-z0-9_-]{22}$/.test(v))v='channel/'+v;
  if(/^channel\/UC[A-Za-z0-9_-]{22}$/.test(v)||/^(?:c|user)\/[A-Za-z0-9_.-]{1,100}$/.test(v))return 'https://www.youtube.com/'+v;
  if(v[0]!=='@')v='@'+v;
  if(/^@[\p{L}\p{N}\p{M}_.-]{1,50}$/u.test(v))return 'https://www.youtube.com/@'+encodeURIComponent(v.slice(1));
 }
 if(kind==='tiktok'){if(full&&!v.startsWith('@'))return '';v=v.replace(/^@/,'');if(/^[A-Za-z0-9_.]{1,24}$/.test(v))return 'https://www.tiktok.com/@'+v;}
 if(kind==='facebook'&&/^[A-Za-z0-9.]{1,100}$/.test(v)&&!/^(?:login|home|share|watch|reel|groups|events|settings|help|marketplace)$/i.test(v))return 'https://www.facebook.com/'+v;
 if(kind==='discord'&&/^[A-Za-z0-9_-]{2,32}$/.test(v))return 'https://discord.gg/'+v;
 return '';
}
function profileSocials366(user){if(!user||typeof user!=='object'||Array.isArray(user))return null;const out={};for(const kind of SOCIAL_KINDS366){const u=kickSocialUrl366(kind,user[kind]);if(u)out[kind]=u;}return out;}
export function parseKickFollowerPage(html,slug,now=Date.now()){
 if(!validSlug(slug)||typeof html!=='string'||html.length>6000000||!/<\/html\s*>\s*$/i.test(html))return null;
 const canonical=[...html.matchAll(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi)].map(m=>m[0].match(/\bhref=["']([^"']+)["']/i)?.[1]);
 if(canonical.length!==1||canonical[0]?.replace(/\/$/,'')!=='https://kick.com/'+slug)return null;
 let stream='';
 for(const m of html.matchAll(/self\.__next_f\.push\((\[1,"(?:\\.|[^"\\])*"\])\)<\/script>/g)){
  try{const chunk=JSON.parse(m[1])[1];if(typeof chunk==='string')stream+=chunk;}catch{}
 }
 const values=new Set(),identities=new Set(),accountIds552=new Set(),socials=new Map(),selfTeams584=new Set(),marker='{"queryKey":["Channel","info",'+JSON.stringify(slug)+']';
 for(let i=stream.indexOf(marker);i>=0;i=stream.indexOf(marker,i+marker.length)){
  let depth=0,quote=false,escape=false,end=i;
  for(;end<stream.length;end++){
   const c=stream[end];
   if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quote=false;continue;}
   if(c==='"')quote=true;else if(c==='{')depth++;else if(c==='}'&&--depth===0){end++;break;}
  }
  try{const q=JSON.parse(stream.slice(i,end)),d=q.state?.data;if(d?.slug===slug&&d.is_reserved!==true&&d.is_banned!==true&&validCount(d.followers_count)&&Number.isSafeInteger(d.id)&&d.id>0){values.add(d.followers_count);identities.add(d.id);try{const u=new URL(d.user?.profile_pic),m=/^\/images\/user\/([1-9]\d{0,14})\/profile_image\/(?:conversion\/)?[a-z0-9_-]{1,160}\.(?:webp|png|jpe?g)$/i.exec(u.pathname);if(u.origin==='https://files.kick.com'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&m)accountIds552.add(m[1]);}catch{}const social=profileSocials366(d.user);if(social!==null)socials.set(JSON.stringify(social),social);if(d.user&&Object.hasOwn(d.user,'bio')){const bio=typeof d.user.bio==='string'&&d.user.bio.length<=500?d.user.bio.trim().normalize('NFKC'):'';selfTeams584.add(/^無法地帯(?:総代表|所属|メンバー|代表|リーダー)[。.!！]?$/.test(bio));}}}catch{}
 }
 return values.size===1&&identities.size===1?{slug,count:[...values][0],checkedAt:now,source:'Kick公式チャンネルページ',identityChecked552:true,channelId:String([...identities][0]),...(accountIds552.size===1?{accountId:[...accountIds552][0]}:{}),...(socials.size===1?{socials:[...socials.values()][0]}:{}),...(selfTeams584.size===1?{teamSelfChecked584:true,muhouSelf584:[...selfTeams584][0]}:{})}:null;
}
export async function kickFollowersResponse(request,{read,cache,json,clock=Date.now,needAccountId552=false}){
 if(request.method!=='GET')return json({status:'error',profiles:[]},405);
 const ids=(new URL(request.url).searchParams.get('ids')||'').split(',');
 const teamSelf=(new URL(request.url).searchParams.get('teamSelf')||'').split(',').filter(Boolean);if(ids.length>5||!ids.every(validSlug)||teamSelf.length>5||!teamSelf.every(x=>validSlug(x)&&ids.includes(x)))return json({status:'error',profiles:[]},400);
 const load=async slug=>{
  const key=new Request(new URL('/__cache/kick-followers-366/'+slug,request.url));
  try{const cached=await cache.match(key);if(cached){const d=await cached.json(),age=clock()-d.at;if(age>=0&&age<(d.profile?TTL:RETRY)&&(!d.profile||d.profile.slug===slug)&&(!d.profile||/^[1-9]\d{0,14}$/.test(d.profile.channelId||''))&&(!needAccountId552||!d.profile||d.profile.identityChecked552===true)&&(!teamSelf.includes(slug)||!d.profile||d.profile.teamSelfChecked584===true))return d.profile;}}catch{}
  let profile=null;try{const raw=await read('https://kick.com/'+slug,{headers:{accept:'text/html','accept-language':'en'}},6000000);profile=parseKickFollowerPage(raw,slug,clock());}catch{}
   try{await cache.put(key,json({at:clock(),profile},200,'public, max-age='+(profile?TTL:RETRY)/1000));}catch{}
   return profile;

 };
 const profiles=(await Promise.all([...new Set(ids)].map(load))).filter(Boolean);
 return json({status:profiles.length?'ok':'unavailable',profiles},200,'no-store');
}
