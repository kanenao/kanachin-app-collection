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

// Provided team site, not an independently verified operator or confirmed membership.
// Only published exact Kick profile links with explicit channel ID. No hidden or pending members.
const PROVIDED_URL573='https://killakers-77v.pages.dev/members.html',PROVIDED_DATA573='https://killakers-77v.pages.dev/data/members.json';
export function parseProvidedKillakers573(raw){
 try{const data=JSON.parse(raw);if(!Array.isArray(data)||data.length>100)return null;const seen=new Set(),channels=new Set(),rows=[];
 for(const x of data){if(x?.hidden===true||!slug(x?.username)||x.username!==slug(x.username)||/[_-]pending$/i.test(x.username)||x.kickUrl!=='https://kick.com/'+x.username||!Number.isSafeInteger(x.channelId)||x.channelId<=0)continue;const tier=String(x.tier);if(!['1','2','president','LEGEND','KAMIKAZE','JRC','HEAVENS'].includes(tier)||seen.has(x.username)||channels.has(x.channelId))return null;seen.add(x.username);channels.add(x.channelId);rows.push({slug:x.username,channelId:String(x.channelId),tier});}
 return rows.length>=3?rows:null;}catch{return null;}
}
const PROVIDED_SEED573={checkedAt:1798459951984,rows:[{"slug":"muratamasakazu","channelId":"95935816","tier":"KAMIKAZE"},{"slug":"nachisama","channelId":"117518861","tier":"KAMIKAZE"},{"slug":"shiki444","channelId":"79057933","tier":"1"},{"slug":"gongman86","channelId":"88299279","tier":"1"},{"slug":"konkumi0913","channelId":"106222524","tier":"HEAVENS"},{"slug":"sorakurumi0605","channelId":"131574766","tier":"LEGEND"},{"slug":"zekishin","channelId":"78186685","tier":"JRC"},{"slug":"hmdhrys","channelId":"56957676","tier":"2"},{"slug":"cocodia888","channelId":"101560799","tier":"1"},{"slug":"reikosama","channelId":"94361728","tier":"president"},{"slug":"porupon","channelId":"58050409","tier":"1"},{"slug":"yamamotoyuria","channelId":"96769227","tier":"KAMIKAZE"},{"slug":"zvq_nyaco","channelId":"96740421","tier":"HEAVENS"},{"slug":"mygero","channelId":"10740797","tier":"KAMIKAZE"},{"slug":"uritafuufu","channelId":"91204450","tier":"JRC"},{"slug":"kiraki-sho","channelId":"59827854","tier":"2"},{"slug":"taniku700","channelId":"55734337","tier":"1"},{"slug":"tsurunoshin0112","channelId":"128693836","tier":"KAMIKAZE"},{"slug":"seochang","channelId":"58838988","tier":"1"},{"slug":"udoncahannel","channelId":"56843524","tier":"JRC"},{"slug":"re-there","channelId":"137355849","tier":"2"},{"slug":"maonyan_official","channelId":"57102166","tier":"JRC"},{"slug":"bari-kuson1-31","channelId":"122990616","tier":"KAMIKAZE"},{"slug":"momochu2525","channelId":"144773462","tier":"KAMIKAZE"}]};
let providedPending573=null;
async function providedRoster573(origin,{read,cache,json,now}){
 const key=new Request(origin+'/__cache/provided-killakers-573'),valid=x=>x&&Number.isSafeInteger(x.checkedAt)&&x.checkedAt<=now&&now-x.checkedAt<WEEK&&Array.isArray(x.rows)&&x.rows.length>=3&&x.rows.length<=80;
 let old;try{const h=await cache.match(key);if(h)old=await h.json();}catch{}if(valid(old)&&old.checkedAt>=PROVIDED_SEED573.checkedAt)return old;
 if(valid(PROVIDED_SEED573))return PROVIDED_SEED573;if(old?.retryAt>now)return null;if(providedPending573)return providedPending573;
 providedPending573=(async()=>{try{const html=await read(PROVIDED_URL573,{headers:{accept:'text/html'}},200000);if(!/<title>MEMBERS \| 神聖キラッカーズ<\/title>/i.test(html)||!html.includes('https://killakers-77v.pages.dev/members.html')||!html.includes('js/pages/members.js'))throw Error('source');const rows=parseProvidedKillakers573(await read(PROVIDED_DATA573,{headers:{accept:'application/json'}},300000));if(!rows)throw Error('roster');const doc={checkedAt:now,rows};await cache.put(key,json(doc,200,'public,max-age=604800')).catch(()=>{});return doc;}catch{await cache.put(key,json({retryAt:now+3600000},200,'public,max-age=3600')).catch(()=>{});return null;}finally{providedPending573=null;}})();return providedPending573;
}

