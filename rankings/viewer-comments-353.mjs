// Bounded public chat samples only; no platform posting, credentials, sender IDs,
// media requests or persistent comment storage. Selected live session is verified.
import {validateViewerMeta748} from './viewer-meta-748.mjs';
import {validateProgramState774} from './watch-program-state-774.mjs';
const valid=(p,id)=>p==='nico'?/^lv\d{5,15}$/.test(id):p==='kick'?/^[a-z0-9_-]{1,40}$/.test(id):false;
const response=(d,status=200,cache='no-store')=>new Response(JSON.stringify({...d,servedAt:Date.now()}),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':cache,'x-content-type-options':'nosniff'}});
const pending422=new Map();
export async function viewerComments353(request,io,now=Date.now()){
 const url=new URL(request.url),p=url.searchParams.get('platform'),id=url.searchParams.get('id')||'',rawStart=url.searchParams.get('start'),auto=rawStart==='auto',start=auto?null:Number(rawStart);
 if(request.method!=='GET')return response({status:'error',rows:[]},405);
 if(!valid(p,id)||(!auto&&(!Number.isSafeInteger(start)||start<=0||start>now))||request.headers.get('sec-fetch-site')==='cross-site')return response({status:'error',rows:[]},400);
 if(url.searchParams.get('state')==='1'){
  if(!auto||url.searchParams.getAll('state').length!==1||[...url.searchParams.keys()].some(k=>!['platform','id','start','state'].includes(k)))return response({status:'error',rows:[]},400);
  try{const x=await io.lookup?.(id,p),checkedAt=Math.max(now,Date.now()),programState=validateProgramState774(x?.programState774,p,id,checkedAt);if(programState){const viewerMeta=programState.state==='live'&&x.start===programState.start?validateViewerMeta748(p,x.viewerMeta748,programState.start,checkedAt):null;const end=p==='nico'&&programState.state==='live'&&x.start===programState.start&&Number.isSafeInteger(x.scheduledEnd)&&x.scheduledEnd>programState.start&&x.scheduledEnd-programState.start<=7*86400000?x.scheduledEnd:null;const d={p,id,status:programState.state==='live'?'ok':'not-live',checkedAt,start:programState.start??null,programState774:programState,refreshMs:30000,rows:[]};try{await io.cache.put(new Request(new URL('/__cache/viewer-program-state-785/'+p+'/'+id,url.origin)),response(d,200,'public, max-age=30'));}catch{}return response({...d,...(viewerMeta?{viewerMeta748:viewerMeta}:{}),...(end?{scheduledEnd:end}:{})});}}catch(e){if(e?.message==='rate-limited')return response({p,id,status:'unavailable',checkedAt:Math.max(now,Date.now()),refreshMs:45000,rows:[],source:'配信元の取得制限中'});}
  return response({p,id,status:'unavailable',checkedAt:Math.max(now,Date.now()),refreshMs:30000,rows:[]});
 }
 const refreshMs=p==='kick'?3000:8000,retryMs=20000;
 const key=new Request(new URL('/__cache/viewer-comments-703/'+p+'/'+id+'/'+(auto?'auto':start),url.origin));
 try{const hit=await io.cache.match(key);if(hit){const d=await hit.json();if(d.p===p&&d.id===id&&(auto||d.start===start)&&now-d.checkedAt>=0&&now-d.checkedAt<(d.refreshMs||retryMs)){const viewerMeta=validateViewerMeta748(p,d.viewerMeta748,d.start,now);const programState=validateProgramState774(d.programState774,p,id,now),{viewerMeta748,programState774,...rest}=d;return response({...rest,...(viewerMeta?{viewerMeta748:viewerMeta}:{}),...(programState?{programState774:programState}:{})});}}}catch{}
 if(pending422.has(key.url)){const d=await pending422.get(key.url);return response(d,d.code===404?404:200);}
 if(pending422.size>=32)return response({status:'unavailable',p,id,start,checkedAt:now,refreshMs:retryMs,rows:[],source:'取得混雑中'});
 const work=(async()=>{let d={status:'unavailable',p,id,start,checkedAt:now,refreshMs:retryMs,rows:[],source:'公開コメント取得待ち'};
 try{
  let session=auto?await io.lookup?.(id,p):null;try{if(!session)session=(await io.sessions()).find(r=>r.p===p&&r.id===id&&(auto||r.start===start));}catch{}
  if(!session&&!auto)session=await io.lookup?.(id,p);
  const programState=validateProgramState774(session?.programState774,p,id,Math.max(now,Date.now()));
  // Exact confirmed non-live is not an acquisition error; never fall back to stale ranking or sample chat.
  if(programState&&programState.state!=='live'){d={...d,status:'not-live',checkedAt:Math.max(now,Date.now()),refreshMs:30000,programState774:programState,source:'公式公開放送状態'};try{await io.cache.put(key,response(d,200,'public, max-age=30'));}catch{}return d;}
  if(!session||session.p!==p||session.id!==id||!Number.isSafeInteger(session.start)||session.start<=0||session.start>now||(!auto&&session.start!==start))return {...d,code:404,source:'現在の公開配信を確認できません'};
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
 }catch(e){if(e?.message==='rate-limited'){d.source='配信元の取得制限中';d.refreshMs=45000;}}
 d.checkedAt=Math.max(now,Date.now());
 // Reuse this existing, verified sample; only a bounded aggregate leaves the request.
 try{const {viewerMeta748,programState774,...evidence}=d;io.recordEvidence?.({...evidence,rows:d.rows.slice(-30)});}catch{}
 try{await io.cache.put(key,response(d,200,'public, max-age='+Math.ceil(d.refreshMs/1000)));}catch{}
 return d;})();pending422.set(key.url,work);
 try{const d=await work;return response(d,d.code===404?404:200);}finally{if(pending422.get(key.url)===work)pending422.delete(key.url);}
}
