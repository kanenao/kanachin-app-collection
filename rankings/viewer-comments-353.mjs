// Bounded public chat samples only; no platform posting, credentials, sender IDs,
// media requests or persistent comment storage. Selected live session is verified.
import {validateViewerMeta748} from './viewer-meta-748.mjs';
import {validateProgramState774} from './watch-program-state-774.mjs';
import {makeKeyedSnapshotGate812} from './snapshot-gate-780.mjs';
const valid=(p,id)=>p==='nico'?/^lv\d{5,15}$/.test(id):p==='kick'?/^[a-z0-9_-]{1,40}$/.test(id):false;
const response=(d,status=200,cache='no-store')=>new Response(JSON.stringify({...d,servedAt:Date.now()}),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':cache,'x-content-type-options':'nosniff'}});
const effectiveTime812=now=>Math.max(now,Date.now());
function publicSample812(d,p,id,now){const viewerMeta=validateViewerMeta748(p,d.viewerMeta748,d.start,now),programState=validateProgramState774(d.programState774,p,id,now),{viewerMeta748,programState774,...rest}=d;return {...rest,...(viewerMeta?{viewerMeta748:viewerMeta}:{}),...(programState?{programState774:programState}:{})};}
export function makeViewerComments812(){
 const commentsGate812=makeKeyedSnapshotGate812({maxKeys:128,maxActive:8,leaseMs:45000}),providerPause812=new Map();
 const pause812=(p,now)=>providerPause812.set(p,effectiveTime812(now)+45000);
 return async function viewerComments353(request,io,now=Date.now()){
 const url=new URL(request.url),p=url.searchParams.get('platform'),id=url.searchParams.get('id')||'',rawStart=url.searchParams.get('start'),auto=rawStart==='auto',start=auto?null:Number(rawStart);
 if(request.method!=='GET')return response({status:'error',rows:[]},405);
 if(!valid(p,id)||!rawStart||url.searchParams.getAll('platform').length!==1||url.searchParams.getAll('id').length!==1||url.searchParams.getAll('start').length!==1||url.searchParams.has('state')&&url.searchParams.get('state')!=='1'||[...url.searchParams.keys()].some(k=>!['platform','id','start','state'].includes(k))||(!auto&&(!Number.isSafeInteger(start)||start<=0||start>now))||request.headers.get('sec-fetch-site')==='cross-site')return response({status:'error',rows:[]},400);
 if(url.searchParams.get('state')==='1'){
  if(!auto||url.searchParams.getAll('state').length!==1)return response({status:'error',rows:[]},400);
  const key=new Request(new URL('/__cache/viewer-program-state-812/'+p+'/'+id,url.origin)),unavailable=(source='公開放送状態取得待ち',refreshMs=30000)=>({p,id,status:'unavailable',checkedAt:effectiveTime812(now),refreshMs,rows:[],source});
  const usable=d=>d?.p===p&&d.id===id&&Number.isSafeInteger(d.checkedAt)&&effectiveTime812(now)-d.checkedAt>=0&&effectiveTime812(now)-d.checkedAt<(d.refreshMs||30000)&&(!['ok','not-live'].includes(d.status)||!!validateProgramState774(d.programState774,p,id,effectiveTime812(now)));
  const d=await commentsGate812({key:key.url,usable,fallback:()=>unavailable('取得混雑中',20000),refresh:async()=>{
   try{const hit=await io.cache.match(key);if(hit){const v=await hit.json();if(usable(v))return v;}}catch{}
   let v=unavailable();
   if(effectiveTime812(now)<(providerPause812.get(p)||0))v=unavailable('配信元の取得制限中',45000);
   else try{const x=await io.lookup?.(id,p),checkedAt=effectiveTime812(now),programState=validateProgramState774(x?.programState774,p,id,checkedAt);if(programState){const viewerMeta=programState.state==='live'&&x.start===programState.start?validateViewerMeta748(p,x.viewerMeta748,programState.start,checkedAt):null;const end=p==='nico'&&programState.state==='live'&&x.start===programState.start&&Number.isSafeInteger(x.scheduledEnd)&&x.scheduledEnd>programState.start&&x.scheduledEnd-programState.start<=7*86400000?x.scheduledEnd:null;v={p,id,status:programState.state==='live'?'ok':'not-live',checkedAt,start:programState.start??null,programState774:programState,...(viewerMeta?{viewerMeta748:viewerMeta}:{}),...(end?{scheduledEnd:end}:{}),refreshMs:30000,rows:[]};}}catch(e){if(e?.message==='rate-limited'){pause812(p,now);v=unavailable('配信元の取得制限中',45000);}}
   try{await io.cache.put(key,response(v,200,'public, max-age='+Math.ceil(v.refreshMs/1000)));}catch{}return v;
  }});return response(publicSample812(d,p,id,effectiveTime812(now)));
 }
 const refreshMs=p==='kick'?3000:8000,retryMs=20000;
 const key=new Request(new URL('/__cache/viewer-comments-703/'+p+'/'+id+'/'+(auto?'auto':start),url.origin));
 const usable=d=>d?.p===p&&d.id===id&&(auto||d.start===start||d.status==='not-live')&&(!['not-live'].includes(d.status)||!!validateProgramState774(d.programState774,p,id,effectiveTime812(now)))&&Number.isSafeInteger(d.checkedAt)&&effectiveTime812(now)-d.checkedAt>=0&&effectiveTime812(now)-d.checkedAt<(d.refreshMs||retryMs);
 const unavailable=(source='公開コメント取得待ち',refresh=retryMs)=>({status:'unavailable',p,id,start,checkedAt:effectiveTime812(now),refreshMs:refresh,rows:[],source});
 const d=await commentsGate812({key:key.url,usable,fallback:()=>unavailable('取得混雑中'),refresh:async()=>{
 try{const hit=await io.cache.match(key);if(hit){const v=await hit.json();if(usable(v))return v;}}catch{}
 let d=unavailable();
 if(effectiveTime812(now)<(providerPause812.get(p)||0)){d=unavailable('配信元の取得制限中',45000);try{await io.cache.put(key,response(d,200,'public, max-age=45'));}catch{}return d;}
 try{
  let session=auto?await io.lookup?.(id,p):null;try{if(!session)session=(await io.sessions()).find(r=>r.p===p&&r.id===id&&(auto||r.start===start));}catch{}
  if(!session&&!auto)session=await io.lookup?.(id,p);
  const programState=validateProgramState774(session?.programState774,p,id,Math.max(now,Date.now()));
  // Exact confirmed non-live is not an acquisition error; never fall back to stale ranking or sample chat.
  if(programState&&programState.state!=='live'){d={...d,status:'not-live',checkedAt:Math.max(now,Date.now()),refreshMs:30000,programState774:programState,source:'公式公開放送状態'};try{await io.cache.put(key,response(d,200,'public, max-age=30'));}catch{}return d;}
  if(!session||session.p!==p||session.id!==id||!Number.isSafeInteger(session.start)||session.start<=0||session.start>now||(!auto&&session.start!==start)){d={...d,code:404,checkedAt:effectiveTime812(now),source:'現在の公開配信を確認できません'};try{await io.cache.put(key,response(d,200,'public, max-age=20'));}catch{}return d;}
  d.start=session.start;if(programState?.state==='live'&&programState.start===session.start)d.programState774=programState;const viewerMeta=validateViewerMeta748(p,session.viewerMeta748,session.start,Math.max(now,Date.now()));if(viewerMeta)d.viewerMeta748=viewerMeta;if(p==='nico'&&Number.isSafeInteger(session.scheduledEnd)&&session.scheduledEnd>session.start&&session.scheduledEnd-session.start<=7*86400000)d.scheduledEnd=session.scheduledEnd;
  const from=Math.max(session.start,now-90000),raw=await io.comments({...session,from,to:now});
  const sampledTo=Math.max(now,Date.now());
  if(!Array.isArray(raw))throw Error('invalid comment sample');
  // Upstream reporting sample already strips links, contact details and mentions.
  // Revalidate and expose only a time and at most 64 characters of public text.
  const seen=new Set(),rows=[];
  for(const r of raw.slice(-120).filter(r=>Number.isSafeInteger(r?.at)).sort((a,b)=>b.at-a.at)){
   if(!Number.isSafeInteger(r?.at)||r.at<from||r.at>sampledTo||typeof r.body!=='string')continue;
   const body=r.body.normalize('NFKC').replace(/https?:\/\/\S+|\S+@\S+|@[\w.-]+|\d[0-9 -]{6,}\d|[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]+/gi,' ').trim().slice(0,64),k=r.at+'|'+body;
   if(!body||seen.has(k))continue;seen.add(k);rows.push({at:r.at,body});if(rows.length>=60)break;
  }
  d={...d,status:'ok',refreshMs,rows:rows.sort((a,b)=>a.at-b.at),sampleLimit:60,source:'配信元公開コメントの取得分（全件・時刻同期ではない）'};
 }catch(e){if(e?.message==='rate-limited'){pause812(p,now);d.source='配信元の取得制限中';d.refreshMs=45000;}}
 d.checkedAt=Math.max(now,Date.now());
 // Reuse this existing, verified sample; only a bounded aggregate leaves the request.
 try{if(d.status==='ok'){const {viewerMeta748,programState774,...evidence}=d;io.recordEvidence?.({...evidence,rows:d.rows.slice(-30)});}}catch{}
 try{await io.cache.put(key,response(d,200,'public, max-age='+Math.ceil(d.refreshMs/1000)));}catch{}
 return d;}});return response(publicSample812(d,p,id,effectiveTime812(now)),d.code===404?404:200);
}
}
export const viewerComments353=makeViewerComments812();
