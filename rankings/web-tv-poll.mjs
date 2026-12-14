import {webQuakeState} from './web-tv-station.mjs';
import {tvAdminEnv,tvPollSettings} from './web-tv-admin.mjs';
// Station-wide, operator-opened poll. It never switches playback by itself.
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const polls='CREATE TABLE IF NOT EXISTS web_tv_poll_v1 (slot INTEGER PRIMARY KEY CHECK(slot=1), id TEXT NOT NULL UNIQUE, opened_at INTEGER NOT NULL, closes_at INTEGER NOT NULL, cancelled INTEGER NOT NULL DEFAULT 0)';
const ballots='CREATE TABLE IF NOT EXISTS web_tv_ballot_v1 (poll_id TEXT NOT NULL, actor TEXT NOT NULL, choice INTEGER NOT NULL CHECK(choice IN (1,2)), PRIMARY KEY(poll_id,actor))';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function pollResult(row,now){
 if(!row||!uuid.test(row.id)||!Number.isSafeInteger(row.opened_at)||!Number.isSafeInteger(row.closes_at)||row.opened_at>now||(row.closes_at-row.opened_at<5000||row.closes_at-row.opened_at>120000||(row.closes_at-row.opened_at)%1000!==0)||now>=row.closes_at+15000)return null;
 const yes=row.yes,no=row.no;
 if(!Number.isSafeInteger(yes)||!Number.isSafeInteger(no)||yes<0||no<0||yes+no>10000)return null;
 const phase=row.cancelled===1?'cancelled':now>=row.closes_at?'closed':'open';
 return {id:row.id,openedAt:row.opened_at,closesAt:row.closes_at,phase,yes,no,outcome:phase==='closed'?(yes+no===0?'no-votes':yes===no?'tie':yes>no?'continue':'next'):null};
}
async function auth(req,token){
 const h=req.headers.get('authorization')||'';if(!h.startsWith('Bearer ')||h.length>160)return false;
 const hash=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)));
 const a=await hash(h.slice(7)),b=await hash(token);let diff=0;for(let i=0;i<32;i++)diff|=a[i]^b[i];return diff===0;
}
async function body(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||'')||!req.body)throw Error('json');
 const reader=req.body.getReader();let n=0,s='';const decoder=new TextDecoder();
 try{for(;;){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>1024)throw Error('size');s+=decoder.decode(value,{stream:true});}return JSON.parse(s+decoder.decode());}finally{await reader.cancel().catch(()=>{});}
}
async function actor(ip,token,id){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(token),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const digest=new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(id+'|'+ip)));
 return Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
}
const select='SELECT p.id,p.opened_at,p.closes_at,p.cancelled,COALESCE(SUM(CASE WHEN b.choice=1 THEN 1 ELSE 0 END),0) AS yes,COALESCE(SUM(CASE WHEN b.choice=2 THEN 1 ELSE 0 END),0) AS no FROM web_tv_poll_v1 p LEFT JOIN web_tv_ballot_v1 b ON b.poll_id=p.id WHERE p.slot=1 GROUP BY p.id,p.opened_at,p.closes_at,p.cancelled';
const cancelSql='UPDATE web_tv_poll_v1 SET cancelled=1 WHERE slot=1 AND id=? AND cancelled=0 AND closes_at>?';
export async function webTvPollRoute(request,env,clock=Date.now,readSafety=()=>webQuakeState({clock})){
 const token=env.WEB_TV_POLL_TOKEN,db=env.KICK_GIFT_DB,url=new URL(request.url),admin=url.searchParams.get('admin')==='1';
 if(env.WEB_TV_ENABLED!=='1'||env.WEB_TV_POLL_ENABLED!=='1'||typeof token!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(token)||!db)return json({schema:1,status:'disabled',poll:null},request.method==='GET'?200:404);
 if(!['GET','POST'].includes(request.method))return json({status:'method-not-allowed'},405);
 if(admin&&!await auth(request,token))return json({status:'unauthorized'},401);
 let input;
 if(request.method==='POST'){
  if(!admin&&request.headers.get('origin')!==url.origin)return json({status:'forbidden'},403);
  try{input=await body(request);}catch{return json({status:'invalid'},400);}
  if(admin?!(input?.action==='open'||input?.action==='cancel'&&uuid.test(input.id||'')):!(uuid.test(input?.id||'')&&[1,2].includes(input?.choice)))return json({status:'invalid'},400);
 }
 try{
  await db.prepare(polls).run();await db.prepare(ballots).run();
  let now=clock(),row=await db.prepare(select).first();
  if(request.method==='POST'&&admin&&input.action==='cancel'){
   const r=await db.prepare(cancelSql).bind(input.id,now).run();
   return json({status:r.meta?.changes===1?'cancelled':'not-open'},r.meta?.changes===1?200:409);
  }
  const opening=request.method==='POST'&&admin&&input.action==='open';
  const voting=request.method==='POST'&&!admin;
  if(opening||voting||pollResult(row,now)?.phase==='open'){
   let safe=false;try{const state=await readSafety();safe=state?.quakeHealthy===true&&!state.quake;}catch{}
   now=clock();
   if(!safe){
    if(row?.id)await db.prepare(cancelSql).bind(row.id,now).run();
    return json({schema:1,status:'suspended',observedAt:now,poll:null},request.method==='GET'?200:409);
   }
  }
  if(request.method==='GET'){
   return json({schema:1,status:'ok',observedAt:now,poll:pollResult(row,now)});
  }
  if(opening){
   const id=crypto.randomUUID();const duration=tvPollSettings(await tvAdminEnv(env)).durationSeconds*1000;
   const r=await db.prepare('INSERT INTO web_tv_poll_v1 (slot,id,opened_at,closes_at,cancelled) VALUES (1,?,?,?,0) ON CONFLICT(slot) DO UPDATE SET id=excluded.id,opened_at=excluded.opened_at,closes_at=excluded.closes_at,cancelled=0 WHERE web_tv_poll_v1.cancelled=1 OR web_tv_poll_v1.closes_at<=excluded.opened_at').bind(id,now,now+duration).run();
   if(r.meta?.changes!==1)return json({status:'already-open'},409);
   await db.prepare('DELETE FROM web_tv_ballot_v1 WHERE poll_id NOT IN (SELECT id FROM web_tv_poll_v1)').run();
   return json({status:'opened',id,closesAt:now+duration},201);
  }
  const ip=request.headers.get('cf-connecting-ip');
  if(!ip||ip.length>64||!/^[0-9a-f:.]+$/i.test(ip))return json({status:'unavailable'},503);
  const key=await actor(ip,token,input.id);now=clock();
  // Deadline, cancellation, current ID, duplicate and capacity tested in one SQL statement.
  const r=await db.prepare('INSERT OR IGNORE INTO web_tv_ballot_v1 (poll_id,actor,choice) SELECT id,?,? FROM web_tv_poll_v1 WHERE slot=1 AND id=? AND cancelled=0 AND opened_at<=? AND closes_at>? AND (SELECT COUNT(*) FROM web_tv_ballot_v1 WHERE poll_id=?)<10000').bind(key,input.choice,input.id,now,now,input.id).run();
  return json({status:r.meta?.changes===1?'accepted':'not-accepted'},r.meta?.changes===1?200:409);
 }catch{return json({status:'unavailable'},503);}
}
