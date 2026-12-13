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
export function tvPagePolicy(env){
 const origin=env.INDEPENDENT_TV_ENABLED==='1'?tvMediaOrigin(env.INDEPENDENT_TV_MEDIA_ORIGIN):null;
 return "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; frame-src "+(origin||"'none'");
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
export async function independentTvRoute(request,env,clock=Date.now){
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
