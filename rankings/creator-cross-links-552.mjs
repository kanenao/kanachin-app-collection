// Publicly linked streaming accounts only: roster + both official X profiles, or separately verified shared official SNS links.
// Never use display-name coincidence, external ranking aggregators or inferred identity.
const DAY=86400000,WEEK=7*DAY,RETRY=300000;
const sources=['https://asukkers.vercel.app/members','https://yukickers.jp/members'],validId=v=>typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v),validSlug=v=>typeof v==='string'&&/^[a-z0-9_-]{1,40}$/.test(v),validX=v=>typeof v==='string'&&/^[a-z0-9_]{1,15}$/.test(v);
const at=1798395330000; // Official source cards and both platform profiles independently fetched 2026-12-28 JST.
export const VERIFIED_CROSS_SEED552=[
 {nicoId:'126140623',kickId:'61097831',kickSlug:'komako2525',x:'mogmogsinaikoma',rosterUrl:sources[0],checkedAt:at},
 {nicoId:'137350430',kickId:'103182915',kickSlug:'karuki',x:'kartki1113',rosterUrl:sources[0],checkedAt:at},
 {nicoId:'96058168',kickId:'56803055',kickSlug:'robert2525',x:'ltvzwiv6ibwymn7',rosterUrl:sources[0],checkedAt:at},
 {nicoId:'61407180',kickId:'58074376',kickSlug:'toromi2525',x:'toromin2525',rosterUrl:sources[1],checkedAt:1798395840000}
];
export const VERIFIED_DIRECT_CROSS738=Object.freeze({nicoId:'129675752',kickId:'80422679',kickSlug:'persiagg',x:'persiagg',youtube:'persiagg',instagram:'persiaggx',checkedAt:1798641157939}); // Both official self-declared profiles observed Dec 30 JST; not a team-roster claim.
function directSocial738(raw,kind){
 if(typeof raw!=='string')return '';
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash)return '';
  const p=u.pathname.replace(/\/$/,'').toLowerCase(),host=u.hostname.toLowerCase();
  if(kind==='youtube'&&['youtube.com','www.youtube.com'].includes(host)&&/^\/@[a-z0-9_.-]+$/.test(p))return p.slice(2);
  if(kind==='instagram'&&['instagram.com','www.instagram.com'].includes(host)&&/^\/[a-z0-9_.]+$/.test(p))return p.slice(1);
 }catch{}return '';
}
export function verifyDirectCross738(nico,kick,now=Date.now()){
 const c=VERIFIED_DIRECT_CROSS738;
 if(String(nico?.id)!==c.nicoId||nico.source!=='ニコニコ公式プロフィール'||!ageOK(nico.checkedAt,now,1800000)||kick?.slug!==c.kickSlug||kick.accountId!==c.kickId||kick.source!=='Kick公式チャンネルページ'||kick.identityChecked552!==true||!ageOK(kick.checkedAt,now,1800000))return null;
 for(const profile of [nico,kick])if(xName(profile.socials?.twitter)!==c.x||directSocial738(profile.socials?.youtube,'youtube')!==c.youtube||directSocial738(profile.socials?.instagram,'instagram')!==c.instagram)return null;
 return {...c,checkedAt:Math.min(nico.checkedAt,kick.checkedAt)};
}
function directOutput738(pair){return {status:'ok',pair:{nicoId:pair.nicoId,kickId:pair.kickId,kickSlug:pair.kickSlug,checkedAt:pair.checkedAt,proof:'both-official-profile-shared-social-links',nicoUrl:'https://www.nicovideo.jp/user/'+pair.nicoId,kickUrl:'https://kick.com/'+pair.kickSlug,socialUrl:'https://x.com/'+pair.x,youtubeUrl:'https://www.youtube.com/@'+pair.youtube,instagramUrl:'https://www.instagram.com/'+pair.instagram}};}
function directPairOK738(v,now){const c=VERIFIED_DIRECT_CROSS738;return !!v&&['nicoId','kickId','kickSlug','x','youtube','instagram'].every(k=>v[k]===c[k])&&ageOK(v.checkedAt,now,DAY);}
async function lookupDirect738(request,options,now){
 const c=VERIFIED_DIRECT_CROSS738,{nicoProfile,kickProfile,cache,json,clock}=options;
 if(directPairOK738(c,now))return json(directOutput738(c),200,'no-store');
 const key=new Request(new URL('/__cache/creator-cross-direct-738/'+c.nicoId+'/'+c.kickId+'/'+c.kickSlug,request.url));
 try{const hit=await cache.match(key);if(hit){const d=await hit.json();if(ageOK(d.at,now,d.pair?DAY:RETRY)){if(!d.pair)return json({status:'unconfirmed'},200,'no-store');if(directPairOK738(d.pair,now))return json(directOutput738(d.pair),200,'no-store');}}}catch{}
 let loading=pending.get(key.url);
 if(!loading){loading=(async()=>{let pair=null;try{const [n,k]=await Promise.all([nicoProfile(c.nicoId),kickProfile(c.kickSlug)]);pair=verifyDirectCross738(n,k,Math.max(now,clock()));}catch{}try{await cache.put(key,json({at:now,pair},200,'public, max-age='+(pair?86400:300)));}catch{}return pair;})();pending.set(key.url,loading);loading.finally(()=>pending.delete(key.url));}
 const pair=await loading;return json(pair&&directPairOK738(pair,Math.max(now,clock()))?directOutput738(pair):{status:'unconfirmed'},200,'no-store');
}
function xName(raw){if(typeof raw!=='string')return '';const m=/^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([a-z0-9_]{1,15})\/?$/i.exec(raw);return m?m[1].toLowerCase():'';}
function ageOK(at,now,ttl){return Number.isSafeInteger(at)&&at<=now&&now-at<ttl;}
function candidateOK(c){return validId(c?.nicoId)&&validSlug(c?.kickSlug)&&validX(c?.x)&&sources.includes(c.rosterUrl);}
function pairOK(c,now){return candidateOK(c)&&validId(c.kickId)&&ageOK(c.checkedAt,now,DAY);}
export function verifyCrossPair552(c,nico,kick,now=Date.now()){
 if(!candidateOK(c)||String(nico?.id)!==c.nicoId||nico.source!=='ニコニコ公式プロフィール'||!ageOK(nico.checkedAt,now,1800000)||xName(nico.socials?.twitter)!==c.x)return null;
 if(kick?.slug!==c.kickSlug||kick.source!=='Kick公式チャンネルページ'||kick.identityChecked552!==true||!validId(kick.accountId)||!ageOK(kick.checkedAt,now,1800000)||xName(kick.socials?.twitter)!==c.x)return null;
 return {...c,kickId:kick.accountId,checkedAt:Math.min(nico.checkedAt,kick.checkedAt)};
}
function output(pair){return {status:'ok',pair:{nicoId:pair.nicoId,kickId:pair.kickId,kickSlug:pair.kickSlug,checkedAt:pair.checkedAt,proof:'official-member-card-and-both-profile-social-link',rosterUrl:pair.rosterUrl,nicoUrl:'https://www.nicovideo.jp/user/'+pair.nicoId,kickUrl:'https://kick.com/'+pair.kickSlug,socialUrl:'https://x.com/'+pair.x}};}
function matches(pair,p,id,slug){return p==='nico'?pair.nicoId===id:pair.kickId===id&&(!slug||pair.kickSlug===slug);}
const pending=new Map();
export async function creatorCrossResponse552(request,{readCandidates,nicoProfile,kickProfile,cache,json,now=Date.now(),clock=Date.now}){
 if(request.method!=='GET')return json({status:'error'},405,'no-store');
 const u=new URL(request.url),p=u.searchParams.get('platform'),raw=u.searchParams.get('id')||'',slug=u.searchParams.get('slug')||'';
 if(!['nico','kick'].includes(p)||!/^u[1-9]\d{0,14}$/.test(raw)||p==='nico'&&slug||p==='kick'&&slug&&!validSlug(slug))return json({status:'unconfirmed'},200,'no-store');
 const id=raw.slice(1),direct=VERIFIED_DIRECT_CROSS738;
 if(p==='nico'&&id===direct.nicoId||p==='kick'&&(id===direct.kickId||slug===direct.kickSlug)){if(!matches(direct,p,id,slug))return json({status:'unconfirmed'},200,'no-store');return lookupDirect738(request,{nicoProfile,kickProfile,cache,json,clock},now);}

 const seed=VERIFIED_CROSS_SEED552.find(x=>matches(x,p,id,slug));
 if(seed&&pairOK(seed,now))return json(output(seed),200,'no-store');
 // Unknown or contradictory ID without a slug is never guessed from a name.
 if(p==='kick'&&!slug&&!seed)return json({status:'unconfirmed'},200,'no-store');
 let rosters;try{rosters=await readCandidates();}catch{}
 const items=[];for(const roster of Array.isArray(rosters)?rosters:[]){const rows=roster?.crossCandidates552,stamp=roster?.crossCheckedAt552;if(!sources.includes(roster?.source)||!ageOK(stamp,now,WEEK)||!Array.isArray(rows)||rows.length>80)continue;for(const row of rows){const c={...row,rosterUrl:roster.source};if(candidateOK(c))items.push(c);}}
 const candidates=items.filter(x=>p==='nico'?x.nicoId===id:x.kickSlug===(slug||seed?.kickSlug));
 if(candidates.length!==1)return json({status:'unconfirmed'},200,'no-store');
 const c=candidates[0];if(items.filter(x=>x.nicoId===c.nicoId||x.kickSlug===c.kickSlug||x.x===c.x).length!==1)return json({status:'unconfirmed'},200,'no-store');
 // Bind cache key to the current team card, so edited links never inherit the previous proof.
 const key=new Request(u.origin+'/__cache/creator-cross-552/'+c.nicoId+'/'+c.kickSlug+'/'+c.x+'/'+sources.indexOf(c.rosterUrl));
 try{const hit=await cache.match(key);if(hit){const saved=await hit.json();if(ageOK(saved.at,now,saved.pair?DAY:RETRY)){
  if(!saved.pair)return json({status:'unconfirmed'},200,'no-store');
  if(pairOK(saved.pair,now)&&saved.pair.nicoId===c.nicoId&&saved.pair.kickSlug===c.kickSlug&&saved.pair.x===c.x&&saved.pair.rosterUrl===c.rosterUrl)return json(matches(saved.pair,p,id,slug)?output(saved.pair):{status:'unconfirmed'},200,'no-store');
 }}}catch{}
 let loading=pending.get(key.url);
 if(!loading){loading=(async()=>{let pair=null;try{const [n,k]=await Promise.all([nicoProfile(c.nicoId),kickProfile(c.kickSlug)]);pair=verifyCrossPair552(c,n,k,Math.max(now,clock()));}catch{}
  try{await cache.put(key,json({at:now,pair},200,'public, max-age='+(pair?86400:300)));}catch{}return pair;
 })();pending.set(key.url,loading);loading.finally(()=>pending.delete(key.url));}
 const pair=await loading;
 return json(pair&&matches(pair,p,id,slug)?output(pair):{status:'unconfirmed'},200,'no-store');
}
