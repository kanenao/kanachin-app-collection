// Only the existing locally observed Nico event aggregates. No new collection.
const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const validId=v=>typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v);
const validProgram=v=>typeof v==='string'&&/^lv\d{5,15}$/.test(v);
const eventKey=v=>typeof v==='string'&&/^20\d{2}(?:0[1-9]|1[0-2])-[a-z0-9_-]{1,100}$/i.test(v);
const title=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,250):'';
const observedScope='初回観測以降の番組pt増加・公式イベント得点ではない';
export function publicIndependentEvents625(home,entries,now=Date.now()){
 if(!Number.isSafeInteger(now)||home?.niconicoSource!=='ニコニコ生放送・公式直接取得'||!Array.isArray(home.independentGiftPeriod)||!Array.isArray(entries))return null;
 const time=t=>Number.isSafeInteger(t)&&t>0&&t<=now;
 const catalogs=new Map();for(const e of Array.isArray(home.officialCampaigns142)?home.officialCampaigns142.slice(0,120):[]){if(eventKey(e?.key)&&['gift','advertising'].includes(e.metric)&&e.scoreScope==='event')catalogs.set(e.key,catalogs.has(e.key)?null:e);}
 const records=new Map();for(const g of home.independentGiftPeriod.slice(0,20)){if(!eventKey(g?.key)||!['gift','advertising'].includes(g.metric)||g.scope!==observedScope||!title(g.title)||!time(g.firstAt)||!time(g.lastAt)||g.firstAt>g.lastAt||count(g.participants)===null||count(g.observed)===null||g.observed>g.participants||count(g.total)===null||!Array.isArray(g.rows))continue;records.set(g.key,records.has(g.key)?null:g);}
 const current=new Map(entries.filter(r=>validProgram(r?.id)).map(r=>[r.id,r])),liveRows=new Map();
 if(home.niconicoStale===false)for(const r of Array.isArray(home.niconico)?home.niconico.slice(0,100):[]){
  const row=current.get(r?.id),uid=String(row?.userId||''),start=Date.parse(row?.startedAt||'');
  if(!row||!validId(uid)||!Number.isFinite(start)||r.held||r.stale||r.live===false||row.held||row.stale||row.live===false)continue;
  for(const v of Array.isArray(r.independentGiftEvents)?r.independentGiftEvents.slice(0,20):[]){
   const g=records.get(v?.key),sample=v?.sampledAt,points=v?.points;
   if(!g||v.metric!==g.metric||v.scope!==(v.metric==='gift'?'配信中・番組ギフト累計（独自集計）':'配信中・番組広告累計（独自集計）')||!time(sample)||sample<start||now-sample>180000||count(points)===null||points!==(v.metric==='gift'?row.gift:row.advertising)||count(v.rank)===null||v.rank<1||count(v.participants)===null||count(v.observed)===null||v.observed>v.participants||v.rank>v.observed)continue;
   const list=liveRows.get(g.key)||[];list.push({userId:uid,program:row.id,name:title(row.name)||uid,rank:v.rank,points,at:sample,participants:v.participants,observed:v.observed});liveRows.set(g.key,list);
  }
 }
 const groups=[];
 for(const [key,g] of records){if(!g)continue;const catalog=catalogs.get(key),period=catalog?.lifecycle164==='ended'?'ended':catalog?.active===true||catalog?.lifecycle164==='active'?'active':'unknown';
  const seen=new Map(),rows=[];for(const x of g.rows.slice(0,1000)){if(!validId(String(x?.userId||''))||count(x.rank)===null||x.rank<1||x.rank>g.participants||count(x.points)===null||!time(x.firstObservedAt)||!time(x.lastObservedAt)||x.firstObservedAt<g.firstAt||x.lastObservedAt>g.lastAt||x.firstObservedAt>x.lastObservedAt||count(x.samples)===null||x.samples<2||count(x.gaps)===null||count(x.programCount)===null||x.programCount<1)continue;const uid=String(x.userId);seen.set(uid,(seen.get(uid)||0)+1);rows.push({userId:uid,name:title(x.name)||uid,rank:x.rank,points:x.points,firstAt:x.firstObservedAt,lastAt:x.lastObservedAt,samples:x.samples,gaps:x.gaps,programs:x.programCount});}
  const periodRows=rows.filter(r=>seen.get(r.userId)===1).sort((a,b)=>a.rank-b.rank||a.userId.localeCompare(b.userId)).slice(0,20),live=liveRows.get(key)||[],duplicates=new Map();for(const r of live)duplicates.set(r.userId,(duplicates.get(r.userId)||0)+1);
  groups.push({key,title:title(g.title),metric:g.metric,period,firstAt:g.firstAt,lastAt:g.lastAt,participants:g.participants,observed:g.observed,total:g.total,periodRows,liveRows:live.filter(r=>duplicates.get(r.userId)===1).sort((a,b)=>a.rank-b.rank||a.userId.localeCompare(b.userId)).slice(0,20)});
 }
 return {schema:1,source:'home-independent-event-observations',groups:groups.sort((a,b)=>Number(b.liveRows.length>0)-Number(a.liveRows.length>0)||b.lastAt-a.lastAt).slice(0,10)};
}
