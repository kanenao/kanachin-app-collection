import {creatorKey292,validCreator292,creatorObservation292} from './creator-history.mjs';
import {estimateKick287} from './kick-estimates-shared.mjs';
const stamp=x=>typeof x==='number'?x:Date.parse(x),num=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null,uid=x=>/^[1-9]\d{0,14}$/.test(String(x??''))?String(x):'';
const DAY=86400000,OFFSET=9*3600000,PREFIX='creator-daily-293:';
export const jstDay293=t=>new Date(t+OFFSET).toISOString().slice(0,10);
const prefix=(p,id)=>PREFIX+p+':'+id+':',dayKey=(p,id,t)=>prefix(p,id)+jstDay293(t);
const validAt=(at,now,age=180000)=>Number.isSafeInteger(at)&&at>0&&at<=now&&now-at<=age;
const safe=(v,n=180)=>typeof v==='string'?v.slice(0,n):'';
const validRank=v=>Number.isSafeInteger(v)&&v>=1&&v<=100000;
export const DAILY_METRICS293=['momentum','hot','viewers','visitors','comments','active','followers','gift','ad','real','power','receivedComments','revenue','adTotal','giftNews','kickRevenue','kickKicks','kickSubs'];
function row(p,id,name,at){return {platform:p,creator:id,name:safe(name,100),at,ranks:{},events:{}};}
function rankMetric(map,key,eligible,selector,at,ties=false){
 let vals=eligible.map((r,i)=>({r,i,v:selector(r)})).filter(x=>num(x.v)!==null).sort((a,b)=>b.v-a.v||a.i-b.i);
 if(key==='followers'){const seen=new Set();vals=vals.filter(x=>!seen.has(x.r.creator)&&seen.add(x.r.creator));}
 const n=vals.length;let rank=0,last=null;for(let i=0;i<Math.min(50,n);i++){const x=vals[i];if(!ties||x.v!==last)rank=i+1;last=x.v;const target=map.get(x.r.creator);if(!target)continue;
  const prior=target.ranks[key];if(!prior||prior.rank>rank)target.ranks[key]={rank,value:x.v,at,compared:n};
 }
}
function support(map,p,id,name,at,key,rank,value,compared){if(!validCreator292(p,id)||!validRank(rank)||num(value)===null)return;let q=map.get(id);if(!q){q=row(p,id,name,at);map.set(id,q);}const old=q.ranks[key];if(!old||at>old.at)q.ranks[key]={rank,value,at,...(Number.isSafeInteger(compared)&&compared>0?{compared}:{}),source:'保存累計・公式取得分'};}
export function dailyRanks293(p,frame,{now=Date.now(),obs=null,news=null,activeEvents=null,kickGift=null,kickEvents=null,followers={}}={}){
 const observations=creatorObservation292(p,frame,now),rawById=new Map((frame?.entries||[]).map(r=>[r.id,r])),eligible=observations.map(q=>({...q,raw:rawById.get(q.program)})),map=new Map(),at=stamp(frame?.fetchedAt);
 for(const q of eligible)if(!map.has(q.creator))map.set(q.creator,row(p,q.creator,q.name,q.at));
 if(eligible.length){
 const rank=(key,sel,ties=false)=>rankMetric(map,key,eligible,sel,at,ties);
 rank('momentum',q=>q.raw.overallScore);rank('hot',q=>q.raw.scoreProvisional!==true&&q.raw.rankChange>0?q.raw.rankChange:null);
 if(p==='nico'){
  rank('viewers',q=>q.metrics.estimatedConcurrent);rank('visitors',q=>q.metrics.visitors);rank('comments',q=>q.metrics.comments);rank('gift',q=>q.metrics.gift);rank('ad',q=>q.metrics.advertising);
  rank('active',q=>num(q.raw.active10m)??(validAt(q.raw.activeEstimateAt,now)?q.raw.activeEstimate:null));
  rank('followers',q=>{const x=q.raw.publicProfile;return x?.stale!==true&&String(x?.id)===q.creator.slice(1)&&q.creator[0]==='u'&&validAt(x.checkedAt,now,DAY)?x.followers:null;},true);
 }else{
  rank('viewers',q=>q.metrics.viewers,true);rank('active',q=>q.metrics.active600);rank('receivedComments',q=>q.metrics.receivedComments30);
  rank('followers',q=>{const x=followers[q.slug];return x&&validAt(x.checkedAt,now,DAY)?x.count:null;},true);
  if(obs?.status==='ok'&&validAt(obs.observedAt,now,180000)&&Array.isArray(obs.tracks)){
   const estimates=new Map();for(const q of eligible){const t=obs.tracks.find(x=>x.id===q.slug&&x.start===q.startedAt);if(!t)continue;const history=(t.points||[]).filter(x=>Array.isArray(x)&&validAt(x[0],now,1800000)&&num(x[1])!==null).map(([at,value])=>({at,value}));const events=(obs.evidence||[]).filter(e=>e.id===q.slug&&e.start===q.startedAt);const est=estimateKick287(q.metrics.viewers,history,events,now,t.engagement||[]);estimates.set(q.creator,est);}
   for(const k of ['real','power'])rank(k,q=>estimates.get(q.creator)?.[k],true);
  }
 }
 }
 if(p==='nico'){
  if(news?.status==='ok'&&validAt(news.checkedAt,now,180000)){
   for(const [k,key] of [['revenueRankings','revenue'],['adRankings','adTotal']])for(const r of (news[k]||[]).slice(0,100)){const m=/^(user|ch):([1-9]\d{0,14})$/.exec(r.owner||'');if(m)support(map,p,(m[1]==='user'?'u':'c')+m[2],r.name,news.checkedAt,key,r.rank,r.points,news[k].length);}
   for(const r of (news.rankings||[]).slice(0,50)){const raw=rawById.get(r.id),id=creatorKey292(p,raw);if(id&&map.has(id))support(map,p,id,r.name,news.checkedAt,'giftNews',r.giftRank,r.points,undefined);}
  }
  // Save only observed official rows, not participation inferred from zero or absence.
  const eventAdd=(e,r,observedAt,source)=>{const id='u'+uid(r.userId);if(!validCreator292(p,id)||!map.has(id)||!validRank(r.rank)||num(r.points)===null||!validAt(observedAt,now,180000)||!/^20\d{4}-(?:giftevent|nicoadevent|event)-[a-z0-9_-]{1,100}$/i.test(e.key||'')||!['gift','advertising'].includes(e.metric))return;const q=map.get(id),old=q.events[e.key];if(!old||observedAt>old.at)q.events[e.key]={title:safe(e.title)||e.key,metric:e.metric,rank:r.rank,value:r.points,at:observedAt,source};};
  if(activeEvents?.status==='ok')for(const e of (activeEvents.events||[]).slice(0,20)){if(e.status!=='ok'||e.stale||e.scoreScope!=='event'||e.period!=='active')continue;for(const r of (e.rows||[]).slice(0,300))eventAdd(e,r,stamp(e.fetchedAt),'ニコニコ公式イベントランキング');}
  if(news?.status==='ok'&&validAt(news.checkedAt,now,180000)){
   const catalog=new Map((news.eventNews?.catalog162||[]).filter(e=>e.period==='active').map(e=>[e.key,e]));
   for(const r of (news.eventNews?.latestStandings||[]).slice(0,12000)){if(r.stale||r.scope!=='event'||!catalog.has(r.key))continue;const e=catalog.get(r.key);eventAdd(e,r,r.at,'公式イベント順位の保存観測');}
  }
 }else{
  if(kickGift?.status==='ok'){const list=(kickGift.rows||[]).slice(0,50);
   for(const r of list){const id='u'+uid(r.id);support(map,p,id,r.slug,now,'kickRevenue',r.rank,r.yen,list.length);}
   for(const [key,field] of [['kickKicks','kicks'],['kickSubs','subscriptions']]){const sorted=list.filter(r=>num(r[field])!==null).sort((a,b)=>b[field]-a[field]||String(a.id).localeCompare(String(b.id)));let rank=0,last=null;for(let i=0;i<sorted.length;i++){const r=sorted[i];if(r[field]!==last)rank=i+1;last=r[field];support(map,p,'u'+uid(r.id),r.slug,now,key,rank,r[field],sorted.length);}}
  }
  // No official per-event rank when Kick only reports channel participation or tag match.
  if(kickEvents?.live?.status==='ok'&&validAt(kickEvents.live.checkedAt,now,180000))for(const e of (kickEvents.live.rows||[]).slice(0,100)){
   if(!/^https:\/\/kick\.com\/events\/[a-z0-9_-]{1,150}$/.test(e.url||''))continue;
   for(const q of eligible){const confirmed=e.liveChannels?.includes(q.slug),tag=!confirmed&&q.raw.kickEvent192?.title===e.title&&q.raw.kickEvent192.expiresAt>now&&(kickEvents.live.rows||[]).filter(x=>x.title===e.title).length===1;if(!confirmed&&!tag)continue;map.get(q.creator).events['kick-'+e.url.split('/').at(-1)]={title:safe(e.title),metric:'kick',at:kickEvents.live.checkedAt,source:confirmed?'公式イベント配信一覧':'番組イベントタグ一致（参加候補）'};}
  }
 }
 return [...map.values()].filter(x=>Object.keys(x.ranks).length||Object.keys(x.events).length);
}
function mergeStat(old,next){
 if(old&&next.at<=old.lastAt)return old;
 // Unchanged values are not written again: retain the most recent meaningful saved observation.
 if(old&&old.lastRank===(next.rank??null)&&old.lastValue===(next.value??null)&&old.compared===(next.compared??null)&&(!next.title||old.title===next.title)&&(!next.source||old.source===next.source))return old;
 const rank=next.rank,first=old?.firstAt??next.at,best=rank==null?null:Math.min(old?.bestRank??rank,rank),better=rank!=null&&(old?.bestRank==null||rank<old.bestRank);
 return {...old,...(next.title?{title:next.title,metric:next.metric}:{}),...(next.source?{source:next.source}:{}),firstAt:first,lastAt:next.at,lastRank:rank??null,bestRank:best,bestAt:better?next.at:old?.bestAt??null,lastValue:next.value??null,peakValue:num(next.value)!==null?Math.max(old?.peakValue??next.value,next.value):old?.peakValue??null,compared:next.compared??null};
}
export const validDailyCursor293=(p,id,c)=>typeof c==='string'&&c.startsWith(prefix(p,id))&&/^\d{4}-\d{2}-\d{2}$/.test(c.slice(prefix(p,id).length));
export async function saveDailyRanks293(storage,p,rows,now=Date.now()){
 // Each stat uses the day of its actual observation, not of a later save.
 const grouped=new Map();for(const q of (Array.isArray(rows)?rows:[]).slice(0,350)){if(q.platform!==p||!validCreator292(p,q.creator))continue;
  for(const [kind,entries] of [['ranks',q.ranks],['events',q.events]])for(const [key,val] of Object.entries(entries||{}).slice(0,100)){if(!validAt(val.at,now,180000)||kind==='ranks'&&(!DAILY_METRICS293.includes(key)||!validRank(val.rank)||num(val.value)===null)||kind==='events'&&(!/^[a-z0-9_-]{1,160}$/i.test(key)||!val.title||val.rank!=null&&(!validRank(val.rank)||num(val.value)===null)))continue;const k=dayKey(p,q.creator,val.at);let x=grouped.get(k);if(!x){x={platform:p,creator:q.creator,date:jstDay293(val.at),name:safe(q.name,100),ranks:{},events:{}};grouped.set(k,x);}x[kind][key]=val;}
 }
 let saved=0;const keys=[...grouped.keys()];for(let i=0;i<keys.length;i+=100){const batch=keys.slice(i,i+100),prior=await storage.get(batch),out={};
  for(const k of batch){const next=grouped.get(k),old=prior.get(k),data={...next,ranks:{...old?.ranks},events:{...old?.events}};
   for(const kind of ['ranks','events'])for(const [key,v] of Object.entries(next[kind]))data[kind][key]=mergeStat(data[kind][key],v);
   data.lastSeen=Math.max(old?.lastSeen||0,...Object.values(data.ranks).map(x=>x.lastAt),...Object.values(data.events).map(x=>x.lastAt));
   if(!old||JSON.stringify(data)!==JSON.stringify(old)){out[k]=data;saved++;}
  }if(Object.keys(out).length)await storage.put(out);
 }return saved;
}
export async function readDailyRanks293(storage,p,id,cursor=null){
 if(!validCreator292(p,id)||cursor!==null&&!validDailyCursor293(p,id,cursor))throw Error('invalid daily cursor');const opts={prefix:prefix(p,id),reverse:true,limit:15};if(cursor)opts.end=cursor;
 const saved=[...(await storage.list(opts)).entries()],page=saved.slice(0,14);return {status:'ok',platform:p,id,rows:page.map(x=>x[1]),nextCursor:saved.length>14?page.at(-1)[0]:null,retention:'no-expiry',intervalMinutes:15};
}
