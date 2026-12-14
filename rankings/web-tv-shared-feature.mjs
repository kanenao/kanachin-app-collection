import {featurePeople,webVideoFeature} from './web-tv-video-feature.mjs';
import {tvAdminEnv,tvChannelAllowed} from './web-tv-admin.mjs';
// Shared broadcast clock, with operator-approved media and verified durations only.
const clean=(s,max)=>typeof s==='string'&&s.trim()&&s.length<=max&&!/[\u0000-\u001f\u007f<>]/u.test(s)?s.trim():null;
export function sharedFeaturePlan(raw,automatic=false){
 let x;try{x=JSON.parse(raw||'null')}catch{return null}
 if(x?.schema!==1||!Number.isSafeInteger(x.epoch)||x.epoch<=0||!clean(x.version,60)||!Array.isArray(x.items)||!x.items.length||x.items.length>100)return null;
 const items=[],seen=new Set();
 for(const v of x.items){
  if(!v||(automatic?!(v.platform==='youtube'&&v.eligibility==='public-embeddable'||v.platform==='nico'&&v.eligibility==='public-search-embed-unverified'):v.approved!==true)||!['nico','youtube'].includes(v.platform)||typeof v.id!=='string'||!(v.platform==='nico'?/^(?:sm|so|nm)\d{1,15}$/:/^[A-Za-z0-9_-]{11}$/).test(v.id)||!Number.isSafeInteger(v.durationSeconds)||v.durationSeconds<10||v.durationSeconds>14400||!clean(v.title,180)||!clean(v.person,80))return null;
  const key=v.platform+'|'+v.id;if(seen.has(key))return null;seen.add(key);
  items.push({key,platform:v.platform,id:v.id,title:v.title.trim(),person:v.person.trim(),durationSeconds:v.durationSeconds,...(automatic?{eligibility:v.eligibility,relation:'name-match'}:{}),watchUrl:v.platform==='youtube'?'https://www.youtube.com/watch?v='+v.id:'https://www.nicovideo.jp/watch/'+v.id});
 }
 return {schema:1,version:x.version,epoch:x.epoch,items};
}
export function sharedFeatureState(plan,now=Date.now()){
 if(!plan||now<plan.epoch)return {schema:1,status:'waiting',serverNow:now,current:null,items:[]};
 const duration=plan.items.reduce((a,v)=>a+v.durationSeconds*1000,0),elapsed=now-plan.epoch,cycle=Math.floor(elapsed/duration);let offset=elapsed%duration;
 let start=plan.epoch+cycle*duration;
 for(let i=0;i<plan.items.length;i++){
  const v=plan.items[i],ms=v.durationSeconds*1000;
  if(offset<ms)return {schema:1,status:'ok',version:plan.version,serverNow:now,expiresAt:now+15000,cycle,index:i,startedAt:start,endsAt:start+ms,positionSeconds:Math.floor(offset/1000),current:v,next:plan.items[(i+1)%plan.items.length],items:plan.items};
  offset-=ms;start+=ms;
 }
 throw Error('invalid schedule');
}
// A single persisted plan per hour, never separate random lists per viewer.
const autoTable='CREATE TABLE IF NOT EXISTS web_tv_auto_feature_v2 (id TEXT PRIMARY KEY, epoch INTEGER NOT NULL, payload TEXT NOT NULL, lease_until INTEGER NOT NULL)';
export function autoFeatureWindow(people,now,minutes=60){
 if(!people.length)return null;const period=Number.isSafeInteger(minutes)&&minutes>=15&&minutes<=180&&minutes%15===0?minutes*60000:3600000;const epoch=Math.floor(now/period)*period;
 return {epoch,period,person:people[Math.floor(epoch/period)%people.length]};
}
export function autoFeaturePayload(window,items){
 const {epoch,person}=window;
 return {schema:1,epoch,version:'auto-'+epoch+'-'+person.id,items:(Array.isArray(items)?items:[]).filter(v=>v&&Number.isSafeInteger(v.durationSeconds)).map(v=>({...v,person:person.name}))};
}
export async function autoSharedFeaturePlan(env,clock=Date.now,discover=webVideoFeature){
 const db=env.KICK_GIFT_DB,people=featurePeople(env.WEB_TV_FEATURE_PEOPLE),window=autoFeatureWindow(people,clock(),Number(env.WEB_TV_FEATURE_ROTATION_MINUTES||60));
 if(!db||!window)return null;
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(people))))).map(v=>v.toString(16).padStart(2,'0')).join('');
 const key=window.epoch+'|'+window.period+'|'+hash;
 await db.prepare(autoTable).run();
 const get=async()=>db.prepare('SELECT payload FROM web_tv_auto_feature_v2 WHERE id=?').bind(key).first();
 let row=await get();if(row?.payload)return sharedFeaturePlan(row.payload,true);
 const at=clock(),lease=at+300000;
 await db.prepare("INSERT OR IGNORE INTO web_tv_auto_feature_v2(id,epoch,payload,lease_until) VALUES(?,?,'',0)").bind(key,window.epoch).run();
 const lock=await db.prepare("UPDATE web_tv_auto_feature_v2 SET lease_until=? WHERE id=? AND payload='' AND lease_until<=?").bind(lease,key,at).run();
 if(lock.meta?.changes!==1){row=await get();return row?.payload?sharedFeaturePlan(row.payload,true):null;}
 const result=await discover({env:{...env,WEB_TV_FEATURE_ENABLED:'1',WEB_TV_FEATURE_AUTO_DETAILS:'1',WEB_TV_FEATURE_PEOPLE:JSON.stringify([window.person])},clock});
 if(clock()>=window.epoch+window.period)return null;
 const raw=JSON.stringify(autoFeaturePayload(window,result?.items));
 if(!sharedFeaturePlan(raw,true))return null;
 await db.prepare("UPDATE web_tv_auto_feature_v2 SET payload=? WHERE id=? AND payload='' AND lease_until=?").bind(raw,key,lease).run();
 row=await get();
 await db.prepare('DELETE FROM web_tv_auto_feature_v2 WHERE epoch<?').bind(window.epoch-86400000).run();
 return row?sharedFeaturePlan(row.payload,true):null;
}
// Optional request queue. Only operator-approved catalog entries may be enqueued.
const queueTable='CREATE TABLE IF NOT EXISTS web_tv_request_v1 (id TEXT PRIMARY KEY, media_key TEXT NOT NULL, actor TEXT NOT NULL, requested_at INTEGER NOT NULL, starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, payload TEXT NOT NULL)';
const queueIndex='CREATE INDEX IF NOT EXISTS web_tv_request_end_v1 ON web_tv_request_v1(ends_at)';
export function requestCatalog(env){
 let items;try{items=JSON.parse(env.WEB_TV_CRUISE_REQUEST_CATALOG||'[]');}catch{return null;}
 if(!Array.isArray(items)||items.length>100)return null;
 if(!items.length)return [];
 return sharedFeaturePlan(JSON.stringify({schema:1,epoch:1,version:'catalog',items}))?.items??null;
}
async function queueReady(db){await db.prepare(queueTable).run();await db.prepare(queueIndex).run();}
export function requestQueuePlan(rows,now){
 if(!Array.isArray(rows)||rows.length>30)throw Error('queue size');
 const live=rows.filter(r=>Number.isSafeInteger(r.ends_at)&&r.ends_at>now);
 if(!live.length)return null;
 const items=[];let cursor=live[0].starts_at;
 if(!Number.isSafeInteger(cursor)||cursor<=0||typeof live[0].id!=='string'||!/^[a-f0-9-]{36}$/.test(live[0].id))throw Error('queue');
 for(const row of live){
  const item=JSON.parse(row.payload);
  if(row.starts_at!==cursor||!Number.isSafeInteger(item.durationSeconds)||row.ends_at!==cursor+item.durationSeconds*1000)throw Error('queue');
  items.push({...item,approved:true});cursor=row.ends_at;
 }
 const plan=sharedFeaturePlan(JSON.stringify({schema:1,epoch:live[0].starts_at,version:'request-'+live[0].id,items}));
 if(!plan)throw Error('queue');return plan;
}
export async function resolveVideoCruisePlan(env,now){
 if(env.WEB_TV_CRUISE_REQUEST_ENABLED!=='1')return sharedFeaturePlan(env.WEB_TV_SHARED_CRUISE_PLAN);
 const db=env.KICK_GIFT_DB;if(!db)throw Error('queue binding');await queueReady(db);
 const rows=await db.prepare('SELECT id,starts_at,ends_at,payload FROM web_tv_request_v1 WHERE ends_at>? ORDER BY starts_at,id LIMIT 31').bind(now).all();
 return requestQueuePlan(rows.results,now);
}
export async function videoRequestRoute(request,env,clock=Date.now,quakeCheck){
 const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
 const token=env.WEB_TV_POLL_TOKEN,db=env.KICK_GIFT_DB;
 if(env.WEB_TV_CRUISE_REQUEST_ENABLED!=='1'||env.WEB_TV_SHARED_CRUISE_ENABLED!=='1'||typeof token!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(token)||!db)return json({schema:1,status:'disabled',items:[]},request.method==='GET'?200:404);
 if(!['GET','POST'].includes(request.method))return json({status:'method-not-allowed'},405);
 let input;
 if(request.method==='POST'){
  if(request.headers.get('origin')!==new URL(request.url).origin)return json({status:'forbidden'},403);
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||'')||!request.body)return json({status:'invalid'},400);
  const reader=request.body.getReader(),decoder=new TextDecoder();let body='',size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>512)throw Error('size');body+=decoder.decode(value,{stream:true});}input=JSON.parse(body+decoder.decode());}catch{return json({status:'invalid'},400);}finally{await reader.cancel().catch(()=>{});}
  if(typeof input?.key!=='string'||input.key.length>50)return json({status:'invalid'},400);
 }
 try{
  env=await tvAdminEnv(env);const catalog=requestCatalog(env);
  if(!catalog)throw Error('catalog');
  const safety=await quakeCheck();const now=clock();
  if(safety?.quakeHealthy!==true||safety.quake||!tvChannelAllowed(env,'video-cruise',now))return json({schema:1,status:'suspended',items:[]},request.method==='GET'?200:409);
  if(request.method==='GET')return json({schema:1,status:'ok',items:catalog});
  const item=catalog.find(v=>v.key===input.key);if(!item)return json({status:'not-approved'},400);
  const ip=request.headers.get('cf-connecting-ip');if(!ip||ip.length>64||!/^[0-9a-f:.]+$/i.test(ip))return json({status:'unavailable'},503);
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(token),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const actor=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode('tv-request|'+ip))),b=>b.toString(16).padStart(2,'0')).join('');
  await queueReady(db);const at=clock(),duration=item.durationSeconds*1000;
  await db.prepare('DELETE FROM web_tv_request_v1 WHERE ends_at<=? AND requested_at<=?').bind(at-86400000,at-86400000).run();
  // One atomic insert allocates the next non-overlapping slot; limits and duplicates are checked within it.
  const sql='INSERT INTO web_tv_request_v1(id,media_key,actor,requested_at,starts_at,ends_at,payload) SELECT ?,?,?,?, MAX(?,COALESCE(MAX(ends_at),0)), MAX(?,COALESCE(MAX(ends_at),0))+?,? FROM web_tv_request_v1 WHERE ends_at>? HAVING COUNT(*)<30 AND MAX(?,COALESCE(MAX(ends_at),0))+?<=? AND NOT EXISTS(SELECT 1 FROM web_tv_request_v1 WHERE media_key=? AND ends_at>?) AND NOT EXISTS(SELECT 1 FROM web_tv_request_v1 WHERE actor=? AND requested_at>?)';
  const result=await db.prepare(sql).bind(crypto.randomUUID(),item.key,actor,at,at,at,duration,JSON.stringify(item),at,at,duration,at+21600000,item.key,at,actor,at-60000).run();
  return json({status:result.meta?.changes===1?'accepted':'queue-limit-or-duplicate'},result.meta?.changes===1?202:409);
 }catch{return json({schema:1,status:'unavailable',items:[]},503);}
}
export async function sharedFeatureRoute(request,env,clock=Date.now,quakeCheck,channel='feature'){
 const json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
 if(request.method!=='GET')return json({status:'method-not-allowed'},405);
 if(!['feature','video-cruise'].includes(channel)||(channel==='feature'?env.WEB_TV_SHARED_FEATURE_ENABLED:env.WEB_TV_SHARED_CRUISE_ENABLED)!=='1')return json({schema:1,status:'disabled',serverNow:clock(),items:[]});
 let plan=channel==='feature'?sharedFeaturePlan(env.WEB_TV_SHARED_FEATURE_PLAN):null;
 try{const q=await quakeCheck();if(q?.quakeHealthy!==true||q.quake)return json({schema:1,status:'interrupted',reason:q?.quake?'quake':'quake-unavailable',serverNow:clock(),items:[]});}
 catch{return json({schema:1,status:'interrupted',reason:'quake-unavailable',serverNow:clock(),items:[]});}
 if(channel==='feature'&&!env.WEB_TV_SHARED_FEATURE_PLAN){try{plan=await autoSharedFeaturePlan(env,clock);}catch{}}
 if(channel==='video-cruise'){try{plan=await resolveVideoCruisePlan(env,clock());}catch{return json({schema:1,status:'unavailable',serverNow:clock(),items:[]},503);}}
 if(!plan)return json({schema:1,status:'waiting',serverNow:clock(),items:[],reason:channel==='video-cruise'?'request-waiting':'no-plan'});
 const now=clock();
 // Requests are played once in FIFO order; features continue to loop.
 if(channel==='video-cruise'&&now>=plan.epoch+plan.items.reduce((sum,v)=>sum+v.durationSeconds*1000,0))return json({schema:1,status:'waiting',channel,serverNow:now,current:null,items:[],reason:'request-waiting'});
 const state=sharedFeatureState(plan,now);
 return json({...state,channel,...(channel==='video-cruise'&&state.index===plan.items.length-1?{next:null}:{})});
}
