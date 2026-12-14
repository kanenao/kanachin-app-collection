import {tvAdminRoute,tvHeartbeatRoute,tvAdminEnv,tvChannelAllowed,tvPollSettings,tvMetricDay} from './web-tv-admin.mjs';
import {webStationState,webQuakeState,webStationSchedule} from './web-tv-station.mjs';
import {featurePeople} from './web-tv-video-feature.mjs';
import {sharedFeatureRoute,videoRequestRoute} from './web-tv-shared-feature.mjs';
import {webTvCommentsRoute} from './web-tv-comments.mjs';
import {webTvPollRoute} from './web-tv-poll.mjs';
import {videoPollRoute} from './web-tv-video-poll.mjs';
// Experimental independent TV channel. No OBS credentials or video ingest here.
const TTL=45000, MAX_BYTES=32768;
const integer=Number.isSafeInteger;
const clean=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\u0000-\u001f\u007f<>]/u.test(v)?v.trim():null;
export function validateTvState(d,now=Date.now()){
 if(d?.schema!==1||!integer(d.observedAt)||d.observedAt>now||now-d.observedAt>=TTL||typeof d.live!=='boolean')return null;
 const title=clean(d.title,150);if(!title)return null;
 const startedAt=d.live?d.startedAt:null;if(d.live&&(!integer(startedAt)||startedAt<=0||startedAt>d.observedAt))return null;
 if(!Array.isArray(d.schedule)||d.schedule.length>48)return null;
 const schedule=[];let end=0;
 for(const p of d.schedule){
  const name=clean(p?.title,150);
  if(!name||!integer(p.from)||!integer(p.to)||p.from>=p.to||p.from<end||p.from<now-86400000||p.to>now+7*86400000)return null;
  if(p.kind!==undefined&&p.kind!=='live-cruise'&&p.kind!=='normal')return null;
  schedule.push({title:name,from:p.from,to:p.to,...(p.kind?{kind:p.kind}:{})});end=p.to;
 }
 // Cruise is operator-supplied, time-bounded program metadata, not proof of permission or playback.
 const c=d.cruise;
 const cruiseName=clean(c?.name,100),cruiseTitle=clean(c?.title,150);
 const validCruise=d.live&&c&&integer(c.observedAt)&&c.observedAt>=startedAt&&c.observedAt<=d.observedAt&&d.observedAt-c.observedAt<=15000&&now-c.observedAt<TTL&&cruiseName&&cruiseTitle&&typeof c.id==='string'&&((c.platform==='nico'&&/^lv[0-9]{5,15}$/.test(c.id))||(c.platform==='kick'&&/^[a-z0-9_-]{1,40}$/.test(c.id)))&&integer(c.position)&&integer(c.total)&&c.position>=1&&c.position<=c.total&&c.total<=100;
 const cruise=validCruise?{platform:c.platform,id:c.id,name:cruiseName,title:cruiseTitle,position:c.position,total:c.total,observedAt:c.observedAt}:null;
 const viewerSessions=d.viewerSessions;
 const validSessions=d.live&&viewerSessions?.source==='mediamtx-hls-sessions'&&integer(viewerSessions.count)&&viewerSessions.count>=0&&viewerSessions.count<=1000000&&integer(viewerSessions.observedAt)&&viewerSessions.observedAt>=startedAt&&viewerSessions.observedAt<=d.observedAt&&d.observedAt-viewerSessions.observedAt<=15000;
 return {schema:1,observedAt:d.observedAt,live:d.live,title,startedAt,schedule,...(cruise?{cruise}:{}),...(validSessions?{viewerSessions:{source:'mediamtx-hls-sessions',count:viewerSessions.count,observedAt:viewerSessions.observedAt}}:{})};
}
export function tvWatchUrl(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.href.length<=500?u.href:null;}catch{return null;}
}
// Dedicated HTTPS origin, never a URL supplied by OBS or a viewer.
export function tvMediaOrigin(value){
 if(typeof value!=='string'||value.length>250||value!==value.trim()||!/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}\/?$/i.test(value))return null;
 const origin=value.replace(/\/$/,'').toLowerCase();return origin.endsWith('.localhost')?null:origin;
}
export function tvMediaPlayer(value){const origin=tvMediaOrigin(value);return origin?origin+'/tv/?controls=true&autoplay=true&muted=true&playsInline=true':null;}
export function tvPageHtml(html,env,url){
 const mode=url.searchParams.get('mode');
 const page=env.WEB_TV_ENABLED==='1'&&mode!=='obs'?html.replace('data-default-tv-mode="obs"','data-default-tv-mode="web"'):html;
 // Only advertise a configured administrator entry point; this does not grant API access.
 const configured=env.WEB_TV_ADMIN_ENABLED==='1'&&typeof env.WEB_TV_ADMIN_TOKEN==='string'&&/^[A-Za-z0-9_-]{32,128}$/.test(env.WEB_TV_ADMIN_TOKEN)&&!!env.KICK_GIFT_DB;
 return configured?page.replace('id="tvAdminLink" class="back" href="/rankings/tv/admin" hidden','id="tvAdminLink" class="back" href="/rankings/tv/admin"'):page;
}
export function tvPagePolicy(env){
 const origin=env.INDEPENDENT_TV_ENABLED==='1'?tvMediaOrigin(env.INDEPENDENT_TV_MEDIA_ORIGIN):null;
 const hosts=[origin,env.LIVE_CRUISE_ENABLED==='1'?'https://player.kick.com':null].filter(Boolean);
 if(env.WEB_TV_SHARED_FEATURE_ENABLED==='1'||env.WEB_TV_SHARED_CRUISE_ENABLED==='1')hosts.push('https://www.youtube.com','https://embed.nicovideo.jp');
 return "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; frame-src "+(hosts.join(' ')||"'none'");
}
const json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const table='CREATE TABLE IF NOT EXISTS independent_tv_state_v1 (id INTEGER PRIMARY KEY CHECK(id=1), observed_at INTEGER NOT NULL, payload TEXT NOT NULL)';
async function auth(request,token){
 const h=request.headers.get('authorization')||'';if(h.length>160||!h.startsWith('Bearer '))return false;
 const digest=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
 const a=await digest(h.slice(7)),b=await digest(token);let diff=0;for(let i=0;i<32;i++)diff|=a[i]^b[i];return diff===0;
}
async function readBody(request){
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||'')||!request.body)throw Error('json');
 const reader=request.body.getReader(),decoder=new TextDecoder();let bytes=0,s='';
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BYTES)throw Error('size');s+=decoder.decode(value,{stream:true});}return JSON.parse(s+decoder.decode());}finally{await reader.cancel().catch(()=>{});}
}
// Lightweight ranking card: same schedule and quake precedence, no news/video/weather payload.
export async function webTvCardState(env,clock=Date.now,readSafety=()=>webQuakeState({clock})){
 if(env.WEB_TV_ENABLED!=='1')return {schema:1,mode:'web',status:'disabled'};
 env=await tvAdminEnv(env);
 let now=clock();
 if(!tvChannelAllowed(env,'web',now))return {schema:1,mode:'web',status:'waiting',observedAt:now,expiresAt:now+15000};
 const safety=await readSafety();now=clock();
 if(!tvChannelAllowed(env,'web',now))return {schema:1,mode:'web',status:'waiting',observedAt:now,expiresAt:now+15000};
 const feature=env.WEB_TV_FEATURE_ENABLED==='1'&&featurePeople(env.WEB_TV_FEATURE_PEOPLE).length>0;
 const {current,next}=webStationSchedule(now,feature,env.TV_ADMIN_PROGRAM_MINUTES);
 const quake=safety?.quake&&safety.quake.expiresAt>now?safety.quake:null;
 const status=safety?.quakeHealthy!==true?'safety-unavailable':quake?'quake':'scheduled';
 const result={schema:1,mode:'web',status,observedAt:now,expiresAt:now+15000,current:status==='scheduled'?current:null,next:status==='scheduled'?next:null,title:status==='quake'?'地震情報｜最大震度 '+quake.intensity+' '+quake.region:status==='scheduled'?current.title:'防災情報確認中',viewerSessions:null};
 // Only an explicitly enabled public aggregate, never daily actor identifiers or admin details.
 if(env.WEB_TV_PUBLIC_METRICS_ENABLED==='1'&&env.WEB_TV_METRICS_ENABLED==='1'&&env.WEB_TV_ADMIN_ENABLED==='1'&&typeof env.WEB_TV_ADMIN_TOKEN==='string'&&/^[A-Za-z0-9_-]{32,128}$/.test(env.WEB_TV_ADMIN_TOKEN)&&env.KICK_GIFT_DB){
  try{const row=await env.KICK_GIFT_DB.prepare('SELECT COUNT(DISTINCT actor) AS active FROM web_tv_view_metrics_v1 WHERE day=? AND channel=? AND last_seen>=? AND last_seen<=?').bind(tvMetricDay(now),'web',now-90000,now).first();
   if(Number.isSafeInteger(row?.active)&&row.active>=0&&row.active<=1000000)result.viewerSessions={source:'anonymous-visible-screen-heartbeat',count:row.active,observedAt:now};
  }catch{}
 }
 return result;
}
// Public programme guide: configured broadcast windows, not inferred playback or viewer presence.
export function tvGuideWindows(window,now,horizon){
 if(!window||window.enabled!==true)return [];
 const valid=s=>typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
 if(!valid(window.start)||!valid(window.end))return [];
 const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
 const start=minutes(window.start)*60000,end=minutes(window.end)*60000,day=86400000,midnight=Math.floor((now+32400000)/day)*day-32400000;
 if(start===end)return [{from:now,to:horizon}];
 const ranges=[];
 for(let date=midnight-day;date<horizon;date+=day){
  const from=Math.max(now,date+start),to=Math.min(horizon,date+end+(end<start?day:0));
  if(from<to)ranges.push({from,to});
 }
 return ranges;
}
export function tvGuideState(env,now){
 const horizon=now+21600000,channelDefs=[['web','Web独立放送','WEB_TV_ENABLED'],['obs','OBS放送','INDEPENDENT_TV_ENABLED'],['live-cruise','LIVEクルーズ','LIVE_CRUISE_ENABLED'],['video-cruise','動画クルーズ','WEB_TV_SHARED_CRUISE_ENABLED'],['feature','動画特集','WEB_TV_SHARED_FEATURE_ENABLED']];
 const channels=channelDefs.map(([id,title,flag])=>{
  const configured=env[flag]==='1',window=env.TV_ADMIN_WINDOWS?env.TV_ADMIN_WINDOWS[id]:{enabled:true,start:'00:00',end:'00:00'};
  const available=configured&&window?.enabled===true;
  const windows=available?tvGuideWindows(window,now,horizon):[];
  return {id,title,configured,status:!configured?'disabled':!available?'paused':tvChannelAllowed(env,id,now)?'scheduled':'outside-hours',windows};
 });
 // Selection-based channels are available through the shared ranking player, not timed broadcast windows.
 channels.push({id:'ranking-live',title:'ランキングLIVE視聴',configured:true,status:'on-demand',windows:[]},{id:'nico-official',title:'ニコニコ公式放送',configured:true,status:'on-demand',windows:[]});
 const web=channels[0],feature=env.WEB_TV_FEATURE_ENABLED==='1'&&featurePeople(env.WEB_TV_FEATURE_PEOPLE).length>0,programmes=[];
 // The same server schedule, clipped to the configured broadcast window. No feed requests.
 for(const range of web.windows){
  let cursor=range.from;
  for(let i=0;cursor<range.to&&i<361;i++){
   const slot=webStationSchedule(cursor,feature,env.TV_ADMIN_PROGRAM_MINUTES).current;
   if(!slot||slot.to<=cursor)break;
   programmes.push({kind:slot.kind,title:slot.title,from:Math.max(slot.from,range.from),to:Math.min(slot.to,range.to),inProgress:slot.from<=now&&now<slot.to&&range.from===now});
   cursor=slot.to;
  }
 }
 return {schema:1,status:'ok',observedAt:now,expiresAt:now+60000,horizon,channels,programmes};
}
export async function independentTvRoute(request,env,clock=Date.now){
 const sharedMode=new URL(request.url).searchParams.get('mode');
 if(sharedMode==='admin')return tvAdminRoute(request,env,clock);
 if(sharedMode==='heartbeat')return tvHeartbeatRoute(request,env,clock);
 if(sharedMode==='guide'){if(request.method!=='GET')return json({status:'method-not-allowed'},405);try{return json(tvGuideState(await tvAdminEnv(env),clock()));}catch{return json({schema:1,status:'unavailable'},503);}}
 if(sharedMode==='web-card'){if(request.method!=='GET')return json({status:'method-not-allowed'},405);try{return json(await webTvCardState(env,clock));}catch{return json({schema:1,mode:'web',status:'unavailable'},503);}}
 if(sharedMode==='video-cruise-poll')return videoPollRoute(request,env,clock);
 if(sharedMode==='video-cruise-request')return videoRequestRoute(request,env,clock,()=>webQuakeState({clock}));
 if(request.method==='GET'&&['web','feature','video-cruise',null].includes(sharedMode)){
  try{env=await tvAdminEnv(env);}catch{return json({schema:1,status:'unavailable'},503);}
  if(!tvChannelAllowed(env,sharedMode||'obs',clock()))return json({schema:1,status:'waiting',serverNow:clock(),reason:'outside-broadcast-hours',items:[]});
 }
 if(['feature','video-cruise'].includes(sharedMode))return sharedFeatureRoute(request,env,clock,()=>webQuakeState({clock}),sharedMode);
 if(new URL(request.url).searchParams.get('mode')==='poll')return webTvPollRoute(request,env,clock);
 if(new URL(request.url).searchParams.get('mode')==='comments')return webTvCommentsRoute(request,env,clock);
 if(new URL(request.url).searchParams.get('mode')==='web'){
  if(request.method!=='GET')return json({status:'method-not-allowed'},405);
  if(env.WEB_TV_ENABLED!=='1')return json({schema:1,status:'disabled',mode:'web'});
  try{return json(await webStationState({clock,env}));}catch{return json({schema:1,status:'unavailable',mode:'web'},503);}
 }
 const token=env.INDEPENDENT_TV_TOKEN,db=env.KICK_GIFT_DB;
 if(env.INDEPENDENT_TV_ENABLED!=='1'||typeof token!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(token)||!db)return json({schema:1,status:'disabled'},request.method==='GET'?200:404);
 if(request.method==='POST'){
  if(!await auth(request,token))return json({status:'unauthorized'},401);
  let state;try{state=validateTvState(await readBody(request),clock());}catch{}if(!state)return json({status:'invalid'},400);
  try{await db.prepare(table).run();const r=await db.prepare('INSERT INTO independent_tv_state_v1 (id,observed_at,payload) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET observed_at=excluded.observed_at,payload=excluded.payload WHERE excluded.observed_at>independent_tv_state_v1.observed_at').bind(state.observedAt,JSON.stringify(state)).run();return r.meta?.changes===1?json({status:'accepted'}):json({status:'older-or-duplicate'},409);}catch{return json({status:'unavailable'},503);}
 }
 if(request.method!=='GET')return json({status:'method-not-allowed'},405);
 try{const row=await db.prepare('SELECT payload FROM independent_tv_state_v1 WHERE id=1').first(),state=validateTvState(JSON.parse(row?.payload||'null'),clock());
  if(!state)return json({schema:1,status:'unavailable'});
  if(state.viewerSessions&&clock()-state.viewerSessions.observedAt>=45000)delete state.viewerSessions;
  return json({...state,status:state.live?'live':'offline',watchUrl:state.live?tvWatchUrl(env.INDEPENDENT_TV_WATCH_URL):null,playerUrl:state.live?tvMediaPlayer(env.INDEPENDENT_TV_MEDIA_ORIGIN):null});
 }catch{return json({schema:1,status:'unavailable'});}
}

