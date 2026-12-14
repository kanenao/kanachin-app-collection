// Private TV operations: authenticated config, daily anonymous view-screen metrics.
import {featurePeople} from './web-tv-video-feature.mjs';
export const TV_CHANNELS=['web','obs','live-cruise','video-cruise','feature'];
export const TV_VIEW_CHANNELS=[...TV_CHANNELS,'ranking-live','nico-official'];
export const TV_PROGRAMS=['news','weather','ranking','video-feature','bulletins'];
export const DEFAULT_TV_POLL=Object.freeze({delaySeconds:40,durationSeconds:20,extensionSeconds:60});
export function validateTvPoll(input){
 if(!input||!Number.isSafeInteger(input.delaySeconds)||input.delaySeconds<5||input.delaySeconds>300||!Number.isSafeInteger(input.durationSeconds)||input.durationSeconds<5||input.durationSeconds>120||!Number.isSafeInteger(input.extensionSeconds)||input.extensionSeconds<input.durationSeconds+5||input.extensionSeconds>600)return null;
 return {delaySeconds:input.delaySeconds,durationSeconds:input.durationSeconds,extensionSeconds:input.extensionSeconds};
}
export const tvPollSettings=env=>validateTvPoll(env?.TV_ADMIN_POLL)||{...DEFAULT_TV_POLL};
const DEFAULT_MINUTES={news:6,weather:4,ranking:3,'video-feature':2,bulletins:2};
const configTable='CREATE TABLE IF NOT EXISTS web_tv_admin_config_v1 (slot INTEGER PRIMARY KEY CHECK(slot=1), revision INTEGER NOT NULL, payload TEXT NOT NULL)';
const metricsTable='CREATE TABLE IF NOT EXISTS web_tv_view_metrics_v1 (day INTEGER NOT NULL, channel TEXT NOT NULL, program TEXT NOT NULL, actor TEXT NOT NULL, last_seen INTEGER NOT NULL, PRIMARY KEY(day,channel,program,actor))';
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const validToken=t=>typeof t==='string'&&/^[A-Za-z0-9_-]{32,128}$/.test(t);
const enabled=env=>env.WEB_TV_ADMIN_ENABLED==='1'&&validToken(env.WEB_TV_ADMIN_TOKEN)&&!!env.KICK_GIFT_DB;
export function tvDefaultConfig(env={}){
 return {windows:Object.fromEntries(TV_CHANNELS.map(k=>[k,{enabled:true,start:'00:00',end:'00:00'}])),minutes:{...DEFAULT_MINUTES,news:env.WEB_TV_FEATURE_ENABLED==='1'&&featurePeople(env.WEB_TV_FEATURE_PEOPLE).length?4:6},featureMinutes:60,poll:{...DEFAULT_TV_POLL},people:featurePeople(env.WEB_TV_FEATURE_PEOPLE).map(p=>p.name)};
}
const hm=s=>typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
export function validateTvConfig(input){
 if(!input||!Array.isArray(input.people)||input.people.length>8||!input.windows||!input.minutes||!Number.isSafeInteger(input.featureMinutes)||input.featureMinutes<15||input.featureMinutes>180||input.featureMinutes%15!==0)return null;
 const people=[];for(const name of input.people){if(typeof name!=='string'||name!==name.trim()||name.length<2||name.length>80||/[\u0000-\u001f\u007f<>]/u.test(name)||people.some(x=>x.normalize('NFKC')===name.normalize('NFKC')))return null;people.push(name);}
 const windows={};for(const k of TV_CHANNELS){const w=input.windows[k];if(typeof w?.enabled!=='boolean'||!hm(w.start)||!hm(w.end))return null;windows[k]={enabled:w.enabled,start:w.start,end:w.end};}
 const minutes={};for(const k of TV_PROGRAMS){const n=input.minutes[k];if(!Number.isSafeInteger(n)||n<1||n>60)return null;minutes[k]=n;}
 if(Object.values(minutes).reduce((a,b)=>a+b,0)>120)return null;
 const poll=input.poll===undefined?{...DEFAULT_TV_POLL}:validateTvPoll(input.poll);if(!poll)return null;
 return {windows,minutes,featureMinutes:input.featureMinutes,people,poll};
}
export function tvWindowOpen(window,now){
 if(!window?.enabled)return false;const day=Math.floor((now+32400000)/60000)%1440;
 const n=s=>Number(s.slice(0,2))*60+Number(s.slice(3));const a=n(window.start),b=n(window.end);
 return a===b|| (a<b?day>=a&&day<b:day>=a||day<b);
}
export async function readTvAdminConfig(env){
 if(!enabled(env))return null;
 const db=env.KICK_GIFT_DB;await db.prepare(configTable).run();
 const row=await db.prepare('SELECT revision,payload FROM web_tv_admin_config_v1 WHERE slot=1').first();
 if(!row)return {revision:0,config:tvDefaultConfig(env)};
 const config=validateTvConfig(JSON.parse(row.payload));if(!config||!Number.isSafeInteger(row.revision)||row.revision<1)throw Error('invalid stored configuration');
 return {revision:row.revision,config};
}
export async function tvAdminEnv(env){
 const saved=await readTvAdminConfig(env);
 if(!saved||saved.revision===0)return env;
 const c=saved.config;
 return {...env,WEB_TV_FEATURE_PEOPLE:JSON.stringify(c.people),WEB_TV_FEATURE_ROTATION_MINUTES:String(c.featureMinutes),TV_ADMIN_WINDOWS:c.windows,TV_ADMIN_PROGRAM_MINUTES:c.minutes,TV_ADMIN_POLL:c.poll};
}
export function tvChannelAllowed(env,channel,now=Date.now()){return !env.TV_ADMIN_WINDOWS||tvWindowOpen(env.TV_ADMIN_WINDOWS[channel],now);}
async function authorized(req,token){
 const h=req.headers.get('authorization')||'';if(!h.startsWith('Bearer ')||h.length>160)return false;
 const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
 const a=await hash(h.slice(7)),b=await hash(token);let diff=0;for(let i=0;i<32;i++)diff|=a[i]^b[i];return diff===0;
}
async function readBody(req,max){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||'')||!req.body)throw Error('json');
 const reader=req.body.getReader(),dec=new TextDecoder();let n=0,s='';try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max)throw Error('size');s+=dec.decode(value,{stream:true});}return JSON.parse(s+dec.decode());}finally{await reader.cancel().catch(()=>{});}
}
export const tvMetricDay=now=>Math.floor((now+32400000)/86400000);
const metricProgram=(channel,program)=>channel==='web'&&TV_PROGRAMS.includes(program)?program:'channel';
async function metricActor(token,day,session){
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(token),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode('tv-metric|'+day+'|'+session))),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function tvHeartbeatRoute(req,env,clock=Date.now){
 if(req.method!=='POST')return json({status:'method-not-allowed'},405);
 if(!enabled(env)||env.WEB_TV_METRICS_ENABLED!=='1')return json({status:'disabled'},404);
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({status:'forbidden'},403);
 let x;try{x=await readBody(req,512);}catch{return json({status:'invalid'},400);}
 if(!TV_VIEW_CHANNELS.includes(x?.channel)||typeof x.session!=='string'||!/^[a-f0-9]{32}$/.test(x.session))return json({status:'invalid'},400);
 try{const now=clock(),day=tvMetricDay(now),db=env.KICK_GIFT_DB,actor=await metricActor(env.WEB_TV_ADMIN_TOKEN,day,x.session);
 await db.prepare(metricsTable).run();
 await db.prepare('INSERT INTO web_tv_view_metrics_v1(day,channel,program,actor,last_seen) VALUES(?,?,?,?,?) ON CONFLICT(day,channel,program,actor) DO UPDATE SET last_seen=excluded.last_seen WHERE last_seen<=excluded.last_seen-30000').bind(day,x.channel,metricProgram(x.channel,x.program),actor,now).run();
 return json({status:'accepted'});}catch{return json({status:'unavailable'},503);}
}
export async function tvAdminRoute(req,env,clock=Date.now){
 if(!enabled(env))return json({status:'disabled'},404);
 if(!['GET','POST'].includes(req.method))return json({status:'method-not-allowed'},405);
 if(!await authorized(req,env.WEB_TV_ADMIN_TOKEN))return json({status:'unauthorized'},401);
 const db=env.KICK_GIFT_DB;
 try{const saved=await readTvAdminConfig(env),now=clock();
 if(req.method==='POST'){
  if(req.headers.get('origin')!==new URL(req.url).origin)return json({status:'forbidden'},403);
  let input;try{input=await readBody(req,8192);}catch{return json({status:'invalid'},400);}
  const config=validateTvConfig(input?.config);if(!config||!Number.isSafeInteger(input?.revision)||input.revision<0)return json({status:'invalid'},400);
  if(input.revision!==saved.revision)return json({status:'conflict'},409);
  const r=await db.prepare('INSERT INTO web_tv_admin_config_v1(slot,revision,payload) VALUES(1,1,?) ON CONFLICT(slot) DO UPDATE SET revision=revision+1,payload=excluded.payload WHERE revision=?').bind(JSON.stringify(config),input.revision).run();
  return r.meta?.changes===1?json({status:'saved',revision:input.revision+1,config}):json({status:'conflict'},409);
 }
 let metrics=null;
 if(env.WEB_TV_METRICS_ENABLED==='1'){
  await db.prepare(metricsTable).run();const day=tvMetricDay(now);
  await db.prepare('DELETE FROM web_tv_view_metrics_v1 WHERE day<?').bind(day-7).run();
  const rows=await db.prepare('SELECT channel,COUNT(DISTINCT actor) AS sessions,COUNT(DISTINCT CASE WHEN last_seen>=? THEN actor END) AS active FROM web_tv_view_metrics_v1 WHERE day=? GROUP BY channel').bind(now-90000,day).all();
  const programs=await db.prepare('SELECT program,COUNT(DISTINCT actor) AS sessions,COUNT(DISTINCT CASE WHEN last_seen>=? THEN actor END) AS active FROM web_tv_view_metrics_v1 WHERE day=? AND channel=? GROUP BY program').bind(now-90000,day,'web').all();
  // Distinct across channels: switching channels must not inflate the site total.
  const total=await db.prepare('SELECT COUNT(DISTINCT actor) AS sessions,COUNT(DISTINCT CASE WHEN last_seen>=? THEN actor END) AS active FROM web_tv_view_metrics_v1 WHERE day=?').bind(now-90000,day).first();
  const history=await db.prepare('SELECT day,COUNT(DISTINCT actor) AS sessions FROM web_tv_view_metrics_v1 WHERE day>=? AND day<=? GROUP BY day ORDER BY day').bind(day-6,day).all();
  const channelHistory=await db.prepare('SELECT day,channel,COUNT(DISTINCT actor) AS sessions FROM web_tv_view_metrics_v1 WHERE day>=? AND day<=? GROUP BY day,channel ORDER BY day,channel').bind(day-6,day).all();
  metrics={source:'anonymous-visible-screen-heartbeat',day,total:total?.sessions>0?total:null,channels:rows.results||[],programs:programs.results||[],history:history.results||[],channelHistory:channelHistory.results||[]};
 }
 return json({status:'ok',serverNow:now,...saved,metrics,channels:TV_CHANNELS.map(channel=>({channel,scheduled:tvWindowOpen(saved.config.windows[channel],now),configured:({web:env.WEB_TV_ENABLED,obs:env.INDEPENDENT_TV_ENABLED,'live-cruise':env.LIVE_CRUISE_ENABLED,'video-cruise':env.WEB_TV_SHARED_CRUISE_ENABLED,feature:env.WEB_TV_SHARED_FEATURE_ENABLED})[channel]==='1'})).concat([{channel:'ranking-live',configured:true,scheduled:null,mode:'on-demand'},{channel:'nico-official',configured:true,scheduled:null,mode:'on-demand'}])});
 }catch{return json({status:'unavailable'},503);}
}
