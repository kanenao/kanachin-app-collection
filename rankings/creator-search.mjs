// Search only public identities that this ranking has actually recorded.
// Directory lives alongside the existing permanent creator archive.
const DIR='creator-directory-307:',RECORD='creator-record-292:',MIG='creator-directory-migration-307:';
const service=p=>p==='nico'||p==='kick';
const uid=x=>/^[1-9]\d{0,14}$/.test(String(x??''))?String(x):'';
const slug=x=>typeof x==='string'&&/^[a-z0-9_-]{1,40}$/.test(x);
export const validSearchId307=(p,id)=>p==='nico'?/^[uc][1-9]\d{0,14}$/.test(id||''):p==='kick'?/^(?:u[1-9]\d{0,14}|s[a-z0-9_-]{1,40})$/.test(id||''):false;
const prefix=p=>DIR+p+':',key=(p,id)=>prefix(p)+id;
const text=(s,n=100)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const stamp=(x,now)=>Number.isSafeInteger(x)&&x>0&&x<=now+30000;
export const normalizeSearch307=s=>text(s,120).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60)).replace(/\s+/g,'');
function avatar307(p,id,x){try{const u=new URL(x);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return '';if(p==='kick'&&u.hostname==='files.kick.com'&&/^\/images\/user\/\d+\/profile_image\/[a-zA-Z0-9_./-]+\.(?:jpe?g|png|webp)$/i.test(u.pathname)&&(!id.startsWith('u')||u.pathname.split('/')[3]===id.slice(1)))return u.href;if(p==='nico'&&['img.nicoprofile.nimg.jp','secure-dcdn.cdn.nimg.jp','usericon.nimg.jp','icon.nimg.jp','ch.nicovideo.jp'].includes(u.hostname)&&/\.(?:jpe?g|png|webp|gif)$/i.test(u.pathname))return u.href;}catch{}return '';}
function profile(p,r,now){const id=r?.creator||r?.id,at=r?.lastSeen??r?.at;if(!validSearchId307(p,id)||!stamp(at,now))return null;const handle=p==='kick'?(slug(r.slug)?r.slug:id.startsWith('s')?id.slice(1):''):'';if(p==='kick'&&id.startsWith('s')&&handle!==id.slice(1))return null;const source=r.source==='event'?'event':'stream',name=text(r.name);if(!name)return null;return {platform:p,id,name,slug:handle,avatar:avatar307(p,id,r.avatar),lastSeen:at,lastStream:source==='stream'?at:null,lastEvent:source==='event'?at:null,streamTitle:source==='stream'?text(r.title,150):''};}
function merge(a,b){if(!a)return {...b,aliases:b.aliases||[]};const recent=b.lastSeen>=a.lastSeen,latest=recent?b:a,streamNew=b.lastStream&&(b.lastStream>=(a.lastStream||0)),lastStream=Math.max(a.lastStream||0,b.lastStream||0)||null,lastEvent=Math.max(a.lastEvent||0,b.lastEvent||0)||null;
 // Keep a few prior public names associated with this exact identity; never merge IDs by display name.
 const aliases=[...new Set([a.name,b.name,...(a.aliases||[]),...(b.aliases||[])].filter(x=>x&&x!==latest.name))].slice(0,8);
 return {...a,...latest,slug:streamNew?b.slug||a.slug:a.slug||b.slug,avatar:streamNew?b.avatar||a.avatar:a.avatar||b.avatar,lastSeen:Math.max(a.lastSeen,b.lastSeen),lastStream,lastEvent,streamTitle:streamNew?b.streamTitle:a.streamTitle,aliases};}