// Provided public team page, independent operator unverified. Parse only member-card nav links; never retain embedded media or personal details.
const THERIAZ_URL579='https://xpuipuix.github.io/Theriaz/';
export function parseProvidedTheriaz579(html){
 if(typeof html!=='string'||html.length>3200000||!/<\/html\s*>/i.test(html)||plain(html.match(/<title[^>]*>([^]*?)<\/title>/i)?.[1])!=='てぃあーず / Theriaz'||!html.includes('https://x.com/theriaz_kick'))return null;
 const rows=[],seen=new Set(),page=clean(html);
 const cards=[...page.matchAll(/<div\s+class=["']tile["']\s+id=["']card-[a-z0-9_-]{1,40}["']([^>]*)>/gi)];for(let i=0;i<cards.length;i++){const card=cards[i];if(/\bhidden\b|aria-hidden\s*=\s*["']true|display\s*:\s*none/i.test(card[1]))continue;const block=page.slice(card.index+card[0].length,cards[i+1]?.index??page.length),navs=[...block.matchAll(/<nav>([^]{1,3000}?)<\/nav>/gi)];if(navs.length!==1)continue;const m=navs[0];
  const kicks=new Set(),xs=new Set();for(const a of m[1].matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']{1,250})["']/gi)){const k=/^https:\/\/kick\.com\/([a-z0-9_-]{1,40})\/?$/i.exec(a[1]);if(k)kicks.add(k[1].toLowerCase());const x=/^https:\/\/x\.com\/([a-z0-9_]{1,15})\/?$/i.exec(a[1]);if(x&&!/^(?:home|search|explore|intent|share|settings|messages|theriaz_kick)$/i.test(x[1]))xs.add(x[1].toLowerCase());}
  if(kicks.size!==1||xs.size<1||xs.size>3)continue;const k=[...kicks][0];if(seen.has(k))return null;seen.add(k);rows.push({slug:k,x:[...xs].sort()});
 }
 return rows.length>=3&&rows.length<=60?rows:null;
}
const THERIAZ_SEED579={checkedAt:1798462582614,rows:[{slug:'yossan_kuroyuki',x:['yossan_kuroyuki']},{slug:'aisakamegumi',x:['aisaka_game','aisaka_megumi']},{slug:'asukatan',x:['ask0oxo0']},{slug:'kentoobeta',x:['kentoobeta2am']},{slug:'satokib',x:['310kib']},{slug:'occ0809',x:['occ0809']},{slug:'mezotan',x:['zozomnt']},{slug:'gorori3737',x:['gororinun']},{slug:'ooki2525',x:['ooki2525']},{slug:'3zame7nuka',x:['3zame7nuka']},{slug:'rankanatoko',x:['rankanatoko']},{slug:'yazawalyco',x:['xxxlycopinxxx']},{slug:'ririritan',x:['onaka_itai_ooo']},{slug:'fpser_albert',x:['fpser_albert']},{slug:'iris_shirosaki',x:['iris_shirosaki']},{slug:'yoshiox',x:['yoshioxxx11']},{slug:'honeta',x:['nikothinkun']},{slug:'abuabusaisai',x:['unionofcraft_93']},{slug:'waowao2525',x:['waowao0001']}]};
let theriazPending579=null;
async function theriazRoster579(origin,{read,cache,json,now}){const key=new Request(origin+'/__cache/provided-theriaz-579'),valid=d=>d&&Number.isSafeInteger(d.checkedAt)&&d.checkedAt<=now&&now-d.checkedAt<WEEK&&Array.isArray(d.rows)&&d.rows.length>=3&&d.rows.length<=60;let old;try{const hit=await cache.match(key);if(hit)old=await hit.json();}catch{}if(valid(old)&&old.checkedAt>=THERIAZ_SEED579.checkedAt)return old;if(valid(THERIAZ_SEED579))return THERIAZ_SEED579;if(old?.retryAt>now)return null;if(theriazPending579)return theriazPending579;theriazPending579=(async()=>{try{const rows=parseProvidedTheriaz579(await read(THERIAZ_URL579,{headers:{accept:'text/html'}},3200000));if(!rows)throw Error('source');const d={checkedAt:now,rows};await cache.put(key,json(d,200,'public,max-age=604800')).catch(()=>{});return d;}catch{await cache.put(key,json({retryAt:now+3600000},200,'public,max-age=3600')).catch(()=>{});return null;}finally{theriazPending579=null;}})();return theriazPending579;}
const HONRYU_URL579='https://honryukirakkers.com/members',HONRYU_ORIGIN579='https://honryukirakkers.com';
export function honryuMemberRoutes579(html){if(typeof html!=='string'||html.length>300000||!/<\/html\s*>/i.test(html)||plain(html.match(/<title[^>]*>([^]*?)<\/title>/i)?.[1])!=='本流キラッカーズのメンバー一覧|KICK配信者'||!/<link\s+rel=["']canonical["']\s+href=["']https:\/\/honryukirakkers\.com\/members["']/i.test(html))return null;const paths=[...new Set([...clean(html).matchAll(/<a\b[^>]*\bhref=["'](\/members\/[a-z0-9_-]{1,60})["']/gi)].map(m=>m[1]))];return paths.length>=3&&paths.length<=30?paths:null;}
export function parseHonryuProfile579(html,path){if(typeof html!=='string'||html.length>250000||!/^\/members\/[a-z0-9_-]{1,60}$/i.test(path)||!/<\/html\s*>/i.test(html))return null;const url=HONRYU_ORIGIN579+path;try{const graph=[...html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([^]{1,100000}?)<\/script>/gi)].flatMap(m=>{const d=JSON.parse(m[1]);return Array.isArray(d['@graph'])?d['@graph']:[d]});const pages=graph.filter(x=>x?.['@type']==='ProfilePage'&&x.url===url&&x.mainEntity?.['@id']===url+'#person'),people=graph.filter(x=>x?.['@type']==='Person'&&x.url===url&&x['@id']===url+'#person');if(pages.length!==1||people.length!==1||!Array.isArray(people[0].sameAs)||people[0].sameAs.length>30)return null;const kicks=new Set(),xs=new Set();for(const a of people[0].sameAs){if(typeof a!=='string')continue;const k=/^https:\/\/kick\.com\/([a-z0-9_-]{1,40})\/?$/i.exec(a);if(k)kicks.add(k[1].toLowerCase());const x=/^https:\/\/x\.com\/([a-z0-9_]{1,15})\/?$/i.exec(a);if(x&&!/^(?:home|search|explore|intent|share|settings|messages|killakers1)$/i.test(x[1]))xs.add(x[1].toLowerCase());}if(kicks.size!==1||xs.size<1||xs.size>3)return null;return {slug:[...kicks][0],x:[...xs].sort()};}catch{return null;}}
const HONRYU_SEED579={checkedAt:1798462780000,listed:11,rows:[{slug:'koujiroukimura',x:['koujiroukimura']},{slug:'aenmadaio',x:['etzj8jwa7t23739']},{slug:'myuutuu',x:['myuuuutuuuu','myuuuutuuuu2525']},{slug:'afchan',x:['haruharu040404']},{slug:'shibakunn',x:['_s41ba_']},{slug:'tranq-ch',x:['tranq_ch11111']},{slug:'venjotaro',x:['vevevevenjo420']}]};
let honryuPending579=null;
async function honryuRoster579(origin,{read,cache,json,now}){const key=new Request(origin+'/__cache/provided-honryu-579'),valid=d=>d&&Number.isSafeInteger(d.checkedAt)&&d.checkedAt<=now&&now-d.checkedAt<WEEK&&Array.isArray(d.rows)&&d.rows.length>=1&&d.rows.length<=30&&Number.isSafeInteger(d.listed)&&d.listed>=d.rows.length&&d.listed<=30;let old;try{const hit=await cache.match(key);if(hit)old=await hit.json();}catch{}if(valid(old)&&old.checkedAt>=HONRYU_SEED579.checkedAt)return old;if(valid(HONRYU_SEED579))return HONRYU_SEED579;if(old?.retryAt>now)return null;if(honryuPending579)return honryuPending579;honryuPending579=(async()=>{try{const paths=honryuMemberRoutes579(await read(HONRYU_URL579,{headers:{accept:'text/html'}},300000));if(!paths)throw Error('roster');const rows=[];for(let i=0;i<paths.length;i+=3){const batch=await Promise.all(paths.slice(i,i+3).map(async path=>{try{return parseHonryuProfile579(await read(HONRYU_ORIGIN579+path,{headers:{accept:'text/html'}},250000),path);}catch{return null;}}));rows.push(...batch.filter(Boolean));}if(!rows.length||new Set(rows.map(x=>x.slug)).size!==rows.length)throw Error('profiles');const d={checkedAt:now,listed:paths.length,rows};await cache.put(key,json(d,200,'public,max-age=604800')).catch(()=>{});return d;}catch{await cache.put(key,json({retryAt:now+3600000},200,'public,max-age=3600')).catch(()=>{});return null;}finally{honryuPending579=null;}})();return honryuPending579;}
const MUHOU_SITE584='https://muhouchitai.com/members',MUHOU_DATA584='https://muhouchitai.com/api/members';
export function parseProvidedMuhou584(raw){try{const d=JSON.parse(raw);if(d?.source!=='kick-api'||!Array.isArray(d.members)||d.members.length<3||d.members.length>60)return null;const seen=new Set(),rows=[];for(const x of d.members){const k=slug(x?.kickId);if(!k||typeof x.profileUrl!=='string'||!/^https:\/\/kick\.com\/[a-z0-9_-]{1,40}\/?$/i.test(x.profileUrl)||slug(x.profileUrl.replace(/\/$/,'').split('/').at(-1))!==k||seen.has(k))return null;seen.add(k);const twitter=x.twitterStatus==='listed'&&typeof x.twitter==='string'&&/^[A-Za-z0-9_]{1,15}$/.test(x.twitter)&&!/^(?:home|search|explore|intent|share|settings|messages)$/i.test(x.twitter)?[x.twitter.toLowerCase()]:[];rows.push({slug:k,x:twitter});}return rows;}catch{return null;}}
const MUHOU_SEED584={checkedAt:1798464739660,rows:[{slug:'iketube',x:[]},{slug:'rongxingzang',x:['eynrbtpicwfemln']},{slug:'izumikoekake',x:[]},{slug:'miyabikun_reachout',x:['lvvxmiyabixvvl']},{slug:'fuccachan',x:['fuccachan8526']},{slug:'magurokun8787',x:['maguro_hourouk']},{slug:'sapporo7010',x:['na____oto0528']},{slug:'chiko-sapporo',x:['chikotuber']},{slug:'wkenken',x:['vglgobxzkewlt1s']},{slug:'ap22ak22',x:[]},{slug:'gaizar69',x:['gaizar69']},{slug:'o-junjun',x:[]}]};
let muhouPending584=null;
async function muhouRoster584(origin,{read,cache,json,now}){const key=new Request(origin+'/__cache/provided-muhou-584'),valid=d=>d&&Number.isSafeInteger(d.checkedAt)&&d.checkedAt<=now&&now-d.checkedAt<WEEK&&Array.isArray(d.rows)&&d.rows.length>=3&&d.rows.length<=60;let old;try{const hit=await cache.match(key);if(hit)old=await hit.json();}catch{}if(valid(old)&&old.checkedAt>=MUHOU_SEED584.checkedAt)return old;if(valid(MUHOU_SEED584))return MUHOU_SEED584;if(old?.retryAt>now)return null;if(muhouPending584)return muhouPending584;muhouPending584=(async()=>{try{const html=await read(MUHOU_SITE584,{headers:{accept:'text/html'}},250000);if(!/<title>MEMBERS（メンバー）\| 公式 無法地帯 KICKチーム<\/title>/.test(html)||!html.includes('https://muhouchitai.com/members')||!html.includes('/api/members'))throw Error('source');const rows=parseProvidedMuhou584(await read(MUHOU_DATA584,{headers:{accept:'application/json'}},250000));if(!rows)throw Error('members');const d={checkedAt:now,rows};await cache.put(key,json(d,200,'public,max-age=604800')).catch(()=>{});return d;}catch{await cache.put(key,json({retryAt:now+3600000},200,'public,max-age=3600')).catch(()=>{});return null;}finally{muhouPending584=null;}})();return muhouPending584;}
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
 const [provided,theriaz,honryu,muhou]=crossOnly552?[null,null,null,null]:await Promise.all([providedRoster573(origin,{read,cache,json,now}),theriazRoster579(origin,{read,cache,json,now}),honryuRoster579(origin,{read,cache,json,now}),muhouRoster584(origin,{read,cache,json,now})]);return json({status:result.every(Boolean)?'ok':result.some(Boolean)?'partial':'unavailable',sources:result.filter(Boolean),...(!crossOnly552?{provided573:provided?{kind:'killakers',source:PROVIDED_URL573,operatorVerified:false,...provided}:null,providedTheriaz579:theriaz?{kind:'theriaz',source:THERIAZ_URL579,operatorVerified:false,...theriaz}:null,providedHonryu579:honryu?{kind:'honryu',source:HONRYU_URL579,operatorVerified:false,...honryu}:null,providedMuhou584:muhou?{kind:'muhou',source:MUHOU_SITE584,operatorVerified:false,...muhou}:null}:{})},200,'public, max-age=300');
}
