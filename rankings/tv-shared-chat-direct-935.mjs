// Review-only, home-owned transport. No Cloudflare request per poll, no new DB,
// no public route registration. Trusted dependencies are supplied by the sole
// committed home writer. The old time-limited edge route remains unchanged.
import { sharedRoom763, verifiedProgramRoom770 } from './tv-shared-chat-home-edge-770.mjs';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
const HOME='https://kane-nao.tail7d733c.ts.net', WEB='https://kanachin-app-collection.kanenao0224.workers.dev';
const ROOT='/api/tv-shared-direct-v1/', TTL=30*60*1000, DAY=86400000;
const id=v=>typeof v==='string'&&/^[0-9a-f]{32}$/.test(v), hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const mac=(key,domain,data)=>createHmac('sha256',key).update('tv-shared-direct-935|'+domain+'|'+data).digest('hex');
const equal=(a,b)=>hex(a)&&hex(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
const clean=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,80):'';
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
function target(d,now){
 if(!d||!['nico','kick'].includes(d.platform)||typeof d.id!=='string')return null;
 const p=d.platform, id=d.id;
 if(p==='nico'?!/^[uc][1-9]\d{0,14}$/.test(id):!(/^[a-z0-9_-]{1,40}$/.test(id)&&!['events','browse','categories','login','signup','settings','search','dashboard','privacy','terms','about','following','videos','clips','api'].includes(id)))return null;
 if(exact(d,['platform','id']))return {p,id};
 const keys=p==='kick'?['platform','id','program','start','uid']:['platform','id','program','start'];
 if(!exact(d,keys)||!Number.isSafeInteger(d.start)||d.start<=0||d.start>now||typeof d.program!=='string'||(p==='kick'?(d.program!==id||typeof d.uid!=='string'||!/^[1-9]\d{0,14}$/.test(d.uid)):!/^lv\d{5,15}$/.test(d.program)))return null;
 return {p,id,program:d.program,start:d.start,...(p==='kick'?{uid:d.uid}:{})};
}
const validRoom=r=>typeof r==='string'&&/^(?:nico:[uc][1-9]\d{0,14}|kick:[a-z0-9_-]{1,40}:[1-9]\d{0,14})$/.test(r);
// The collector's official ranking API is distinct from the public channel
// lookup. Accept its exact live-only projection without relabeling its source.
export function directFixedRoom935(t,d,now){
 if(!t||!d)return null;
 const known=t.p==='kick'?'自宅サーバー / Kick公式API':'自宅サーバー / ニコニコ生放送・公式直接取得';
 if(d.source!==known)return sharedRoom763(t,d,now);
 if(d.p!==t.p||d.id!==t.id||d.status!=='live'||!Number.isSafeInteger(d.checkedAt)||d.checkedAt>now+1000||now-d.checkedAt>60000||!Array.isArray(d.rows)||!d.rows.length||d.rows.length>20)return null;
 if(t.p==='kick')return d.rows.length===1&&/^[1-9]\d{0,14}$/.test(d.uid||'')&&d.rows[0].id===t.id&&d.rows[0].kickOfficialId===d.uid&&d.rows[0].live===true?'kick:'+t.id+':'+d.uid:null;
 if(t.p!=='nico'||! /^[uc][1-9]\d{0,14}$/.test(t.id)||d.rows.some(r=>!/^lv\d{5,15}$/.test(r.id||'')||r.live!==true||(t.id[0]==='u'?(r.providerKind!=='user'||'u'+r.userId!==t.id||r.channelId):(!['channel','official'].includes(r.providerKind)||r.channelId!=='ch'+t.id.slice(1)||r.userId))))return null;
 return 'nico:'+t.id;
}
function result(origin,d,status=200,extra={}){return new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store, private','x-content-type-options':'nosniff','referrer-policy':'no-referrer',...(origin?{'access-control-allow-origin':origin,'vary':'Origin'}:{}),...extra}});}
async function payload(r){
 if(!/^application\/json(?:;|$)/i.test(r.headers.get('content-type')||'')||!r.body||Number(r.headers.get('content-length')||0)>2048)return null;
 const reader=r.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let n=0,s='';
 try{for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>2048){await reader.cancel();return null;}s+=decoder.decode(value,{stream:true});}s+=decoder.decode();return JSON.parse(s);}catch{return null;}finally{reader.releaseLock();}
}
function issueActor(key,id,now){const raw=id+'.'+(now+DAY);return raw+'.'+mac(key,'browser-actor',raw);}
function verifyActor(key,value,now){const m=typeof value==='string'&&/^([0-9a-f]{32})\.(\d{13})\.([0-9a-f]{64})$/.exec(value);return m&&Number(m[2])>now&&Number(m[2])<=now+DAY&&equal(m[3],mac(key,'browser-actor',m[1]+'.'+m[2]))?m[1]:null;}
function issue(key,actor,room,t,now){
 const record={actor,room,t,exp:now+TTL},raw=Buffer.from(JSON.stringify(record)).toString('base64url');
 return {ticket:raw+'.'+mac(key,'ticket',raw),expiresAt:record.exp};
}
function verify(key,v,now,renew=false){
 if(typeof v!=='string'||v.length>1024||! /^[A-Za-z0-9_-]+\.[0-9a-f]{64}$/.test(v))return null;
 const [raw,sig]=v.split('.');if(!equal(sig,mac(key,'ticket',raw)))return null;
 try{const d=JSON.parse(Buffer.from(raw,'base64url'));return exact(d,['actor','room','t','exp'])&&id(d.actor)&&validRoom(d.room)&&Number.isSafeInteger(d.exp)&&d.exp>now-(renew?DAY:0)&&d.exp<=now+TTL?d:null;}catch{return null;}
}
function rows(d,now){
 if(d?.status!=='ok'||!Array.isArray(d.rows)||d.rows.length>60||d.rows.some(r=>!id(r?.id)||!Number.isSafeInteger(r.at)||r.at>now+60000||!/^視聴者 [0-9a-f]{8}$/.test(r.alias||'')||!r.body||clean(r.body)!==r.body))return null;
 return d.rows.filter(r=>r.at>now-DAY).map(({id,at,alias,body})=>({id,at,alias,body}));
}
// The public adapter MUST derive network IP from trusted local ingress;
// arbitrary forwarded headers, incoming cookies and client-supplied network
// identifiers are never consumed here. No trustworthy ingress = no writes.
// Proof callbacks must read authoritative *home* cached official identity/state,
// not a user value or a Cloudflare URL. Relay must invoke the existing signed
// local dedicated store; do not instantiate another SQLite writer.
export function createDirectShared935({secret,enabled=()=>false,committed=()=>false,proof,programProof,relay,network,clock=Date.now,origin=HOME,webOrigin=WEB}={}){
 let window=-1,total=0,sessions=0,busy=0;
 const validConfig=()=>hex(secret)&&typeof proof==='function'&&typeof programProof==='function'&&typeof relay==='function'&&typeof network==='function';
 async function confirmed(t,now){try{return t.program?verifiedProgramRoom770(t,await programProof(t),now):directFixedRoom935(t,await proof(t),now);}catch{return null;}}
 const limited=(o)=>result(o,{status:'rate-limited'},429,{'retry-after':'30'});
 return async function request(r){
  const u=new URL(r.url),op=u.pathname.slice(ROOT.length),o=r.headers.get('origin'),allowed=o===origin||o===webOrigin;
  if(u.origin!==origin||u.search||!u.pathname.startsWith(ROOT)||!['session','read','post','report'].includes(op)||!allowed)return result(null,{status:'denied'},403);
  if(!validConfig()||enabled()!==true||committed()!==true)return result(o,{status:'paused'},503);
  if(r.method==='OPTIONS'){
   if(r.headers.get('access-control-request-method')!=='POST')return result(o,{status:'denied'},403);
   return new Response(null,{status:204,headers:{'access-control-allow-origin':o,'access-control-allow-methods':'POST','access-control-allow-headers':'content-type, x-tv-chat-ticket, x-tv-chat-actor','access-control-max-age':'600','vary':'Origin, Access-Control-Request-Method, Access-Control-Request-Headers','cache-control':'no-store'}});
  }
  if(r.method!=='POST')return result(o,{status:'denied'},405);
  const now=clock();if(!Number.isSafeInteger(now))return result(o,{status:'unavailable'},503);
  const w=Math.floor(now/10000);if(w!==window){window=w;total=0;sessions=0;}if(busy>=8||total>=100||(op==='session'&&sessions>=15))return limited(o);total++;if(op==='session')sessions++;busy++;
  try{
   const d=await payload(r);if(!d)return result(o,{status:'invalid'},400);
   const ticket=r.headers.get('x-tv-chat-ticket');
   if(op==='session'){
    const t=target(d,now);if(!t)return result(o,{status:'invalid'},400);
    const old=ticket?verify(secret,ticket,now,true):null,browser=verifyActor(secret,r.headers.get('x-tv-chat-actor'),now);
    if(ticket&&!old||old&&browser&&old.actor!==browser)return result(o,{status:'expired'},401);
    const room=await confirmed(t,now);if(!validRoom(room)||old&&(old.room!==room||JSON.stringify(old.t)!==JSON.stringify(t)))return result(o,{status:'identity-unconfirmed'},409);
    const h=await relay('health',{});if(h?.status!=='ok'||h.schema!==1||h.storage!=='dedicated-home-sqlite'||h.moderation!==true||!committed()||!enabled())return result(o,{status:'unavailable'},503);
    const id=old?.actor||browser||randomBytes(16).toString('hex');return result(o,{status:'ok',actorToken:issueActor(secret,id,now),...issue(secret,id,room,t,now)});
   }
   const s=verify(secret,ticket,now);if(!s)return result(o,{status:'expired'},401);
   if(s.t.program&&await confirmed(s.t,now)!==s.room)return result(o,{status:'identity-unconfirmed'},409);
   if(!committed()||!enabled())return result(o,{status:'paused'},503);
   const actor=mac(secret,'actor',s.actor),room=s.room;
   let out;
   if(op==='read'){if(!exact(d,[]))return result(o,{status:'invalid'},400);out=await relay('read',{room,actor});}
   else{
    const ip=await network(r);if(typeof ip!=='string'||!isIP(ip))return result(o,{status:'unavailable'},503);
    const net=mac(secret,'network',Math.floor(now/3600000)+'|'+ip);
    if(op==='post'){
     const body=exact(d,['text'])&&clean(d.text);if(!body)return result(o,{status:'invalid'},400);
     out=await relay('post',{room,actor,net,alias:'視聴者 '+mac(secret,'alias',room+'|'+s.actor).slice(0,8),body});
    }else{
     if(!exact(d,['id','reason'])||!id(d.id)||!['spam','abuse','privacy','other'].includes(d.reason))return result(o,{status:'invalid'},400);
     out=await relay('report',{room,actor,net,id:d.id,reason:d.reason});
    }
   }
   if(out?.status==='rate-limited')return limited(o);
   if(op==='report')return result(o,{status:out?.status==='ok'?'ok':out?.status==='not-accepted'?'not-accepted':'unavailable'},out?.status==='ok'?200:out?.status==='not-accepted'?409:503);
   const data=rows(out,now);return data?result(o,{status:'ok',rows:data}):result(o,{status:'unavailable'},503);
  }catch{return result(o,{status:'unavailable'},503);}finally{busy--;}
 };
}