export async function saveCreatorDirectory307(storage,p,records,now=Date.now()){
 if(!service(p)||!Array.isArray(records))return 0;const map=new Map();
 for(const raw of records){const r=profile(p,raw,now);if(!r)continue;const k=key(p,r.id);map.set(k,merge(map.get(k),r));}
 const entries=[...map],count=entries.length;for(let i=0;i<count;i+=80){const batch=entries.slice(i,i+80),old=await storage.get(batch.map(([k])=>k)),out={};for(const [k,r] of batch){const prior=old.get(k),latest=merge(prior,r);if(!prior||JSON.stringify(prior)!==JSON.stringify(latest))out[k]=latest;}if(Object.keys(out).length)await storage.put(out);}return count;
}
export async function migrateCreatorDirectory307(storage,p,now=Date.now(),limit=500){
 if(!service(p))throw Error('platform');const mk=MIG+p,prev=await storage.get(mk);if(prev?.complete)return prev;
 const opts={prefix:RECORD+p+':',limit,...(prev?.cursor?{startAfter:prev.cursor}:{})},rows=[...await storage.list(opts)];
 await saveCreatorDirectory307(storage,p,rows.map(([,v])=>v),now);
 const next={complete:rows.length<limit,cursor:rows.at(-1)?.[0]||prev?.cursor||null,scanned:(prev?.scanned||0)+rows.length};await storage.put({[mk]:next});return next;
}
export function eventDirectoryRows307(raw,now=Date.now()){
 if(raw?.status!=='ok'||!stamp(raw.checkedAt,now)||now-raw.checkedAt>60000)return [];
 const event=raw.eventNews||{},rows=[],validKey=k=>/^20\d{2}(?:0[1-9]|1[0-2])-(?:giftevent|nicoadevent|event)-[a-z0-9_-]{1,100}$/i.test(k||'')&&!k.includes('-kohaku-');
 const add=(r,at,id)=>{const name=text(r?.name);if(!id||!name||!stamp(at,now)||!Number.isSafeInteger(r.rank)||r.rank<1||!Number.isSafeInteger(r.points)||r.points<0)return;rows.push({creator:id,name,at,source:'event'});};
 const arr=(x,n)=>Array.isArray(x)?x.slice(0,n):[];
 for(const r of [...arr(event.standings,12000),...arr(event.latestStandings,12000),...arr(event.history,12000)])if(r?.scope==='event'&&validKey(r.key)&&uid(r.userId))add(r,r.at,'u'+uid(r.userId));
 for(const e of arr(event.endedGift169,120))if(e?.ended===true&&validKey(e.key))for(const r of arr(e.rows,12000))if(uid(r.userId))add(r,e.checkedAt,'u'+uid(r.userId));
 for(const r of [...arr(raw.revenueRankings,12000),...arr(raw.adRankings,12000)]){const m=/^(user|ch):([1-9]\d{0,14})$/.exec(r?.owner||'');if(m)add(r,r.checkedAt,(m[1]==='user'?'u':'c')+m[2]);}
 const dedup=new Map();for(const r of rows){const old=dedup.get(r.creator);if(!old||r.at>old.at)dedup.set(r.creator,r);}return [...dedup.values()];
}
export const validSearchCursor307=(p,c)=>service(p)&&typeof c==='string'&&c.startsWith(prefix(p))&&validSearchId307(p,c.slice(prefix(p).length));
function query307(p,value){let q=normalizeSearch307(value);if(!q)return {q:'',id:null};const url=/^https:\/\/(?:www\.)?nicovideo\.jp\/user\/([1-9]\d{0,14})(?:\/live_programs)?\/?$/.exec(q),ch=/^https:\/\/ch\.nicovideo\.jp\/ch([1-9]\d{0,14})\/?$/.exec(q),kick=/^https:\/\/kick\.com\/([a-z0-9_-]{1,40})\/?$/.exec(q);if(url||ch)return {q,id:p==='nico'?(url?'u'+url[1]:'c'+ch[1]):'!'};if(kick)return {q:p==='kick'?kick[1]:'!',id:null};if(p==='kick'&&q.startsWith('@'))q=q.slice(1);if(p==='nico'&&/^ch[1-9]\d{0,14}$/.test(q))return {q,id:'c'+q.slice(2)};return {q,id:validSearchId307(p,q)&&/^[uc]\d+$/.test(q)?q:null};}
function score(r,{q,id}){if(id)return r.id===id?10:0;if(!q)return 1;const names=[r.name,...(r.aliases||[])].map(normalizeSearch307),handle=normalizeSearch307(r.slug),number=r.id.startsWith('s')?'':r.id.slice(1);if(r.id===q||number===q||handle===q||names[0]===q)return 5;if(names.includes(q))return 4;if(names.some(x=>x.startsWith(q))||handle.startsWith(q))return 3;if(names.some(x=>x.includes(q))||handle.includes(q)||number.includes(q))return 2;return 0;}
export async function searchCreatorDirectory307(storage,p,query='',cursor=null,{now=Date.now(),pageSize=30,scanLimit=1500}={}){
 if(!service(p)||typeof query!=='string'||query.length>120||cursor!==null&&!validSearchCursor307(p,cursor))throw Error('search parameters');
 const q=query307(p,query),migration=await storage.get(MIG+p),results=[];let scanned=0,after=cursor,more=false;
 const exact=q.id?[q.id]:/^[1-9]\d{0,14}$/.test(q.q)?(p==='nico'?['u'+q.q,'c'+q.q]:['u'+q.q]):[];
 if(exact.length){if(cursor)return {status:'ok',platform:p,rows:[],nextCursor:null,indexComplete:migration?.complete===true,checkedAt:now};const direct=[];for(const id of exact)if(validSearchId307(p,id)){const stored=await storage.get(key(p,id)),fallback=stored?null:[...await storage.list({prefix:RECORD+p+':'+id+':',reverse:true,limit:1})][0]?.[1],r=stored||profile(p,fallback,now);if(r)direct.push(r);}if(direct.length||q.id)return {status:'ok',platform:p,rows:direct,nextCursor:null,indexComplete:migration?.complete===true,checkedAt:now};}
 // Cursor is the last examined identity, not a rank offset. No result
 // can be silently lost when a creator is updated or a page is sparse.
 while(scanned<scanLimit&&results.length<pageSize){
  const size=Math.min(250,scanLimit-scanned),batch=[...await storage.list({prefix:prefix(p),limit:size,...(after?{startAfter:after}:{})})];if(!batch.length){more=false;break;}
  more=batch.length===size;let processed=0;for(const [k,r] of batch){after=k;scanned++;processed++;const s=score(r,q);if(s)results.push({r,s});if(results.length>=pageSize){more=more||processed<batch.length;break;}}
  if(!more||results.length>=pageSize)break;
 }
 results.sort((a,b)=>b.s-a.s||b.r.lastSeen-a.r.lastSeen||a.r.id.localeCompare(b.r.id));
 return {status:'ok',platform:p,rows:results.map(x=>x.r),nextCursor:more?after:null,indexComplete:migration?.complete===true,checkedAt:now};
}
