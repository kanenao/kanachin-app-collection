// Team memberships are read from the teams' own published member pages, not ranking aggregators.
const WEEK=7*86400000;
export const TEAM_SOURCES={
 kickers:{url:'https://kickers.tokyo/members',teams:['キッカーズ','キッカーズ2','キッカーズ3','キッカーズマネ']},
 yukickers:{url:'https://yukickers.jp/members',teams:['ユキッカーズ']},
 asukkers:{url:'https://asukkers.vercel.app/members',teams:['アスッカーズ']},
 rhap:{url:'https://rhapkkers.boo.jp/members.html',teams:['ラプッカーズ']},
 skippers:{url:'https://www.ufkkjp.com/skippers',teams:['スキッパーズ','スキッパーズ2']}
};
const slug=v=>typeof v==='string'&&/^[a-z0-9_-]{1,40}$/i.test(v)?v.toLowerCase():null;
const unique=a=>[...new Set(a.map(slug).filter(Boolean))].sort();
const plain=v=>String(v||'').replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;/g,' ').trim().normalize('NFKC');
const clean=v=>v.replace(/<!--[^]*?-->|<(script|style)\b[^>]*>[^]*?<\/\1\s*>/gi,'');
function ids(html){return unique([...html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']https:\/\/(?:www\.)?kick\.com\/([a-z0-9_-]{1,40})\/?["'][^>]*>/gi)].map(m=>m[1]));}
function headings(html){return [...html.matchAll(/<h([1-6])\b[^>]*>([^]*?)<\/h\1\s*>/gi)].map(m=>({start:m.index,end:m.index+m[0].length,text:plain(m[2]).replace(/\s/g,'')}));}
function validRoster(kind,data){if(!data||Object.keys(data).length!==TEAM_SOURCES[kind].teams.length)return null;const result={};for(const name of TEAM_SOURCES[kind].teams){const members=data[name];if(!Array.isArray(members)||members.length<2||members.length>80||members.some(x=>!slug(x)))return null;result[name]=unique(members);if(result[name].length!==members.length)return null;}return result;}
export function parseTeamRoster(kind,html,script=''){
 if(!TEAM_SOURCES[kind]||typeof html!=='string'||html.length>6000000||!/<\/html\s*>/i.test(html))return null;
 const title=plain(html.match(/<title[^>]*>([^]*?)<\/title>/i)?.[1]),page=clean(html),h=headings(page),source=TEAM_SOURCES[kind];
 if(kind==='kickers'){
  if(!title.includes('キッカーズ公式サイト')||!title.includes('メンバー')||!script||script.length>3000000)return null;
  const names={'1st':'キッカーズ','2nd':'キッカーズ2','3rd':'キッカーズ3','manager':'キッカーズマネ'},out=Object.fromEntries(source.teams.map(t=>[t,[]])),seen=new Set();
  // Current member objects have an exact id, romanName, member image, same-slug Kick link and team array.
  // Historical articles and other links do not satisfy this schema. Never execute the downloaded JS.
  for(const m of script.matchAll(/\{id:"([a-z0-9_-]{1,40})",name:"[^"\r\n]{1,100}",romanName:"[^"\r\n]{1,120}",role:"[^"\r\n]{1,100}",image:"\/image\/members\/[^"\r\n]{1,180}",socials:\{([^}]{1,1200})\}[^]{0,1800}?team:\[([^\]]{0,80})\]/gi)){
   const id=slug(m[1]),link=m[2].match(/(?:^|,)kick:"https:\/\/kick\.com\/([a-z0-9_-]{1,40})\/?"/i)?.[1];
   if(!id||slug(link)!==id||seen.has(id))return null;seen.add(id);
   let team;try{team=JSON.parse('['+m[3]+']')}catch{return null}
   if(!Array.isArray(team)||team.some(t=>!Object.hasOwn(names,t)))return null;
   for(const t of team)out[names[t]].push(id);
  }
  return seen.size>=15?validRoster(kind,out):null;
 }
 if(kind==='yukickers'){
  if(!title.includes('ユキッカーズ')||!script||script.length>300000)return null;
  const raw=script.match(/^\s*window\.YUKICKERS_MEMBERS\s*=\s*(\[[\s\S]*\])\s*;\s*$/)?.[1];if(!raw)return null;
  try{const list=JSON.parse(raw);if(!Array.isArray(list)||list.length>80)return null;const rows=list.filter(x=>x?.showInList===true&&x.isAdmin!==true&&slug(x.kick)).map(x=>slug(x.kick));return rows.length>=5?validRoster(kind,{'ユキッカーズ':unique(rows)}):null;}catch{return null}
 }
 if(kind==='asukkers'){
  if(!title.includes('アスッカーズ公式ホームページ')||!title.includes('メンバー紹介')||h.filter(x=>x.text).length<10)return null;
  return validRoster(kind,{'アスッカーズ':ids(page)});
 }
 if(kind==='rhap'){
  if(!title.includes('ラプッカーズ')||!title.includes('メンバー紹介'))return null;
  const m=h.find(x=>x.text==='MEMBERS');return m?validRoster(kind,{'ラプッカーズ':ids(page.slice(m.end))}):null;
 }
 if(kind==='skippers'){
  if(!title.includes('スキッパーズ'))return null;const a=h.filter(x=>/^一軍メンバー(?:\(\d+名\))?$/.test(x.text)),b=h.filter(x=>/^二軍メンバー(?:\(\d+名\))?$/.test(x.text)),c=h.filter(x=>x.text.toLowerCase()==='specialcategory');
  if(a.length!==1||b.length!==1||c.length!==1||!(a[0].start<b[0].start&&b[0].start<c[0].start))return null;
  const one=ids(page.slice(a[0].end,b[0].start)),two=ids(page.slice(b[0].end,c[0].start));
  return one.some(x=>two.includes(x))?null:validRoster(kind,{'スキッパーズ':one,'スキッパーズ2':two});
 }
 return null;
}
// Only explicit platform account links (not names, videos, posts, or unrelated links) in the same official member article.
// Require a single exact public X account also confirmed independently on both platform profiles before any public pairing.
export function asukkersCrossCandidates552(html){
 if(typeof html!=='string'||html.length>6000000||!/<\/html\s*>/i.test(html)||!plain(html.match(/<title[^>]*>([^]*?)<\/title>/i)?.[1]).includes('アスッカーズ公式ホームページ'))return [];
 const out=[];
 for(const m of clean(html).matchAll(/<article\b([^>]*\bdata-member-card\b[^>]*)>([^]*?)<\/article\s*>/gi)){
  const k=slug(m[1].match(/\bdata-kick-slug\s*=\s*["']([a-z0-9_-]{1,40})["']/i)?.[1]);if(!k)continue;const nicos=new Set(),kicks=new Set(),xs=new Set();
  // Only the member's own social-links block, not biography or image description.
  const blocks=[...m[2].matchAll(/<div\b[^>]*\bclass\s*=\s*["']sns-links["'][^>]*>([^]*?)<\/div\s*>/gi)];if(blocks.length!==1)continue;
  for(const a of blocks[0][1].matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']{1,500})["']/gi)){
   try{const u=new URL(a[1].replace(/&amp;/gi,'&'));if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)continue;
    const n=/^\/user\/([1-9]\d{0,14})\/?$/.exec(u.pathname);if(['www.nicovideo.jp','nicovideo.jp'].includes(u.hostname)&&n)nicos.add(n[1]);
    const ck=/^\/([a-z0-9_-]{1,40})\/?$/i.exec(u.pathname);if(['kick.com','www.kick.com'].includes(u.hostname)&&ck)kicks.add(ck[1].toLowerCase());
    const x=/^\/([a-z0-9_]{1,15})\/?$/i.exec(u.pathname);if(['x.com','www.x.com','twitter.com','www.twitter.com'].includes(u.hostname)&&x&&!/^(?:home|search|explore|intent|share|settings|messages)$/i.test(x[1]))xs.add(x[1].toLowerCase());
   }catch{}
  }
  if(nicos.size===1&&kicks.size===1&&kicks.has(k)&&xs.size===1)out.push({nicoId:[...nicos][0],kickSlug:k,x:[...xs][0]});
 }
 return out.filter(a=>out.filter(v=>v.nicoId===a.nicoId).length===1&&out.filter(v=>v.kickSlug===a.kickSlug).length===1&&out.filter(v=>v.x===a.x).length===1);
}

// The official YUKICKERS member file publishes structured account fields, not inferred names.
export function yukickersCrossCandidates552(script){
 if(typeof script!=='string'||script.length>300000)return [];
 const raw=script.match(/^\s*window\.YUKICKERS_MEMBERS\s*=\s*(\[[\s\S]*\])\s*;\s*$/)?.[1];if(!raw)return [];
 try{const list=JSON.parse(raw);if(!Array.isArray(list)||list.length>80)return [];
 const out=list.filter(r=>r?.showInList===true&&r.isAdmin!==true).map(r=>({nicoId:String(r.niconico??''),kickSlug:slug(r.kick),x:typeof r.twitter==='string'?r.twitter.replace(/^@/,'').toLowerCase():''})).filter(r=>/^[1-9]\d{0,14}$/.test(r.nicoId)&&r.kickSlug&&/^[a-z0-9_]{1,15}$/.test(r.x)&&!/^(?:home|search|explore|intent|share|settings|messages)$/i.test(r.x));
 return out.filter(a=>out.filter(v=>v.nicoId===a.nicoId).length===1&&out.filter(v=>v.kickSlug===a.kickSlug).length===1&&out.filter(v=>v.x===a.x).length===1);
 }catch{return [];}
}

export function teamScriptPath(kind,html){
 if(kind==='kickers'){
  const tags=[...html.matchAll(/<script\b[^>]*\bsrc=["'](\/assets\/index-[a-zA-Z0-9_-]{1,80}\.js)["']/g)].map(x=>x[1]);return tags.length===1?'https://kickers.tokyo'+tags[0]:null;
 }
 if(kind==='yukickers'){
  const tags=[...html.matchAll(/<script\b[^>]*\bsrc=["'](?:\.\/)?(members\.js(?:\?v=[a-zA-Z0-9_-]{1,80})?)["']/g)].map(x=>x[1]);return tags.length===1?'https://yukickers.jp/'+tags[0]:null;
 }
 return null;
}
// INITIAL_ROSTERS is a timestamped, reproducible snapshot from the five source URLs above.
// It seeds the first week and avoids fetching these same member pages for every visitor.
export const INITIAL_ROSTERS={"kickers":{"checkedAt":1798391851827,"teams":{"キッカーズ":["220ninimaru","hashimotokun78","hoshishibuya","minaminomao","ottan25","teamtemaki","toro72","yokoyamamidori","zingisukan2525","zokkunzokkun"],"キッカーズ2":["cululfx","kofunaba_kent","neji_kouchou","orehareowakiga","shimitchan2525","sinyacho","unikun52","yamaoka0405"],"キッカーズ3":["akane_kick","dojou2525","goinkyo","hamu198","ikesuka","koiwaiking","mikan666","sinzi_jimny","tanaka2026","tomii1016"],"キッカーズマネ":["kanata_2525","mikeneko","naoki213"]}},"yukickers":{"checkedAt":1798391866976,"teams":{"ユキッカーズ":["04miki05","doku_m","inosisi0909","magamari0x0","muramako","nabo66","nemuko_1111","nodazourip","onetaro2016","oomayu","persiagg","pino","ponchan_2525","sigusigu0714","toromi2525","weipatakahashi","yami8311","yossan_kuroyuki","yuki_0121"]}},"asukkers":{"checkedAt":1798391870016,"teams":{"アスッカーズ":["akinashama","akirametai_hime","aladdin_2525","butib","chippoiwatashi","dekamomochan","dokaxyz_yuu","fujishima300ps","himawari_sunflower","itou3","karuki","kase10_4","komako2525","lcare7","marinyan","mocch","naoshima331","ninpo20","ooki2525","piyoko17","robert2525","ryochan09","sekishingo0226","sherikofu25","tajimahalkobayashi","tsuyama_n","ydyd_tan"]}},"rhap":{"checkedAt":1798391871974,"teams":{"ラプッカーズ":["4848camel","amuna_dayon","hoimiso_rapzatu","kakaku252525","kariko2525","tachibanabyakuya","xxmaronchanxx"]}},"skippers":{"checkedAt":1798391875332,"teams":{"スキッパーズ":["herajo","hikaru0303","hirokick0712","komachik1221k","kunidepp2525","nobuheadchef","sera_0209","tjajianking2222"],"スキッパーズ2":["4848camel","bunamayu","daichan05","kotti_oide","miyachantv","tagamidesu","takuyan","tsukineko","xkaosux7","yutsuokundesu"]}}};

export const LEGACY_REFERENCE_TEAMS538=Object.freeze(['神聖キラッカーズ','神聖キラッカーズ2','本流キラッカーズ','無法地帯','イルカの輪','てぃあーず','フラワーズ']);
// Only carry the old ranking's own already-observed account-bound reference label.
// It is not a team roster, current membership or a new third-party retrieval.
export function legacyTeamReference538(r,fetchedAt,now=Date.now()){
 if(!r||typeof r.id!=='string'||slug(r.id)!==r.id||r.kickTeamSource!=='参考掲載情報（公式未確認）'||r.held||r.stale||r.live===false||!Number.isSafeInteger(fetchedAt)||fetchedAt>now+30000||now-fetchedAt>180000)return null;
 const uid=String(r.kickBroadcasterId??'');if(!/^[1-9]\d{0,14}$/.test(uid)||r.kickOfficialId!=null&&String(r.kickOfficialId)!==uid)return null;
 if(!Array.isArray(r.kickTeams)||r.kickTeams.length>16)return null;
 const names=[...new Set(r.kickTeams.filter(v=>LEGACY_REFERENCE_TEAMS538.includes(v)))];if(!names.length)return null;
 return {source:'legacy-home-reference',slug:r.id,accountId:uid,observedAt:fetchedAt,teams:names,membershipCheckedAt:null};
}
// Public official member card links checked 2026-12-28 JST. These are only candidates until both platform profiles confirm the same X account.
const CROSS_CANDIDATES_SEED552={asukkers:{checkedAt:1798395330000,items:[{"nicoId":"11908507","kickSlug":"himawari_sunflower","x":"himawari2570"},{"nicoId":"126140623","kickSlug":"komako2525","x":"mogmogsinaikoma"},{"nicoId":"137350430","kickSlug":"karuki","x":"kartki1113"},{"nicoId":"96058168","kickSlug":"robert2525","x":"ltvzwiv6ibwymn7"}]},yukickers:{checkedAt:1798395840000,items:[{nicoId:"61407180",kickSlug:"toromi2525",x:"toromin2525"},{nicoId:"387778",kickSlug:"muramako",x:"muramako_2525"}]}};
const pending=new Map();
export async function teamRosterResponse(request,{read,cache,json,now=Date.now(),crossOnly552=false}){
 if(request.method!=='GET')return json({status:'error'},405,'no-store');
 const origin=new URL(request.url).origin;
 async function one(kind){
  const key=new Request(origin+'/__cache/kick-team-roster285/'+kind),source=TEAM_SOURCES[kind];
  const usable=x=>x&&Number.isSafeInteger(x.checkedAt)&&x.checkedAt<=now&&now-x.checkedAt<WEEK&&validRoster(kind,x.teams);
  let old;try{const hit=await cache.match(key);if(hit)old=await hit.json();}catch{}
  const seed=INITIAL_ROSTERS[kind];
  // An internal creator lookup reuses the existing roster refresh/cache. A legacy cached roster may lack expanded link metadata.
  if(crossOnly552&&CROSS_CANDIDATES_SEED552[kind]){const links=CROSS_CANDIDATES_SEED552[kind];
   if(usable(old)&&Array.isArray(old.crossCandidates552))return old;
   if(usable(seed)&&now>=links.checkedAt&&now-links.checkedAt<WEEK)return {...seed,crossCandidates552:links.items,crossCheckedAt552:links.checkedAt};
  }else if(usable(old)&&(!usable(seed)||old.checkedAt>=seed.checkedAt))return old;
  if(!crossOnly552&&usable(seed)){try{await cache.put(key,json(seed,200,'public, max-age='+Math.max(1,Math.floor((seed.checkedAt+WEEK-now)/1000))));}catch{}return seed;}
  if(old?.retryAt>now)return null;
  if(pending.has(kind))return pending.get(kind);
  const promise=(async()=>{try{
   const html=await read(source.url,{headers:{accept:'text/html'}},6000000),scriptUrl=teamScriptPath(kind,html),script=scriptUrl?await read(scriptUrl,{headers:{accept:'application/javascript,text/javascript'}},3000000):'';
   const teams=parseTeamRoster(kind,html,script);if(!teams)throw Error('unverified roster');
   const result={checkedAt:now,teams,...(kind==='asukkers'?{crossCandidates552:asukkersCrossCandidates552(html),crossCheckedAt552:now}:kind==='yukickers'?{crossCandidates552:yukickersCrossCandidates552(script),crossCheckedAt552:now}:{})};try{await cache.put(key,json(result,200,'public, max-age=604800'));}catch{}return result;
  }catch{try{await cache.put(key,json({retryAt:now+3600000},200,'public, max-age=3600'));}catch{}return null;}finally{pending.delete(kind);}})();
  pending.set(kind,promise);return promise;
 }
 const result=await Promise.all((crossOnly552?Object.keys(CROSS_CANDIDATES_SEED552):Object.keys(TEAM_SOURCES)).map(async kind=>{const data=await one(kind);return data?{kind,source:TEAM_SOURCES[kind].url,checkedAt:data.checkedAt,teams:data.teams,...(crossOnly552?{crossCandidates552:data.crossCandidates552||[],crossCheckedAt552:data.crossCheckedAt552||0}:{})}:null;}));
 return json({status:result.every(Boolean)?'ok':result.some(Boolean)?'partial':'unavailable',sources:result.filter(Boolean)},200,'public, max-age=300');
}
