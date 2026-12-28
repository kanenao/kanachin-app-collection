'use strict';
// Only call after the existing Kick webhook signature, subscription and receipt
// deduplication checks. No body, raw account ID, or keyed comparison token is
// persisted or returned. Keys are generated per process and expire in RAM.
const crypto=require('node:crypto');
const WINDOW=60000,MAX=1200,MAX_STREAMS=50; // 60,000 events hard process-wide maximum
const count=n=>Number.isSafeInteger(n)&&n>=0;
const id=n=>Number.isSafeInteger(n)&&n>0;
const stamp=x=>typeof x==='number'?x:Date.parse(x||'');
// Same explicit positive numeric identity domain as the signed receipt handler.
// Canonical decimal strings only: no leading zeros, exponent, coercion or unsafe IDs.
const senderId=x=>id(x)?x:typeof x==='string'&&/^[1-9]\d{0,11}$/.test(x)&&id(Number(x))?Number(x):null;
function createKickChatPattern567(clock=Date.now){
 const key=crypto.randomBytes(32),streams=new Map();
 const digest=(domain,value)=>crypto.createHmac('sha256',key).update(domain).update(String(value)).digest('hex').slice(0,32);
 const trim=(s,now)=>{let n=0;while(n<s.events.length&&s.events[n].at<=now-WINDOW)n++;if(n)s.events.splice(0,n);for(const k of s.ingress.keys())if(k*1000<=now-WINDOW||k*1000>now)s.ingress.delete(k);};
 // Per-second arrival buckets, bounded to the last 60 seconds; values saturate
 // at 20, sufficient to report a broad reason but not an exact small count.
 function note(s,kind,now){const k=Math.floor(now/1000);let b=s.ingress.get(k);if(!b){b={total:0,time:0,anonymity:0,id:0,capacity:0,accepted:0};s.ingress.set(k,b);}b.total=Math.min(20,b.total+1);b[kind]=Math.min(20,b[kind]+1);}
 function ingressReason(s,receiptCount){const sum={total:0,time:0,anonymity:0,id:0,capacity:0,accepted:0};for(const b of s.ingress.values())for(const k in sum)sum[k]=Math.min(20,sum[k]+b[k]);
  const hits=['time','anonymity','id'].filter(k=>sum[k]>=20);
  if(hits.length>1)return 'filter-mixed';if(hits.length===1)return 'filter-'+hits[0];
  if(sum.total>=20&&(sum.time+sum.anonymity+sum.id)>0)return 'filter-mixed';
  if(Number.isSafeInteger(receiptCount)&&receiptCount>=20&&sum.total<20)return 'receipt-path-insufficient';
  return 'few-messages';
 }
 function sync(rows,targets,confirmed,now){
  const subscribed=new Set([...confirmed.values()].filter(x=>x.kind==='chat.message.sent').map(x=>x.bid)),keep=new Set();
  for(const r of (rows||[]).slice(0,MAX_STREAMS)){
   const t=targets.get(r?.id),start=stamp(r?.startedAt),bid=t?.bid,expected=r?.kickBroadcasterId??r?.kickOfficialId;
   if(!id(bid)||!subscribed.has(bid)||!id(start)||start>now||r?.stale===true||r?.held===true||r?.live===false||(expected!=null&&Number(expected)!==bid))continue;
   keep.add(bid);let s=streams.get(bid);
   if(!s||s.slug!==r.id||s.start!==start||now-s.syncedAt>90000||now<s.syncedAt)s={slug:r.id,start,since:now,syncedAt:now,events:[],ingress:new Map(),overflowUntil:0,cached:null};
   s.syncedAt=now;trim(s,now);streams.set(bid,s);
  }
  for(const bid of streams.keys())if(!keep.has(bid))streams.delete(bid);
 }
 // Compare exact normalized text only, not semantic content. Very short reactions,
 // emoji-only and low-diversity strings do not count as repeat text.
 function normalized(value){
  if(typeof value!=='string'||value.length>512)return null;
  const x=value.normalize('NFKC').replace(/\[emote:\d+:[^\]\r\n]{1,128}\]/gu,' ').toLowerCase().replace(/\s+/gu,' ').trim(),letters=Array.from(x.match(/[\p{L}\p{N}]/gu)||[]);
  if(letters.length<8||new Set(letters).size<4)return null;return x;
 }
 function observe(bid,p,at,now){
  const s=streams.get(bid);if(!s||!id(now)||now-s.syncedAt>90000)return;
  trim(s,now);
  if(!id(at)||at<s.start||at<s.since||at>now+2000||now-at>30000){note(s,'time',now);return;}
  const sender=p?.sender;if(sender?.is_anonymous!==false){note(s,'anonymity',now);return;}
  const sid=senderId(sender.user_id);if(sid===null){note(s,'id',now);return;}
  if(s.events.length>=MAX){note(s,'capacity',now);s.overflowUntil=now+WINDOW;s.cached=null;return;}
  note(s,'accepted',now);
  const text=normalized(p.content),senderKey=digest('sender:'+bid+':'+s.start+':',sid),textKey=text===null?null:digest('text:'+bid+':'+s.start+':',text);
  // Keep ordered by signed posting time, never by arrival cadence.
  const item={at,senderKey,textKey};let i=s.events.length;while(i>0&&s.events[i-1].at>at)i--;s.events.splice(i,0,item);
 }
 // The diagnostic exposes no sender or per-user counts. Small or incomplete
 // samples carry a coarse reason only. Independently assess short intervals
 // even when too little meaningful text is present for same-text comparison.
 function assess(row,bid,now,receiptCount=0){
  const s=streams.get(bid),start=stamp(row?.startedAt);
  const result=(reason,extra={})=>({q:null,coverage:{model:'group-coverage-588',source:'signed-webhook',start,at:now,seconds:60,reason,repeat:'unknown',burst:'unknown',...extra}});
  if(!id(start)||start>now)return {q:null,coverage:null};
  if(!s||s.slug!==row.id||s.start!==start||now-s.syncedAt>90000)return result('session-unconfirmed');
  if(now-s.since<WINDOW)return result('warming');
  if(now<s.overflowUntil)return result('capacity');
  if(s.cached&&now-s.cached.coverage.at<10000)return s.cached;
  trim(s,now);const events=s.events.filter(e=>e.at<=now),senders=new Map(),texts=new Map();let eligible=0;
  for(const [i,e] of events.entries()){
   if(!senders.has(e.senderKey))senders.set(e.senderKey,[]);senders.get(e.senderKey).push([i,e.at]);
   if(e.textKey!==null){eligible++;if(!texts.has(e.textKey))texts.set(e.textKey,[]);texts.get(e.textKey).push(e);}
  }
  // Never expose per-person activity, exact small sample counts or raw tokens.
  if(events.length<20)return result(ingressReason(s,receiptCount));
  if(senders.size<5)return result('few-participants');
  let repeatMessages=0,crossMessages=0,repeatGroups=0,burstActors=0;const burst=new Set();
  for(const xs of texts.values()){if(xs.length<3)continue;repeatGroups++;repeatMessages+=xs.length;if(new Set(xs.map(x=>x.senderKey)).size>=3)crossMessages+=xs.length;}
  for(const xs of senders.values()){
   let actor=false,l=0,end=-1;for(let r=0;r<xs.length;r++){while(xs[r][1]-xs[l][1]>2000)l++;if(r-l+1>=4){actor=true;for(let k=Math.max(l,end+1);k<=r;k++)burst.add(xs[k][0]);end=r;}}if(actor)burstActors++;
  }
  const strongRepeat=repeatGroups>=2&&repeatMessages>=8&&repeatMessages/eligible>=.3,strongBurst=burstActors>=2&&burst.size>=8&&burst.size/events.length>=.2;
  const repeat=eligible<12?'short-text-insufficient':strongRepeat?'pattern':repeatMessages===0?'no-pattern':'limited';
  const burstStatus=strongBurst?'pattern':burst.size===0?'no-pattern':'limited';
  const out=result(eligible<12?'partial-text':'ready',{repeat,burst:burstStatus});
  if(eligible>=12)out.q={model:'group-pattern-567',source:'signed-webhook',start,at:now,seconds:60,total:events.length,eligible,repeatMessages,crossMessages,burstMessages:burst.size,
   combined:strongRepeat&&(strongBurst||crossMessages>=8&&crossMessages/eligible>=.25)};
  s.cached=out;return out;
 }
 const summary=(row,bid,now)=>assess(row,bid,now).q;
 const coverage=(row,bid,now,receiptCount=0)=>assess(row,bid,now,receiptCount).coverage;
 const timer=setInterval(()=>{const now=clock();for(const [bid,s] of streams){if(now-s.syncedAt>90000)streams.delete(bid);else trim(s,now);}},10000);timer.unref?.();
 return {sync,observe,summary,coverage,close(){clearInterval(timer);streams.clear();}};
}
module.exports={createKickChatPattern567};