// Independent web cruise. Compare AI scores only within an identical model/coverage group.
export function buildCruisePlan(frames,ai,now=Date.now(),allowlist=[]){
 const validId=(p,id)=>typeof id==='string'&&(p==='nico'?/^lv\d{5,15}$/.test(id):/^[a-z0-9_-]{1,40}$/.test(id));
 const approved=ai?.status==='ok'&&ai.publication==='human-reviewed'&&integer(ai.generatedAt)&&ai.generatedAt<=now&&integer(ai.expiresAt)&&ai.expiresAt>now&&Array.isArray(ai.rows)&&ai.rows.length<=150;
 const queues={nico:[],kick:[]};
 for(const p of ['nico','kick']){
  const f=frames?.[p],at=Date.parse(f?.fetchedAt);
  if(f?.status!=='ok'||f.home!==true||f.stale!==false||!Number.isFinite(at)||at>now||now-at>=90000||!Array.isArray(f.entries)||f.entries.length>150)continue;
  const counts=new Map();for(const r of f.entries)if(validId(p,r?.id))counts.set(r.id,(counts.get(r.id)||0)+1);
  const candidates=new Map();
  for(const r of f.entries){
   if(!validId(p,r?.id)||counts.get(r.id)!==1||r.stale===true||r.held===true)continue;
   const startedAt=typeof r.startedAt==='number'?r.startedAt:Date.parse(r.startedAt),name=clean(r.name,150),title=clean(r.title,250);
   if(!integer(startedAt)||startedAt<=0||startedAt>at||!name||!title)continue;
   const key=p+'|'+r.id+'|'+startedAt;
   const canEmbed=p==='kick'&&allowlist.includes(key);
   candidates.set(r.id,{platform:p,id:r.id,key,startedAt,name,title,rank:integer(r.rank)&&r.rank>0?r.rank:null,score:Number.isFinite(r.overallScore)&&r.overallScore>0?r.overallScore:null,expiresAt:at+90000,source:'ranking',reason:'総合勢い・ランキング取得値',watchUrl:p==='nico'?'https://live.nicovideo.jp/watch/'+r.id:'https://kick.com/'+r.id,playerUrl:canEmbed?'https://player.kick.com/'+r.id+'?autoplay=true&muted=true':null});
  }
  const groups=new Map(),seen=new Map();
  if(approved)for(const r of ai.rows){const c=candidates.get(r?.id);if(r?.platform===p&&c&&r.startedAt===c.startedAt&&r.key===c.key&&integer(r.observedAt)&&r.observedAt>=c.startedAt&&r.observedAt<=now&&integer(r.expiresAt)&&r.expiresAt>now&&integer(r.points)&&integer(r.maxPoints)&&r.maxPoints>0&&r.points>=0&&r.points<=r.maxPoints&&clean(r.model,80)&&['metadata-only','content-excerpt'].includes(r.scope)&&Array.isArray(r.coverage)&&r.coverage.length&&clean(r.reason,180)){const g=JSON.stringify([r.model,r.scope,r.coverage,r.maxPoints]);if(!groups.has(g))groups.set(g,[]);groups.get(g).push({c,r});seen.set(r.id,(seen.get(r.id)||0)+1);}}
  const comparable=[...groups.entries()].map(([g,rs])=>[g,rs.filter(({r})=>seen.get(r.id)===1)]).filter(([,rs])=>rs.length).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0]))[0]?.[1]||[];
  comparable.sort((a,b)=>b.r.points-a.r.points||a.c.id.localeCompare(b.c.id));
  for(const {c,r} of comparable){queues[p].push({...c,source:'reviewed-ai',reason:r.reason,expiresAt:Math.min(c.expiresAt,r.expiresAt,ai.expiresAt)});candidates.delete(c.id);}
  queues[p].push(...[...candidates.values()].filter(c=>c.score!==null||c.rank!==null).sort((a,b)=>(b.score??-1)-(a.score??-1)||(a.rank??999)-(b.rank??999)||a.id.localeCompare(b.id)));
 }
 const items=[];for(const source of ['reviewed-ai','ranking']){const q=Object.fromEntries(['nico','kick'].map(p=>[p,queues[p].filter(x=>x.source===source)]));while(items.length<30&&(q.nico.length||q.kick.length))for(const p of ['nico','kick'])if(items.length<30&&q[p].length)items.push(q[p].shift());}
 return {schema:1,status:items.length?'ok':'unavailable',generatedAt:now,slotSeconds:60,items};
}
// One shared round, one 20-second poll, one atomic result for all viewers.
const cruiseRoundTable='CREATE TABLE IF NOT EXISTS web_tv_live_cruise_round_v3 (slot INTEGER PRIMARY KEY CHECK(slot=1), round TEXT NOT NULL, program_key TEXT NOT NULL, started_at INTEGER NOT NULL, opened_at INTEGER NOT NULL, closes_at INTEGER NOT NULL, extension_seconds INTEGER NOT NULL, previous_result TEXT)';
const cruiseBallotTable='CREATE TABLE IF NOT EXISTS web_tv_live_cruise_ballot_v3 (round TEXT NOT NULL, actor TEXT NOT NULL, choice INTEGER NOT NULL CHECK(choice IN (1,2)), PRIMARY KEY(round,actor))';
const cruiseCountSql='SELECT COALESCE(SUM(CASE WHEN choice=1 THEN 1 ELSE 0 END),0) AS yes,COALESCE(SUM(CASE WHEN choice=2 THEN 1 ELSE 0 END),0) AS no FROM web_tv_live_cruise_ballot_v3 WHERE round=?';
async function cruiseTables(db){await db.prepare(cruiseRoundTable).run();await db.prepare(cruiseBallotTable).run();}
const cruiseRow=db=>db.prepare('SELECT round,program_key,started_at,opened_at,closes_at,extension_seconds,previous_result FROM web_tv_live_cruise_round_v3 WHERE slot=1').first();
export async function sharedLiveCruise(db,plan,clock=Date.now,settings=tvPollSettings({})){
 const delay=settings.delaySeconds*1000,duration=settings.durationSeconds*1000;
 const waiting=()=>({...plan,status:'waiting',serverNow:clock(),current:null,poll:null});
 if(!db||plan.status!=='ok'||!plan.items.length)return waiting();
 await cruiseTables(db);
 let now=clock(),eligible=plan.items.filter(x=>x.expiresAt>now);
 if(!eligible.length)return waiting();
 const first=eligible[Math.floor(now/60000)%eligible.length];
 await db.prepare('INSERT OR IGNORE INTO web_tv_live_cruise_round_v3(slot,round,program_key,started_at,opened_at,closes_at,extension_seconds) VALUES(1,?,?,?,?,?,?)').bind(crypto.randomUUID(),first.key,now,now+delay,now+delay+duration,settings.extensionSeconds).run();
 let row=await cruiseRow(db);now=clock();if(!row)return waiting();
 eligible=plan.items.filter(x=>x.expiresAt>now);
 let current=eligible.find(x=>x.key===row.program_key);
 if(now>=row.closes_at||!current){
  const next=eligible.find((x,i)=>i>eligible.findIndex(v=>v.key===row.program_key)&&x.key!==row.program_key)||eligible.find(x=>x.key!==row.program_key)||eligible[0];
  if(!next)return waiting();
  const count=await db.prepare(cruiseCountSql).bind(row.round).first();
  const yes=Number(count?.yes||0),no=Number(count?.no||0);
  // Once the deadline has passed votes are immutable. CAS protects simultaneous viewers.
  const endedEarly=now<row.closes_at,stay=!endedEarly&&!!current&&yes>no;
  const outcome=endedEarly||!current?'unavailable':stay?'continue':yes===no?(yes===0?'no-votes':'tie'):'next';
  const result=JSON.stringify({id:row.round,yes,no,outcome,extensionSeconds:stay?row.extension_seconds:null});
  const nextDuration=stay?row.closes_at-row.opened_at:duration, nextClose=now+(stay?row.extension_seconds*1000:delay+duration);
  const updated=await db.prepare('UPDATE web_tv_live_cruise_round_v3 SET round=?,program_key=?,started_at=?,opened_at=?,closes_at=?,extension_seconds=?,previous_result=? WHERE slot=1 AND round=? AND (SELECT COUNT(*) FROM web_tv_live_cruise_ballot_v3 WHERE round=? AND choice=1)=? AND (SELECT COUNT(*) FROM web_tv_live_cruise_ballot_v3 WHERE round=? AND choice=2)=?').bind(crypto.randomUUID(),stay?current.key:next.key,now,nextClose-nextDuration,nextClose,stay?row.extension_seconds:settings.extensionSeconds,result,row.round,row.round,yes,row.round,no).run();
  row=await cruiseRow(db);
  if(updated.meta?.changes===1)await db.prepare('DELETE FROM web_tv_live_cruise_ballot_v3 WHERE round NOT IN (SELECT round FROM web_tv_live_cruise_round_v3 WHERE slot=1)').run();
 }
 now=clock();if(!row||now>=row.closes_at)return waiting();
 current=plan.items.find(x=>x.key===row.program_key&&x.expiresAt>now);
 if(!current)return waiting();
 const counts=await db.prepare(cruiseCountSql).bind(row.round).first();
 const verified=await cruiseRow(db);now=clock();
 if(verified?.round!==row.round||now>=row.closes_at||current.expiresAt<=now)return waiting();
 const poll={id:row.round,openedAt:row.opened_at,closesAt:row.closes_at,extensionSeconds:row.extension_seconds,phase:now>=row.opened_at?'open':'waiting',yes:Number(counts?.yes||0),no:Number(counts?.no||0)};
 return {...plan,status:'ok',serverNow:now,slotStartedAt:row.started_at,slotEndsAt:row.closes_at,expiresAt:Math.min(row.closes_at,current.expiresAt,now+12000),current,poll,previousResult:row.previous_result?JSON.parse(row.previous_result):null};
}
export async function castLiveCruiseVote(db,token,input,clock=Date.now){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(token),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const who=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(input.id+'|'+input.session))),b=>b.toString(16).padStart(2,'0')).join('');
 await cruiseTables(db);const now=clock();
 // SQLite checks the exact active round, open interval, and duplicate in one statement.
 const r=await db.prepare('INSERT OR IGNORE INTO web_tv_live_cruise_ballot_v3(round,actor,choice) SELECT round,?,? FROM web_tv_live_cruise_round_v3 WHERE slot=1 AND round=? AND opened_at<=? AND closes_at>? AND (SELECT COUNT(*) FROM web_tv_live_cruise_ballot_v3 WHERE round=?)<10000').bind(who,input.choice,input.id,now,now,input.id).run();
 return r.meta?.changes===1;
}
export async function liveCruiseRoute(request,env,{readFrames,readAi,clock=Date.now,readSafety=()=>webQuakeState({clock})}={}){
 try{env=await tvAdminEnv(env);}catch{return json({schema:1,status:'unavailable',items:[]},503);}
 if(!tvChannelAllowed(env,'live-cruise',clock()))return json({schema:1,status:'waiting',items:[]},request.method==='GET'?200:409);
 if(!['GET','POST'].includes(request.method))return json({status:'method-not-allowed'},405);
 if(env.LIVE_CRUISE_ENABLED!=='1')return json({schema:1,status:'disabled',items:[]},request.method==='GET'?200:404);
 try{
  const safety=await readSafety();
  if(safety?.quakeHealthy!==true||safety.quake)return json({schema:1,status:'suspended',reason:safety?.quakeHealthy===true?'quake':'safety-unavailable',items:[]},request.method==='GET'?200:409);
  const token=env.WEB_TV_POLL_TOKEN;
  if(typeof token!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(token)||!env.KICK_GIFT_DB)return json({schema:1,status:'waiting',reason:'poll-not-configured',items:[]},request.method==='GET'?200:503);
  if(request.method==='POST'){
   if(request.headers.get('origin')!==new URL(request.url).origin)return json({status:'forbidden'},403);
   let input;try{input=await readBody(request);}catch{return json({status:'invalid'},400);}
   if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(input?.id||'')||!/^[a-f0-9]{32}$/.test(input?.session||'')||![1,2].includes(input?.choice))return json({status:'invalid'},400);
   const accepted=await castLiveCruiseVote(env.KICK_GIFT_DB,token,input,clock);
   return json({status:accepted?'accepted':'not-accepted'},accepted?200:409);
  }
  const frames=await readFrames();let ai=null;try{ai=await readAi(frames);}catch{}
  let allowlist=[];try{const a=JSON.parse(env.LIVE_CRUISE_EMBED_ALLOWLIST||'[]');if(Array.isArray(a)&&a.length<=100&&a.every(x=>typeof x==='string'&&/^kick\|[a-z0-9_-]{1,40}\|\d{1,16}$/.test(x)))allowlist=a;}catch{}
  return json(await sharedLiveCruise(env.KICK_GIFT_DB,buildCruisePlan(frames,ai,clock(),allowlist),clock,tvPollSettings(env)));
 }catch{return json({schema:1,status:'unavailable',items:[]});}
}
