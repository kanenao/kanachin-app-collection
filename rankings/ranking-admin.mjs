// Ranking audience analytics: separate from stream viewer counts and TV analytics.
const table='CREATE TABLE IF NOT EXISTS ranking_audience_v1 (day INTEGER NOT NULL, actor TEXT NOT NULL, surface TEXT NOT NULL, view TEXT NOT NULL, last_seen INTEGER NOT NULL, PRIMARY KEY(day,actor,surface,view))';
const index='CREATE INDEX IF NOT EXISTS ranking_audience_day_seen_v1 ON ranking_audience_v1(day,last_seen)';
const surfaces=['legacy','next'],views=['all','nico','kick','events','unknown'];
const tokenOk=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{32,128}$/.test(s);
export const rankingAudienceEnabled=env=>env.RANKING_ADMIN_ENABLED==='1'&&env.RANKING_AUDIENCE_ENABLED==='1'&&tokenOk(env.RANKING_ADMIN_TOKEN)&&!!env.KICK_GIFT_DB;
const enabled=env=>env.RANKING_ADMIN_ENABLED==='1'&&tokenOk(env.RANKING_ADMIN_TOKEN)&&!!env.KICK_GIFT_DB;
export const rankingDay=now=>Math.floor((now+32400000)/86400000);
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
async function auth(req,secret){
 const h=req.headers.get('authorization')||'';if(!h.startsWith('Bearer ')||h.length>160)return false;
 const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
 const a=await hash(h.slice(7)),b=await hash(secret);let diff=0;for(let i=0;i<32;i++)diff|=a[i]^b[i];return diff===0;
}
async function body(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||'')||!req.body)throw Error('json');
 const reader=req.body.getReader(),dec=new TextDecoder();let n=0,s='';try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>512)throw Error('size');s+=dec.decode(value,{stream:true});}return JSON.parse(s+dec.decode());}finally{await reader.cancel().catch(()=>{});}
}
async function actor(secret,day,session){
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode('ranking-audience|'+day+'|'+session))),b=>b.toString(16).padStart(2,'0')).join('');
}
export function validateRankingHeartbeat(x){
 return x&&typeof x.session==='string'&&/^[a-f0-9]{32}$/.test(x.session)&&surfaces.includes(x.surface)&&views.includes(x.view)?{session:x.session,surface:x.surface,view:x.view}:null;
}
export async function rankingHeartbeatRoute(req,env,clock=Date.now){
 if(req.method!=='POST')return json({status:'method-not-allowed'},405);
 if(!rankingAudienceEnabled(env))return json({status:'disabled'},404);
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({status:'forbidden'},403);
 let x;try{x=validateRankingHeartbeat(await body(req));}catch{}if(!x)return json({status:'invalid'},400);
 try{const now=clock(),day=rankingDay(now),db=env.KICK_GIFT_DB,id=await actor(env.RANKING_ADMIN_TOKEN,day,x.session);
 await db.prepare(table).run();
 await db.prepare('INSERT INTO ranking_audience_v1(day,actor,surface,view,last_seen) VALUES(?,?,?,?,?) ON CONFLICT(day,actor,surface,view) DO UPDATE SET last_seen=excluded.last_seen WHERE last_seen<=excluded.last_seen-45000').bind(day,id,x.surface,x.view,now).run();
 return json({status:'accepted'});}catch{return json({status:'unavailable'},503);}
}
export function rankingSourceSummary(payload,now){
 const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000?n:null;
 return ['nico','kick'].map(platform=>{const f=payload?.frames?.[platform];const at=Date.parse(f?.fetchedAt);const valid=Number.isFinite(at)&&at<=now+30000;
 return {platform,status:f?.status==='ok'?'ok':'unavailable',entries:Array.isArray(f?.entries)&&f.entries.length<=200?count(f.entries.length):null,ageSeconds:valid?Math.max(0,Math.floor((now-at)/1000)):null,stale:typeof f?.stale==='boolean'?f.stale:null,home:f?.home===true};});
}
// This summary reuses the existing shared ranking snapshot; no new external fetch.
export function rankingOperations313(payload,now){
 if(payload?.status!=='ok')return null;
 const info=payload.serverInfo||{},m=info.monitor||{},l=m.load,validTime=t=>Number.isSafeInteger(t)&&t>0&&t<=now+5000;
 const percent=n=>Number.isInteger(n)&&n>=0&&n<=100?n:null;
 const version=v=>typeof v==='string'&&/^hybrid-v\d+\.\d+\.\d+$/.test(v)?v.slice(8):null;
 return {version:version(info.version||payload.serverVersion),archiveReady:info.archiveReady===true,archiveMigrationComplete:info.archiveMigrationComplete===true,
 load:validTime(l?.at)&&now-l.at<=90000?{at:l.at,cpu:percent(l.cpu),memory:percent(l.memory)}:null,
 history:(Array.isArray(m.history)?m.history:[]).slice(0,40).filter(r=>validTime(r?.at)&&validTime(r.fetchedAt)&&['nico','kick'].includes(r.platform)&&['ok','stale'].includes(r.status)&&Number.isInteger(r.count)&&r.count>=0&&r.count<=(r.platform==='nico'?100:50)&&version(r.version)).map(r=>({platform:r.platform,at:r.at,fetchedAt:r.fetchedAt,count:r.count,status:r.status,version:version(r.version)}))};
}
export async function rankingAdminRoute(req,env,{clock=Date.now,readSource=async()=>null,authorize=null}={}){
 if(req.method!=='GET')return json({status:'method-not-allowed'},405);
 if(!enabled(env))return json({status:'disabled'},404);
 if(!(authorize?await authorize(req):await auth(req,env.RANKING_ADMIN_TOKEN)))return json({status:'unauthorized'},401);
 const now=clock(),day=rankingDay(now);let source=null,operations=null;
 try{const payload=await readSource();source=rankingSourceSummary(payload,now);operations=rankingOperations313(payload,now);}catch{}
 let metrics=null,metricsStatus=rankingAudienceEnabled(env)?'unavailable':'disabled';
 if(rankingAudienceEnabled(env))try{const db=env.KICK_GIFT_DB;await db.prepare(table).run();await db.prepare(index).run();
 await db.prepare('DELETE FROM ranking_audience_v1 WHERE day<?').bind(day-29).run();
 const total=await db.prepare('SELECT COUNT(DISTINCT actor) AS visitors FROM ranking_audience_v1 WHERE day=?').bind(day).first();
 // At midnight the prior day's pseudonyms are different; report current-day active only.
 const active=await db.prepare('SELECT COUNT(DISTINCT actor) AS active FROM ranking_audience_v1 WHERE day=? AND last_seen>=?').bind(day,now-120000).first();
 const groups=await db.prepare('SELECT surface,view,COUNT(DISTINCT actor) AS visitors,COUNT(DISTINCT CASE WHEN last_seen>=? THEN actor END) AS active FROM ranking_audience_v1 WHERE day=? GROUP BY surface,view').bind(now-120000,day).all();
 const byView=await db.prepare('SELECT view,COUNT(DISTINCT actor) AS visitors,COUNT(DISTINCT CASE WHEN last_seen>=? THEN actor END) AS active FROM ranking_audience_v1 WHERE day=? GROUP BY view').bind(now-120000,day).all();
 const bySurface=await db.prepare('SELECT surface,COUNT(DISTINCT actor) AS visitors,COUNT(DISTINCT CASE WHEN last_seen>=? THEN actor END) AS active FROM ranking_audience_v1 WHERE day=? GROUP BY surface').bind(now-120000,day).all();
 const history=await db.prepare('SELECT day,COUNT(DISTINCT actor) AS visitors FROM ranking_audience_v1 WHERE day>=? AND day<=? GROUP BY day ORDER BY day').bind(day-29,day).all();
 metrics={day,visitors:total?.visitors??null,active:active?.active??null,groups:groups.results||[],views:byView.results||[],surfaces:bySurface.results||[],history:history.results||[]};metricsStatus='ok';
 }catch{}
 return json({status:'ok',serverNow:now,metricsStatus,metrics,source,operations});
}
// Insert only on opt-in ranking pages; parent shell is counted, embedded children are not.
export function rankingAudienceHtml(html,env,surface){
 if(!rankingAudienceEnabled(env)||!surfaces.includes(surface))return html;
 const script=`<script>(()=>{if(window.top!==window)return;const surface=${JSON.stringify(surface)},key='kanachin-ranking-browser-v1';let session,enabled=true,busy=false,last='',at=0;
 try{session=localStorage.getItem(key);if(!/^[a-f0-9]{32}$/.test(session||'')){session=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem(key,session);}}catch{return;}
 function view(){let v;try{if(surface==='next')v=document.body.dataset.platform;else v=localStorage.getItem('kanachin-ranking-view')||new URLSearchParams(location.search).get('rankView');}catch{}if(v==='niconico')v='nico';return ['all','nico','kick','events'].includes(v)?v:'unknown';}
 async function ping(){if(!enabled||busy||document.hidden)return;const v=view(),now=Date.now();if(v===last&&now-at<60000)return;last=v;at=now;busy=true;try{const r=await fetch('/api/ranking-audience',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({session,surface,view:v}),cache:'no-store',signal:AbortSignal.timeout(5000)});if(r.status===404)enabled=false;}catch{}finally{busy=false;}}
 setInterval(ping,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)ping();});ping();})();</script>`;
 return html.replace('</body>',script+'</body>');
}
