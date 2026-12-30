// Ephemeral page presence only; one bounded object, no durable writes or user identifiers.
import {watchStandaloneTarget721} from './watch-721.mjs';
import {watchCreatorTarget741} from './watch-creator-741.mjs';
const TTL=135000,REFRESH=60000,MAX_TOKENS=2400,MAX_PAGES=240,MAX_PER_MINUTE=300,MAX_PER_DAY=20000;
const tokenOk=t=>typeof t==='string'&&/^[a-f0-9]{32}$/.test(t);
const reply=(d,status=200)=>Response.json(d,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
const unavailable=(status=503)=>reply({status:'unavailable',refreshMs:120000},status);
export function watchPresenceKey786(url){
 const path=url.pathname;if(path==='/KANACHINTV/kick-walking-2026'||path==='/KANACHINTV/kick-walking-2026/')return 'event|walking-2026';
 if(path==='/KANACHINTV/multi'||path==='/KANACHINTV/multi/')return 'multi';
 const fixed=watchCreatorTarget741(path);if(fixed)return 'creator|'+fixed.p+'|'+fixed.id;
 if(path!=='/KANACHINTV')return null;
 const t=watchStandaloneTarget721(url.search);if(t.invalid)return null;
 return t.id?'program|'+t.p+'|'+t.id:'home';
}
const keyOk=k=>typeof k==='string'&&(k==='home'||k==='multi'||k==='event|walking-2026'||/^creator\|(?:nico\|[uc][1-9]\d{0,14}|kick\|[a-z0-9_-]{1,40})$/.test(k)||/^program\|(?:nico\|lv\d{5,15}|kick\|[a-z0-9_-]{1,40})$/.test(k));
const validMessage=d=>d&&typeof d==='object'&&!Array.isArray(d)&&Object.keys(d).length===3&&tokenOk(d.token)&&Number.isSafeInteger(d.seq)&&d.seq>0&&d.seq<=1000000000&&['beat','leave'].includes(d.op);
async function boundedJson(request){const len=request.headers.get('content-length');if(len!==null&&(!/^\d+$/.test(len)||Number(len)>256))return null;if(!request.body)return null;let size=0;const reader=request.body.getReader(),decoder=new TextDecoder();let raw='';try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>256){await reader.cancel();return null;}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();return JSON.parse(raw);}catch{return null;}finally{reader.releaseLock();}}
export function createWatchPresence786(clock=Date.now){
 const tokens=new Map(),counts=new Map();let minute=-1,day=-1,used=0,dailyUsed=0,prunedAt=0,overloadUntil=0;
 const dec=k=>{if(!k)return;const n=(counts.get(k)||0)-1;if(n<=0)counts.delete(k);else counts.set(k,n);};
 const prune=now=>{for(const [token,t] of tokens)if(t.expires<=now){dec(t.key);tokens.delete(token);}prunedAt=now;};
 function update(key,d){
  if(!keyOk(key)||!validMessage(d))return reply({status:'invalid'},400);
  const now=clock(),m=Math.floor(now/60000),d0=Math.floor(now/86400000);if(m!==minute){minute=m;used=0;}if(d0!==day){day=d0;dailyUsed=0;}
  if(++used>MAX_PER_MINUTE||++dailyUsed>MAX_PER_DAY){overloadUntil=Math.max(overloadUntil,now+TTL);return unavailable(429);}
  if(now-prunedAt>=1000||now<prunedAt)prune(now);
  const old=tokens.get(d.token);
  if(old&&old.seq>=d.seq)return d.op==='leave'?reply({status:'ok',refreshMs:REFRESH}):unavailable(409);
  if(!old&&tokens.size>=MAX_TOKENS){overloadUntil=Math.max(overloadUntil,now+TTL);return unavailable(429);}
  if(d.op==='leave'){dec(old?.key);tokens.set(d.token,{key:null,seq:d.seq,at:now,expires:now+TTL});return reply({status:'ok',refreshMs:REFRESH});}
  if(old?.key===key&&now-old.at<10000){old.seq=d.seq;return now<overloadUntil?unavailable(429):reply({status:'ok',count:counts.get(key)||1,checkedAt:now,refreshMs:REFRESH});}
  if(old?.key!==key){if(!counts.has(key)&&counts.size>=MAX_PAGES){overloadUntil=Math.max(overloadUntil,now+TTL);return unavailable(429);}dec(old?.key);counts.set(key,(counts.get(key)||0)+1);}
  tokens.set(d.token,{key,seq:d.seq,at:now,expires:now+TTL});
  return now<overloadUntil?unavailable(429):reply({status:'ok',count:counts.get(key),checkedAt:now,refreshMs:REFRESH});
 }
 return {update};
}
// Best-effort per-isolate rejection before the shared DO. No persistent quota counters.
let edgeMinute786=-1,edgeUsed786=0;
export async function watchPresenceRoute786(request,ctx){
 if(request.method!=='POST')return reply({status:'invalid'},405);
 const url=new URL(request.url),origin=request.headers.get('origin'),referer=request.headers.get('referer'),site=request.headers.get('sec-fetch-site');
 if(url.search||origin!==url.origin||site&&site!=='same-origin'||!referer||referer.length>500||!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return reply({status:'invalid'},403);
 let key;try{const r=new URL(referer);if(r.origin!==url.origin||r.username||r.password)return reply({status:'invalid'},403);key=watchPresenceKey786(r);}catch{return reply({status:'invalid'},400);}
 if(!key)return reply({status:'invalid'},400);
 const data=await boundedJson(request);if(!validMessage(data))return reply({status:'invalid'},400);
 const minute=Math.floor(Date.now()/60000);if(minute!==edgeMinute786){edgeMinute786=minute;edgeUsed786=0;}if(++edgeUsed786>200)return unavailable(429);
 try{const ns=ctx?.exports?.RankingLiveHub;if(!ns)return unavailable();return await ns.get(ns.idFromName('kanachintv-presence-786')).fetch('https://internal/watch-presence-786',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key,data})});}catch{return unavailable();}
}
export async function watchPresenceInternal786(request,model){
 if(request.method!=='POST')return reply({status:'invalid'},405);
 const d=await boundedJson(request);return model.update(d?.key,d?.data);
}
// This independent script does not access playback, official stats or chat.
// A hidden tab is deliberately not counted. Random tokens live only in JS memory.
const browserScript=String.raw`
(()=>{'use strict';
 const wrap=document.createElement('div');wrap.id='watchPresence786';wrap.setAttribute('role','status');wrap.style.cssText='display:inline-flex;flex-wrap:wrap;gap:4px 8px;align-items:center;box-sizing:border-box;max-width:100%;margin:3px 0;padding:5px 9px;background:#eef6fb;border:1px solid #9bbac9;border-radius:7px;color:#18354b;font:600 13px/1.45 system-ui,sans-serif;overflow-wrap:anywhere';
 const value=document.createElement('span'),note=document.createElement('small');note.textContent='このサイト内・表示中のタブ数（約60秒更新、公式の視聴者数とは別）';note.style.cssText='font-weight:400;font-size:11px;color:#395363';
 value.textContent='● このページの閲覧：確認中';wrap.append(value,note);const host=document.querySelector('header')||document.querySelector('main')||document.body;host.append(wrap);
 let token;try{token=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');}catch{value.textContent='このページの閲覧：未取得';return;}
 let seq=0,timer=null,controller=null,active=false,epoch=0,where='';
 const offair=()=>location.pathname==='/KANACHINTV'&&!!document.querySelector('#watchProgramUnavailable774:not([hidden])');
 const eligible=()=>!document.hidden&&!offair();
 const stop=(leave=true)=>{
  ++epoch;clearTimeout(timer);timer=null;controller?.abort();controller=null;
  if(leave&&active){active=false;const data=JSON.stringify({token,seq:++seq,op:'leave'});try{void fetch('/api/watch-presence',{method:'POST',headers:{'content-type':'application/json'},body:data,keepalive:true,credentials:'same-origin',cache:'no-store'}).catch(()=>{});}catch{}}
 };
 const text=s=>{if(value.textContent!==s)value.textContent=s;};
 async function beat(){
  if(!eligible()){stop();text(offair()?'このページの閲覧：放送休止中のため集計対象外':'このページの閲覧：表示停止中');return;}
  if(controller)return;clearTimeout(timer);const gen=++epoch,c=new AbortController();controller=c;where=location.href;active=true;let delay=60000;
  try{const r=await fetch('/api/watch-presence',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token,seq:++seq,op:'beat'}),cache:'no-store',credentials:'same-origin',signal:AbortSignal.any([c.signal,AbortSignal.timeout(8000)])}),d=await r.json();if(gen!==epoch||c.signal.aborted||!eligible()||location.href!==where)return;
   if(r.ok&&d?.status==='ok'&&Number.isSafeInteger(d.count)&&d.count>0&&d.count<=2400&&Number.isSafeInteger(d.checkedAt)&&d.checkedAt>0){text('● このページの閲覧：'+d.count.toLocaleString('ja-JP')+' タブ');}else{delay=120000;text('このページの閲覧：未取得');}
  }catch{if(gen===epoch&&!c.signal.aborted){delay=120000;text('このページの閲覧：未取得');}}
  finally{if(gen===epoch){controller=null;if(eligible())timer=setTimeout(beat,delay+Math.floor(Math.random()*5001));}}
 }
 function changed(){if(!eligible()){stop();text(offair()?'このページの閲覧：放送休止中のため集計対象外':'このページの閲覧：表示停止中');return;}if(!active||where!==location.href){stop();text('● このページの閲覧：確認中');void beat();}}
 document.addEventListener('visibilitychange',()=>{if(!eligible())changed();else{stop(false);text('● このページの閲覧：確認中');void beat();}});
 window.addEventListener('pagehide',()=>stop());window.addEventListener('pageshow',e=>{if(e.persisted){stop(false);void beat();}});
 window.addEventListener('popstate',changed);window.addEventListener('kanachintv-presence-pagechange',changed);
 const root=document.querySelector('.wrap');if(root)new MutationObserver(changed).observe(root,{childList:true});
 void beat();
})();
`;
export function watchPresenceHtml786(html){if(typeof html!=='string'||!html.endsWith('</body></html>'))return html;return html.slice(0,-14)+'<script>'+browserScript+'</script></body></html>';}
