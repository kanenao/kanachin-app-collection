'use strict';
// Ended official events are indexed only in the local creator archive.
// One request per minute, durable progress, no ranking/DO writes.
const STATE='home-ended-event-318-state',MARK='home-ended-event-318:',DAY=86400000;
const API='https://api.live2.nicovideo.jp/api/v1/search/event-banners/history?limit=100&pageType=PC_HISTORY';
const BASE='https://audition.nicovideo.jp/capi/v1/auditions/';
const keyOK=k=>typeof k==='string'&&/^20\d{2}(?:0[1-9]|1[0-2])-(?:(?:giftevent|nicoadevent|event)-[a-z0-9_-]{1,100}|kohaku-(?:aka|shiro))$/.test(k);
const articleOK=u=>typeof u==='string'&&/^https:\/\/blog\.nicovideo\.jp\/niconews\/\d{1,12}$/.test(u);
const campaignKey=u=>typeof u==='string'?(/^https:\/\/koken\.nicovideo\.jp\/campaign\/event\/([a-z0-9_-]+)$/.exec(u)||[])[1]:null;
const num=x=>Number.isSafeInteger(x)&&x>=0,stamp=x=>typeof x==='number'?x:Date.parse(x),text=(s,n=180)=>typeof s==='string'?s.trim().slice(0,n):'';
function banner318(images){for(const x of [...(images||[]).filter(x=>x?.imageType==='WIDE'),...(images||[]).filter(x=>x?.imageType==='STANDARD')])try{const u=new URL(x.url);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&u.hostname==='nicolive-img.cdn.nimg.jp'&&/\.(png|jpe?g|webp)$/i.test(u.pathname))return u.href;}catch{}return null;}
function catalog318(raw,now){
 if(raw?.meta?.status!==200||!Array.isArray(raw?.data?.eventBanners)||raw.data.eventBanners.length>150)throw Error('invalid catalog');
 return raw.data.eventBanners.flatMap(e=>{
  const end=stamp(e?.schedule?.endTime),url=e?.links?.url,key=campaignKey(url);
  if(e?.currentStatus!=='ENDED'||!num(end)||end<=0||end>now||!num(e.id)||!articleOK(url)&&!keyOK(key))return [];
  return [{id:'banner:'+e.id,url,key:keyOK(key)?key:null,title:text(e.displayName),banner:banner318(Array.isArray(e.images)?e.images:[]),end,stage:keyOK(key)?'detail':'article',page:1}];
 });
}
function articleKeys318(html){const result=new Set(),body=String(html).slice(0,2097152).replace(/&amp;/g,'&');
 for(const m of body.matchAll(/https:\/\/audition\.nicovideo\.jp\/(?:web-components\/entries\/ranking\.js|embedded\/ranking)\?[^"'<>\\\s]+/gi))try{const u=new URL(m[0]),k=u.searchParams.get('key');if(u.searchParams.getAll('key').length===1&&keyOK(k))result.add(k);}catch{}
 return [...result];
}
function detail318(raw,job,now){
 const d=raw?.data;if(raw?.meta?.status!==200||d?.key!==job.key||d.entry_item_type!=='user'||!articleOK(d.detail_url))return null;
 if(articleOK(job.url)&&job.url!==d.detail_url)return null;
 const start=stamp(d.voting_start_at),end=stamp(d.voting_end_at);
 if(!num(start)||!num(end)||start<=0||end<start||end>now)return null;
 // Official event metric is determined by the published score rules, not the title.
 const rules=d.score_rules;if(!Array.isArray(rules)||!rules.length||rules.some(r=>!Number.isFinite(r?.score_rate)||r.score_rate<=0))return null;
 const score=rules.map(r=>r.score_source_key),metric=score.every(k=>['nicoad_nage_agv','nicoad_nage_video'].includes(k))?'gift':score.every(k=>['nicoad_live','nicoad_video'].includes(k))?'advertising':null;
 if(!metric||job.key.includes('-giftevent-')&&metric!=='gift'||job.key.includes('-nicoadevent-')&&metric!=='advertising'||job.key.includes('-kohaku-')&&metric!=='gift')return null;
 return {...job,stage:'page',url:d.detail_url,title:text(d.title)||job.title||job.key,metric,start,end,final:d.result_status==='finished',page:1,stored:0,partial:false,lastRank:0};
}
function page318(raw){
 const rows=raw?.data?.entry_items,total=raw?.data?.total_count;
 if(raw?.meta?.status!==200||!Array.isArray(rows)||rows.length>100||!num(total)||total>100000||total<rows.length)throw Error('invalid official page');
 const seen=new Set(),out=[];let partial=false;
 for(const r of rows){const id=String(r?.item_id||'');
  if(r?.item_type!=='user'||r.status!=='enable'||!/^\d{1,15}$/.test(id)||id.startsWith('0')||!num(r.rank)||r.rank<1||!num(r.total_score)||seen.has(id)){partial=true;continue;}
  seen.add(id);out.push({creator:'u'+id,name:text(r.name,100),rank:r.rank,points:r.total_score,avatar:typeof r.thumbnail_url==='string'?r.thumbnail_url:null});
 }
 return {rows:out,total,partial};
}
function createEndedEvents318(db,m,{fetcher=fetch,clock=Date.now}={}){
 const S=db.storage;let busy=false,lastPump=0;
 async function read(url,html=false){const r=await fetcher(url,{headers:{accept:html?'text/html':'application/json'},redirect:'error',signal:AbortSignal.timeout(8000)});if(!r.ok){const e=Error('HTTP '+r.status);e.status=r.status;throw e;}
  const stream=r.body?.getReader();if(!stream)throw Error('empty');const parts=[];let bytes=0;try{while(true){const x=await stream.read();if(x.done)break;bytes+=x.value.length;if(bytes>2097152)throw Error('oversize');parts.push(x.value);}}finally{await stream.cancel().catch(()=>{});}
  const body=Buffer.concat(parts).toString('utf8');return html?body:JSON.parse(body);
 }
 const fresh=()=>({schema:1,queue:[],nextCatalog:0,nextScan:0,scanCursor:null,checked:0,stored:0,unavailable:0,partial:0,lastChecked:null,pause:0});
 const load=async()=>{const s=await S.get(STATE);return s?.schema===1&&Array.isArray(s.queue)?s:fresh();};
 async function enqueue(s,job,now){if(s.queue.length>=300||s.queue.some(x=>x.id===job.id||job.key&&x.key===job.key))return;
  const mark=await S.get(MARK+job.id),byKey=job.key?await S.get(MARK+'key:'+job.key):null;if([mark,byKey].some(x=>x?.nextAt>now))return;
  s.queue.push({...job,due:0,attempts:0});
 }
 async function done(st,s,j,now,partial=false,unavailable=false){
  const nextAt=j.final&&!partial&&!unavailable?Number.MAX_SAFE_INTEGER:now+(unavailable?7*DAY:DAY);
  const mark={nextAt,checkedAt:now,stored:j.stored||0,officialFinal:j.final===true,partial,unavailable};
  await st.put(MARK+j.id,mark);if(j.key)await st.put(MARK+'key:'+j.key,mark);
  s.checked++;s.lastChecked=now;if(unavailable)s.unavailable++;if(partial)s.partial++;s.queue=s.queue.filter(x=>x.id!==j.id);
 }
 async function pump(now=clock()){
  if(busy||now-lastPump<60000)return false;busy=true;lastPump=now;let usedNetwork=false;
  try{
   const s=await load();if(s.pause>now)return false;
   if(s.nextCatalog<=now&&s.queue.length<=150){
    usedNetwork=true;try{const jobs=catalog318(await read(API),now);for(const j of jobs)await enqueue(s,j,now);s.nextCatalog=now+DAY;}
    catch(e){s.nextCatalog=now+(e.status===429?600000:3600000);if(e.status===429)s.pause=s.nextCatalog;}
    await db.tx(st=>st.put(STATE,s));return true;
   }
   if(s.nextScan<=now&&s.queue.length<100){
    const list=await S.list({prefix:'creator-gift-meta-302:',limit:100,...(s.scanCursor?{startAfter:s.scanCursor}:{})});
    for(const [,r] of list){const end=stamp(r.end);if(!keyOK(r.key)||['active','upcoming','entry'].includes(r.period)&&!(num(end)&&end>0&&end<=now))continue; // Unknown historical metadata is only a candidate; official details must prove the end.
     await enqueue(s,{id:'key:'+r.key,key:r.key,url:articleOK(r.url)?r.url:null,title:text(r.title),banner:r.banner||null,stage:'detail',page:1},now);
    }
    s.scanCursor=list.size===100?[...list.keys()].at(-1):null;s.nextScan=s.scanCursor?now+60000:now+DAY;await db.tx(st=>st.put(STATE,s));return false;
   }
   const j=s.queue.find(x=>x.due<=now);if(!j)return false;
   usedNetwork=true;
   try{
    if(j.stage==='article'){
     const keys=articleKeys318(await read(j.url,true));if(!keys.length){await db.tx(async st=>{await done(st,s,j,now,false,true);await st.put(STATE,s);});return true;}
     // Every independently linked official individual competition is verified by detail endpoint.
     for(const key of keys)await enqueue(s,{...j,id:'key:'+key,key,stage:'detail'},now);
     await db.tx(async st=>{await done(st,s,j,now);await st.put(STATE,s);});return true;
    }
    if(j.stage==='detail'){
     const data=detail318(await read(BASE+j.key),j,now);if(!data){await db.tx(async st=>{await done(st,s,j,now,false,true);await st.put(STATE,s);});return true;}
     Object.assign(j,data,{attempts:0});await db.tx(st=>st.put(STATE,s));return true;
    }
    let raw;try{raw=await read(BASE+j.key+'/rankings?limit=100&page='+j.page+(j.final?'&fixed_result=true':''));}catch(e){if(!j.final||e.status!==400)throw e;j.final=false;j.due=now+60000;await db.tx(st=>st.put(STATE,s));return true;}
    const page=page318(raw);
    if(!page.rows.length&&page.total>(j.page-1)*100)throw Error('incomplete page');
    const at=now,rows=page.rows.filter(r=>r.rank>=j.lastRank);
    if(rows.length!==page.rows.length||page.partial||j.total!=null&&j.total!==page.total)j.partial=true;
    j.total=page.total;j.lastRank=Math.max(j.lastRank,...rows.map(r=>r.rank));
    const meta={key:j.key,title:j.title,metric:j.metric,url:j.url,banner:j.banner,start:j.start,end:j.end,period:'ended',phaseAt:at,priority:4};
    const observations=rows.map(r=>({creator:r.creator,key:j.key,metric:j.metric,title:j.title,at,rank:r.rank,points:r.points,final:j.final,stale:false,firstAt:at,bestRank:r.rank,bestAt:at,peakPoints:r.points,finalRank:j.final?r.rank:null,finalPoints:j.final?r.points:null,finalAt:j.final?at:null,officialEnded318:true}));
    await db.tx(async st=>{
     await m.saveCreatorGifts302(st,{historyOnly318:true,meta:[meta],observations});
     await m.saveGiftDetails304(st,m.giftSummaryRecords304({meta:[meta],observations}));
     await m.saveCreatorDirectory307(st,'nico',rows.map(r=>({...r,at,source:'event'})),now);
     j.stored+=rows.length;s.stored+=rows.length;j.attempts=0;
     if(j.page*100>=page.total){await done(st,s,j,now,j.partial||j.stored<page.total);}else j.page++;
     await st.put(STATE,s);
    });
   }catch(e){j.attempts++;j.due=now+(e.status===429?600000:180000);if(e.status===429)s.pause=j.due;await db.tx(async st=>{if(j.attempts>=3||[400,401,403,404,410].includes(e.status))await done(st,s,j,now,j.stored>0,true);await st.put(STATE,s);});}
  }finally{busy=false;}
  return usedNetwork;
 }
 async function health(){const s=await load();return {pending:s.queue.length,checked:s.checked,stored:s.stored,unavailable:s.unavailable,partial:s.partial,lastChecked:s.lastChecked,scope:'公式公開終了イベント・取得済み個人順位のみ'};}
 return {pump,health};
}
module.exports={createEndedEvents318,catalog318,articleKeys318,detail318,page318};
