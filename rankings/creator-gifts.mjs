// First-party public event observations, independent of whether a creator is currently live.
const EVENT='creator-gift-event-302:',META='creator-gift-meta-302:',SUPPORT='creator-gift-support-302:';
const uid=x=>/^[1-9]\d{0,14}$/.test(String(x??''))?String(x):'';
const creator=x=>typeof x==='string'&&/^[uc][1-9]\d{0,14}$/.test(x);
const keyOK=x=>typeof x==='string'&&/^20\d{4}-(?:giftevent|nicoadevent|event)-[a-z0-9_-]{1,100}$/i.test(x)&&!x.includes('-kohaku-');
const kohakuHistory318=k=>typeof k==='string'&&/^20\d{2}(?:0[1-9]|1[0-2])-kohaku-(?:aka|shiro)$/.test(k);
const metricOK=x=>x==='gift'||x==='advertising';
const rankOK=x=>Number.isSafeInteger(x)&&x>0&&x<=1000000;
const pointsOK=x=>Number.isSafeInteger(x)&&x>=0;
const stamp=x=>typeof x==='number'?x:Date.parse(x);
const atOK=(x,now)=>Number.isSafeInteger(x)&&x>0&&x<=now+30000;
const text=(x,n=200)=>typeof x==='string'?x.trim().slice(0,n):'';
function url(x){try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&['blog.nicovideo.jp','audition.nicovideo.jp','koken.nicovideo.jp','nicolive-img.cdn.nimg.jp','secure-dcdn.cdn.nimg.jp','ir.cdn.nimg.jp'].includes(u.hostname)?u.href:null;}catch{return null;}}
const cursorOK=(id,c)=>typeof c==='string'&&c.startsWith(EVENT+id+':')&&(keyOK(c.slice((EVENT+id+':').length))||kohakuHistory318(c.slice((EVENT+id+':').length)));
export const validGiftCursor302=cursorOK;
function mergeMeta(a,b){if(!a)return b;
 const prefer=b.priority>=a.priority&&b.phaseAt>=a.phaseAt||b.phaseAt>a.phaseAt+1800000;
 const phase=b.period!=='unknown'&&(a.period==='unknown'||prefer),m=phase?b:a;
 return {key:a.key,title:prefer?b.title||a.title:a.title||b.title,metric:a.metric,url:prefer?b.url||a.url:a.url||b.url,banner:prefer?b.banner||a.banner:a.banner||b.banner,start:prefer?b.start||a.start:a.start||b.start,end:prefer?b.end||a.end:a.end||b.end,period:m.period,phaseAt:m.phaseAt,priority:m.priority};
}
export function collectCreatorGifts302({active,news,official,daily,now=Date.now(),only=null,archive=false}={}){
 const meta=new Map(),obs=new Map(),support=new Map(),recent=[];
 const addMeta=(r,at,priority)=>{if(!keyOK(r?.key)||!metricOK(r.metric)||!atOK(at,now))return;const period=['active','ended','upcoming'].includes(r.period)?r.period:'unknown';const start=stamp(r.start),end=stamp(r.end);const x={key:r.key,title:text(r.title)||r.key,metric:r.metric,url:url(r.officialArticleUrl266||r.articleUrl163||r.url),banner:url(r.bannerUrl),start:Number.isSafeInteger(start)&&start>0?start:null,end:Number.isSafeInteger(end)&&end>0?end:null,period,phaseAt:at,priority};meta.set(x.key,mergeMeta(meta.get(x.key),x));};
 const add=(r,key,metric,at,final=false,allowStale=false)=>{const id=uid(r?.userId);if(!id||only&&only!=='u'+id||!keyOK(key)||!metricOK(metric)||!rankOK(r.rank)||!pointsOK(r.points)||!atOK(at,now)||r.stale===true&&!allowStale)return;
  const k='u'+id+'|'+key,x={creator:'u'+id,key,metric,title:text(r.title),at,rank:r.rank,points:r.points,final:final===true,stale:r.stale===true};const prev=obs.get(k);
  if(!prev)obs.set(k,{...x,firstAt:at,bestRank:r.rank,bestAt:at,peakPoints:r.points,finalRank:final?r.rank:null,finalPoints:final?r.points:null,finalAt:final?at:null});
  else {const latest=at>prev.at||at===prev.at&&(!x.stale||prev.stale)?x:prev;obs.set(k,{...prev,...latest,firstAt:Math.min(prev.firstAt,at),bestRank:Math.min(prev.bestRank,r.rank),bestAt:r.rank<prev.bestRank?at:prev.bestAt,peakPoints:Math.max(prev.peakPoints,r.points),finalRank:final?r.rank:prev.finalRank,finalPoints:final?r.points:prev.finalPoints,finalAt:final?at:prev.finalAt});}
 };
 // Import only the actual saved values/ranks from available daily records, not inferred event membership.
 if(only?.startsWith('u'))for(const day of (daily?.rows||[]).slice(0,14))for(const [key,r] of Object.entries(day.events||{})){if(!keyOK(key)||!metricOK(r.metric)||!rankOK(r.lastRank)||!pointsOK(r.lastValue)||!atOK(r.lastAt,now))continue;addMeta({...r,key,period:'unknown'},r.lastAt,0);add({userId:only.slice(1),rank:r.lastRank,points:r.lastValue,title:r.title},key,r.metric,r.lastAt);const q=obs.get(only+'|'+key);if(q){if(rankOK(r.bestRank)&&r.bestRank<q.bestRank&&atOK(r.bestAt,now)){q.bestRank=r.bestRank;q.bestAt=r.bestAt;}if(atOK(r.firstAt,now))q.firstAt=Math.min(q.firstAt,r.firstAt);if(pointsOK(r.peakValue))q.peakPoints=Math.max(q.peakPoints,r.peakValue);}}
 const freshNews=news?.status==='ok'&&atOK(news.checkedAt,now)&&now-news.checkedAt<=600000;
 if(freshNews){const e=news.eventNews||{};
  for(const c of (e.catalog162||[]).slice(0,120))addMeta(c,news.checkedAt,1);
  for(const r of [...(e.history||[]).slice(0,archive?60000:1200),...(e.standings||[]).slice(0,3000),...(e.latestStandings||[]).slice(0,3000)])if(r.scope==='event'){const m=meta.get(r.key);if(keyOK(r.key)&&metricOK(r.metric)&&!m)addMeta({...r,period:'unknown'},news.checkedAt,0);add(r,r.key,r.metric,r.at,false,true);}
  for(const [field,kind] of [['revenueRankings','gift'],['adRankings','advertising']])for(const r of (news[field]||[]).slice(0,100)){const m=/^(user|ch):([1-9]\d{0,14})$/.exec(r.owner||'');if(!m||!rankOK(r.rank)||!pointsOK(r.points))continue;const id=(m[1]==='user'?'u':'c')+m[2];if(only&&id!==only)continue;const at=atOK(r.checkedAt,now)?r.checkedAt:news.checkedAt;const v=support.get(id)||{creator:id};v[kind]={rank:r.rank,points:r.points,at};support.set(id,v);}
  if(only?.startsWith('u'))for(const r of (news.events||[]).slice(0,200)){if(uid(r.userId)!==only.slice(1)||!pointsOK(r.point)||!atOK(r.at,now)||!text(r.name))continue;recent.push({name:text(r.name,100),points:r.point,at:r.at,program:text(r.program,150),thumbnail:url(r.thumbnail)});}
 }
 if(official&&Array.isArray(official.events)){for(const raw of official.events.slice(0,40)){const e={...raw,metric:raw.metric||(raw.key?.includes('-nicoadevent-')?'advertising':raw.key?.includes('-giftevent-')?'gift':null)};if(!keyOK(e.key)||!metricOK(e.metric)||e.status!=='ok'||e.stale)continue;const at=stamp(e.fetchedAt);if(!atOK(at,now))continue;addMeta(e,at,2);for(const r of (e.rows||[]).slice(0,300))add(r,e.key,e.metric,at,e.period==='ended'&&e.final===true);}}
 if(active?.status==='ok'&&atOK(active.checkedAt,now)&&now-active.checkedAt<=600000)for(const e of (active.events||[]).slice(0,30)){if(!keyOK(e.key)||!metricOK(e.metric)||e.period!=='active')continue;addMeta(e,active.checkedAt,3);const at=stamp(e.fetchedAt);if(e.status!=='ok'||e.stale||e.scoreScope!=='event'||!atOK(at,now)||now-at>600000)continue;for(const r of (e.rows||[]).slice(0,300))add(r,e.key,e.metric,at);}
 return {meta:[...meta.values()],observations:[...obs.values()],support:[...support.values()],recent:recent.sort((a,b)=>b.at-a.at).slice(0,30),activeChecked:active?.status==='ok'?active.checkedAt:null,newsChecked:freshNews?news.checkedAt:null};
}
function mergeEvent(prev,x){
 if(!prev)return x;
 const latest=x.at>prev.at||x.at===prev.at&&(!x.stale||prev.stale)?x:prev,best=x.bestRank<prev.bestRank?x:prev,final=x.finalAt&&(x.finalAt>= (prev.finalAt||0))?x:prev;
 // Do not replace a known actual value with a missing or stale one.
 return {...prev,...latest,firstAt:Math.min(prev.firstAt,x.firstAt),bestRank:best.bestRank,bestAt:best.bestAt,peakPoints:Math.max(prev.peakPoints,x.peakPoints),finalRank:final.finalRank,finalAt:final.finalAt,finalPoints:final.finalPoints};
}
export async function saveCreatorGifts302(storage,batch){
 const entries=[];
 for(const x of (batch?.meta||[]).slice(0,120))if((keyOK(x.key)||batch.historyOnly318===true&&kohakuHistory318(x.key)&&x.period==='ended'&&x.metric==='gift')&&metricOK(x.metric))entries.push([META+x.key,x,'meta']);
 for(const x of (batch?.observations||[]).slice(0,60000))if(creator(x.creator)&&(keyOK(x.key)||batch.historyOnly318===true&&kohakuHistory318(x.key)&&x.officialEnded318===true&&x.metric==='gift')&&rankOK(x.rank)&&pointsOK(x.points))entries.push([EVENT+x.creator+':'+x.key,x,'event']);
 for(const x of (batch?.support||[]).slice(0,24000))if(creator(x.creator))entries.push([SUPPORT+x.creator,x,'support']);
 for(let i=0;i<entries.length;i+=80){const e=entries.slice(i,i+80),old=await storage.get(e.map(x=>x[0])),write={};for(const [k,x,kind] of e){const p=old.get(k);let n;
  if(kind==='meta')n=mergeMeta(p,x);else if(kind==='event')n=mergeEvent(p,x);else{n={...p,creator:x.creator};for(const field of ['gift','advertising'])if(x[field]&&(!p?.[field]||x[field].at>=p[field].at))n[field]=x[field];}
  if(!p||JSON.stringify(p)!==JSON.stringify(n))write[k]=n;
 }if(Object.keys(write).length)await storage.put(write);}
}
function present(r,m,now){
 let phase=m?.period||'unknown';if(phase==='active'&&m?.end&&m.end<now)phase='ended';else if(phase==='active'&&now-m.phaseAt>1800000)phase='unknown';
 return {...r,title:m?.title||r.title||r.key,period:phase,url:m?.url||null,banner:m?.banner||null,start:m?.start||null,end:m?.end||null,latestCurrent:phase==='active'&&r.stale!==true&&now-r.at<=600000,phaseAt:m?.phaseAt||null};
}
export async function readCreatorGifts302(storage,id,cursor=null,now=Date.now()){
 if(!creator(id)||cursor!==null&&!cursorOK(id,cursor))throw Error('invalid creator');
 const catalog=new Map([...await storage.list({prefix:META,reverse:true,limit:300})].map(([,v])=>[v.key,v]));
 const activeKeys=[...catalog.values()].filter(m=>m.period==='active'&&(!m.end||m.end>=now)&&now-m.phaseAt<=1800000).map(m=>EVENT+id+':'+m.key);
 const active=activeKeys.length?await storage.get(activeKeys.slice(0,100)):new Map();const current=[...active.values()].map(r=>present(r,catalog.get(r.key),now)).sort((a,b)=>a.rank-b.rank);
 const o={prefix:EVENT+id+':',reverse:true,limit:25,...(cursor?{end:cursor}:{})},docs=[...await storage.list(o)],page=docs.slice(0,24);const missing=page.map(([,r])=>r.key).filter(k=>!catalog.has(k));if(missing.length){const m=await storage.get(missing.map(k=>META+k));for(const v of m.values())catalog.set(v.key,v);}
 return {status:'ok',checkedAt:now,retention:'no-expiry',current,rows:page.map(([,r])=>present(r,catalog.get(r.key),now)),nextCursor:docs.length>24?page.at(-1)[0]:null,support:await storage.get(SUPPORT+id)||null};
}
