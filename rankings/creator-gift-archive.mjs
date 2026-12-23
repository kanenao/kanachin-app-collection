// Independent historical import from the home server's already-saved public feed.
// The live news sanitizer intentionally expires ended/old rows; do not use it
// as the archive source. Never expose senders or private home-server records.
import {collectCreatorGifts302} from './creator-gifts.mjs';
const PREFIX='creator-gift-detail-304:',STATE='creator-gift-detail-state-304:';
const uid=x=>/^[1-9]\d{0,14}$/.test(String(x??''))?String(x):null;
const creator=x=>/^[uc][1-9]\d{0,14}$/.test(x||'');
const keyOK=x=>/^20\d{2}(?:0[1-9]|1[0-2])-(?:giftevent|nicoadevent|event)-[a-z0-9_-]{1,100}$/i.test(x||'')&&!x.includes('-kohaku-');
const int=x=>Number.isSafeInteger(x)&&x>=0;
const time=(x,now)=>{const v=typeof x==='number'?x:Date.parse(x);return Number.isSafeInteger(v)&&v>0&&v<=now+30000?v:null;};
const str=(s,n=150)=>typeof s==='string'?s.slice(0,n):'';
const arr=(v,n)=>Array.isArray(v)?v.slice(0,n):[];
const metric=k=>k.includes('-nicoadevent-')?'advertising':'gift';
const stamp=v=>String(v).padStart(13,'0');
const detailKey=r=>PREFIX+r.creator+':'+r.kind+':'+stamp(r.at)+':'+r.key;
export const validGiftKind304=k=>['gift','event','support'].includes(k);
export const validGiftDetailCursor304=(id,c,kind='gift')=>creator(id)&&validGiftKind304(kind)&&typeof c==='string'&&c.startsWith(PREFIX+id+':'+kind+':')&&/^\d{13}:[a-z0-9:_-]{1,180}$/i.test(c.slice((PREFIX+id+':'+kind+':').length));
function image(v){try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&['ir.cdn.nimg.jp','secure-dcdn.cdn.nimg.jp'].includes(u.hostname)&&/^\/(?:nicoad\/)?res\/nage\/thumbnail\/[a-z0-9_-]+\.(?:png|jpe?g|webp|gif)$/i.test(u.pathname)){const t=u.searchParams.get('updatedAt');u.search='';if(/^\d{1,15}$/.test(t||''))u.searchParams.set('updatedAt',t);return u.href;}}catch{}return null;}
export function historicalGiftBatch304(raw,now=Date.now()){
 if(raw?.status!=='ok'||!time(raw.checkedAt,now)||now-raw.checkedAt>60000)return null;
 const e=raw.eventNews||{},catalog=new Map(),rows=[],records=new Map();
 const addRecord=r=>{const k=detailKey(r),old=records.get(k);records.set(k,{...old,...r,explicit:old?.explicit===true||r.explicit===true,final:old?.final===true||r.final===true});};
 const addMeta=x=>{if(!keyOK(x?.key)||x.metric!==metric(x.key))return;const old=catalog.get(x.key)||{},ended=x.ended===true||x.finalConfirmed===true||x.final===true||e.endedKeys?.includes(x.key)||x.period==='ended'||x.lifecycle164==='ended';catalog.set(x.key,{...old,key:x.key,metric:x.metric,title:str(x.title)||old.title||x.key,url:'https://koken.nicovideo.jp/campaign/event/'+x.key,period:ended?'ended':old.period==='ended'?'ended':['active','upcoming'].includes(x.period)?x.period:'unknown',start:x.start??old.start,end:x.end??old.end});};
 for(const x of arr(e.catalog162,120))addMeta(x);
 const add=(x,key=x?.key,at=x?.at,history=false,final=false)=>{
  const user=uid(x?.userId),t=time(at,now);if(!user||!keyOK(key)||!t||!int(x.rank)||x.rank<1||x.rank>1000000||!int(x.points)||x.metric&&x.metric!==metric(key))return;
  if(!catalog.has(key))addMeta({key,metric:metric(key),title:x.title,period:'unknown'});
  const m=catalog.get(key),r={key,metric:metric(key),title:m.title,scope:'event',userId:user,rank:x.rank,points:x.points,at:t,stale:x.stale===true};
  rows.push(r);addRecord({creator:'u'+user,kind:'event',key,metric:r.metric,title:r.title,at:t,rank:r.rank,points:r.points,explicit:history||final,final});
 };
 // Current and previous exact observations, including ended and stale last-known data.
 for(const x of [...arr(e.standings,12000),...arr(e.latestStandings,12000)]){
  if(x?.scope!=='event')continue;add(x,x.key,x.at,false);
  if(time(x.priorAt,now)&&x.priorAt<x.at&&int(x.priorRank)&&int(x.priorPoints)&&(x.priorRank!==x.rank||x.priorPoints!==x.points))add({...x,rank:x.priorRank,points:x.priorPoints},x.key,x.priorAt,true);
 }
 for(const x of [...arr(e.history,12000),...arr(e.changes,12000)])if(x?.scope==='event')add(x,x.key,x.at,true);
 for(const group of arr(e.endedGift169,120)){
  if(!keyOK(group?.key)||group.metric!==metric(group.key)||group.ended!==true||!time(group.checkedAt,now))continue;
  addMeta(group);for(const x of arr(group.rows,12000))add(x,group.key,group.checkedAt,true,group.finalConfirmed===true);
 }
 const getGift=(x,owner,program,label)=>{
  const user=uid(owner),t=time(x?.at,now);if(!user||!t||!/^lv\d{5,15}$/.test(program||'')||!(/^[a-f0-9]{24}$/.test(x?.key||''))||!int(x.point)||!str(x.name))return;
  addRecord({creator:'u'+user,kind:'gift',key:program+':'+x.key,programId:program,program:str(label),name:str(x.name,100),points:x.point,at:t,thumbnail:image(x.thumbnail),explicit:true});
 };
 for(const x of [...arr(raw.events,12000),...arr(raw.revenueNews,12000)])getGift(x,x.userId,x.id,x.program);
 for(const r of arr(raw.rows,300)){
  for(const x of arr(r.recent,12000))getGift(x,r.userId,r.id,r.name);
  for(const x of arr(r.eventRanks,120))if(x?.source==='official-api'&&x.scope==='event')add({...x,userId:r.userId},x.key,x.checkedAt);
 }
 for(const x of [...arr(raw.adNews?.history,12000),...arr(raw.adNews?.events,12000)]){
  const user=uid(x?.userId),at=time(x?.at,now);if(!user||!at||!/^lv\d{5,15}$/.test(x.id||'')||!int(x.delta)||x.delta===0||!int(x.points)||x.points<x.delta||!['公式一覧','公式番組ページ','公式リアルタイム統計','Cloudflare verified'].includes(x.source))continue;
  addRecord({creator:'u'+user,kind:'support',key:'ad:'+x.id,metric:'advertising',name:'ニコニ広告増加',program:str(x.name),programId:x.id,at,points:x.delta,totalPoints:x.points,explicit:true});
 }
 const support=[];
 for(const [field,kind] of [['revenueRankings','gift'],['adRankings','advertising']])for(const x of arr(raw[field],12000)){
  const m=/^(user|ch):([1-9]\d{0,14})$/.exec(x?.owner||''),at=time(x.checkedAt,now);if(!m||!at||!int(x.rank)||x.rank<1||!int(x.points))continue;
  const id=(m[1]==='user'?'u':'c')+m[2];support.push({creator:id,[kind]:{rank:x.rank,points:x.points,at}});addRecord({creator:id,kind:'support',key:kind,metric:kind,at,rank:x.rank,points:x.points});
 }
 // Batch in source-sized chunks; the original collector merges best/last/peak safely.
 const merged=collectCreatorGifts302({news:{status:'ok',checkedAt:raw.checkedAt,eventNews:{catalog162:[...catalog.values()],history:rows}},now,archive:true});
 const grouped=new Map();for(const x of support){const p=grouped.get(x.creator)||{creator:x.creator};for(const k of ['gift','advertising'])if(x[k]&&(!p[k]||x[k].at>=p[k].at))p[k]=x[k];grouped.set(x.creator,p);}
 merged.support=[...grouped.values()];
 for(const r of records.values())if(r.final){const x=merged.observations.find(q=>q.creator===r.creator&&q.key===r.key);if(x&&(!x.finalAt||r.at>=x.finalAt)){x.finalAt=r.at;x.finalRank=r.rank;x.finalPoints=r.points;}}
 return {...merged,records:[...records.values()],sourceAt:raw.checkedAt};
}
export function dailyGiftRecords304(daily,id,now=Date.now()){
 const records=[];for(const day of daily?.rows||[]){
  for(const [key,r] of Object.entries(day.events||{})){if(!keyOK(key)||r.metric!==metric(key)||!int(r.lastRank)||r.lastRank<1||!int(r.lastValue)||!time(r.lastAt,now))continue;records.push({creator:id,kind:'event',key,metric:r.metric,title:str(r.title),at:r.lastAt,rank:r.lastRank,points:r.lastValue,explicit:true});}
  for(const [k,kind] of [['revenue','gift'],['adTotal','advertising']]){const r=day.ranks?.[k];if(r&&int(r.lastRank)&&r.lastRank>0&&int(r.lastValue)&&time(r.lastAt,now))records.push({creator:id,kind:'support',key:kind,metric:kind,at:r.lastAt,rank:r.lastRank,points:r.lastValue,explicit:true});}
 }return records;
}
export async function saveGiftDetails304(storage,records){
 // Explicit history entries are immutable by observation identity. Repeated
 // polling of unchanged rank/points does not create redundant snapshots.
 const ordered=[...new Map((records||[]).filter(r=>creator(r.creator)&&Number.isSafeInteger(r.at)&&['gift','event','support'].includes(r.kind)).map(r=>[detailKey(r),r])).values()].sort((a,b)=>a.at-b.at);
 for(let i=0;i<ordered.length;i+=50){
  const batch=ordered.slice(i,i+50),sk=r=>STATE+r.creator+':'+r.kind+':'+r.key;
  const keys=[...new Set(batch.flatMap(r=>r.kind==='gift'||r.explicit?[detailKey(r)]:[detailKey(r),sk(r)]))],old=await storage.get(keys),out={};
  for(const r of batch){const dk=detailKey(r),stateKey=sk(r),last=out[stateKey]||old.get(stateKey),existing=old.get(dk);
   if(r.kind==='gift'||r.explicit||!last||r.at>last.at&&(r.rank!==last.rank||r.points!==last.points)){if(!existing)out[dk]=r;}
   if(r.kind!=='gift'&&!r.explicit&&(!last||r.at>last.at)&&(r.rank!==last?.rank||r.points!==last?.points||!last))out[stateKey]={at:r.at,rank:r.rank,points:r.points};
  }if(Object.keys(out).length)await storage.put(out);
 }
}
export async function readGiftDetails304(storage,id,cursor=null,kind='gift'){
 if(!creator(id)||!validGiftKind304(kind)||cursor!==null&&!validGiftDetailCursor304(id,cursor,kind))throw Error('invalid gift detail cursor');
 const all=[...await storage.list({prefix:PREFIX+id+':'+kind+':',reverse:true,limit:31,...(cursor?{end:cursor}:{})})],page=all.slice(0,30);
 return {recordKind:kind,records:page.map(([,v])=>v),recordsCursor:all.length>30?page.at(-1)[0]:null,retention:'no-expiry'};
}

export function giftSummaryRecords304(batch){
 return [...(batch.observations||[]).map(x=>({creator:x.creator,kind:'event',key:x.key,metric:x.metric,title:x.title||batch.meta?.find(m=>m.key===x.key)?.title,at:x.at,rank:x.rank,points:x.points,final:x.final===true,explicit:x.final===true})),...(batch.support||[]).flatMap(x=>['gift','advertising'].filter(k=>x[k]).map(k=>({creator:x.creator,kind:'support',key:k,metric:k,...x[k]})))];
}
