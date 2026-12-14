// Video-cruise-only, per programme feedback. Never mutates the common broadcast clock.
import {resolveVideoCruisePlan,sharedFeatureState} from './web-tv-shared-feature.mjs';
import {tvAdminEnv,tvChannelAllowed,tvPollSettings} from './web-tv-admin.mjs';
import {webQuakeState} from './web-tv-station.mjs';
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const table='CREATE TABLE IF NOT EXISTS web_tv_video_ballot_v1 (poll_id TEXT NOT NULL, actor TEXT NOT NULL, choice INTEGER NOT NULL CHECK(choice IN (1,2)), expires_at INTEGER NOT NULL, PRIMARY KEY(poll_id,actor))';
const index='CREATE INDEX IF NOT EXISTS web_tv_video_ballot_expiry ON web_tv_video_ballot_v1(expires_at)';
async function digest(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');}
export async function videoPollWindow(plan,now,settings=tvPollSettings({}),db=null){
 if(!plan||now<plan.epoch||now>=plan.epoch+plan.items.reduce((a,v)=>a+v.durationSeconds*1000,0))return null;
 const state=sharedFeatureState(plan,now);
 if(state.status!=='ok')return null;
 const id=await digest(JSON.stringify([plan.version,plan.epoch,state.startedAt,state.current.key,state.endsAt]));
 let openedAt=state.startedAt+settings.delaySeconds*1000,closesAt=openedAt+settings.durationSeconds*1000;
 // Keep one timing snapshot per occurrence, even if the admin edits settings mid-video.
 if(db){await db.prepare('CREATE TABLE IF NOT EXISTS web_tv_video_poll_timing_v1 (id TEXT PRIMARY KEY, opened_at INTEGER NOT NULL, closes_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)').run();
 await db.prepare('INSERT OR IGNORE INTO web_tv_video_poll_timing_v1(id,opened_at,closes_at,expires_at) VALUES(?,?,?,?)').bind(id,openedAt,closesAt,state.endsAt).run();
 const row=await db.prepare('SELECT opened_at,closes_at FROM web_tv_video_poll_timing_v1 WHERE id=?').bind(id).first();if(!row)return null;openedAt=row.opened_at;closesAt=row.closes_at;
 await db.prepare('DELETE FROM web_tv_video_poll_timing_v1 WHERE expires_at<=?').bind(now).run();}
 if(!Number.isSafeInteger(openedAt)||!Number.isSafeInteger(closesAt)||openedAt<state.startedAt||closesAt>state.endsAt||now<openedAt)return null;
 return {id,key:state.current.key,startedAt:state.startedAt,openedAt,closesAt,expiresAt:state.endsAt,phase:now<closesAt?'open':'closed'};
}
async function readBody(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||'')||!req.body)throw Error('body');
 let text='',size=0;const reader=req.body.getReader(),decoder=new TextDecoder();
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>512)throw Error('size');text+=decoder.decode(value,{stream:true});}return JSON.parse(text+decoder.decode());}finally{await reader.cancel().catch(()=>{});}
}
async function actor(ip,token,id){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(token),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(id+'|'+ip))),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function videoPollRoute(request,env,clock=Date.now,readSafety=()=>webQuakeState({clock})){
 const token=env.WEB_TV_POLL_TOKEN,db=env.KICK_GIFT_DB;
 if(env.WEB_TV_VIDEO_POLL_ENABLED!=='1'||env.WEB_TV_SHARED_CRUISE_ENABLED!=='1'||typeof token!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(token)||!db)return json({schema:1,status:'disabled',poll:null},request.method==='GET'?200:404);
 if(!['GET','POST'].includes(request.method))return json({status:'method-not-allowed'},405);
 let input;
 if(request.method==='POST'){
  if(request.headers.get('origin')!==new URL(request.url).origin)return json({status:'forbidden'},403);
  try{input=await readBody(request);}catch{return json({status:'invalid'},400);}
  if(typeof input?.id!=='string'||!/^[a-f0-9]{64}$/.test(input.id)||![1,2].includes(input.choice))return json({status:'invalid'},400);
 }
 try{
  env=await tvAdminEnv(env);
  const safe=await readSafety();let now=clock();
  if(safe?.quakeHealthy!==true||safe.quake)return json({schema:1,status:'suspended',poll:null},request.method==='GET'?200:409);
  if(!tvChannelAllowed(env,'video-cruise',now))return json({schema:1,status:'waiting',poll:null},request.method==='GET'?200:409);
  const plan=await resolveVideoCruisePlan(env,now),poll=await videoPollWindow(plan,now,tvPollSettings(env),db);
  if(!poll)return json({schema:1,status:'waiting',poll:null},request.method==='GET'?200:409);
  await db.prepare(table).run();await db.prepare(index).run();
  await db.prepare('DELETE FROM web_tv_video_ballot_v1 WHERE expires_at<=?').bind(now).run();
  if(request.method==='POST'){
   const ip=request.headers.get('cf-connecting-ip');
   if(!ip||ip.length>64||!/^[a-f0-9:.]+$/i.test(ip))return json({status:'unavailable'},503);
   const who=await actor(ip,token,poll.id);now=clock();
   if(input.id!==poll.id||now<poll.openedAt||now>=poll.closesAt)return json({status:'not-open'},409);
   const r=await db.prepare('INSERT OR IGNORE INTO web_tv_video_ballot_v1(poll_id,actor,choice,expires_at) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM web_tv_video_ballot_v1 WHERE poll_id=?)<10000').bind(poll.id,who,input.choice,poll.expiresAt,poll.id).run();
   return json({status:r.meta?.changes===1?'accepted':'not-accepted'},r.meta?.changes===1?200:409);
  }
  const counts=await db.prepare('SELECT COALESCE(SUM(CASE WHEN choice=1 THEN 1 ELSE 0 END),0) AS yes,COALESCE(SUM(CASE WHEN choice=2 THEN 1 ELSE 0 END),0) AS no FROM web_tv_video_ballot_v1 WHERE poll_id=?').bind(poll.id).first();
  now=clock();if(now>=poll.expiresAt)return json({schema:1,status:'waiting',poll:null});
  const yes=counts?.yes,no=counts?.no;if(!Number.isSafeInteger(yes)||!Number.isSafeInteger(no)||yes<0||no<0||yes+no>10000)throw Error('counts');
  const phase=now>=poll.closesAt?'closed':'open';
  return json({schema:1,status:'ok',observedAt:now,poll:{...poll,phase,yes,no,outcome:phase==='closed'?(yes+no===0?'no-votes':yes===no?'tie':yes>no?'continue':'next'):null}});
 }catch{return json({schema:1,status:'unavailable',poll:null},503);}
}
