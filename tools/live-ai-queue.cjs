'use strict';
// Single-worker, opt-in analysis queue. In-memory only; nothing is published.
const {evidence,analyze,rankDrafts,newspaperDraft}=require('./live-ai-analysis.cjs');
const MAX_ROWS=150,MAX_AGE=300000,RETRY=60000;
function createAnalysisQueue({enabled=false,model,run=analyze,clock=Date.now,minGapMs=15000,revisitMs=180000}={}){
 if(!Number.isSafeInteger(minGapMs)||minGapMs<5000||!Number.isSafeInteger(revisitMs)||revisitMs<60000)throw Error('invalid analysis budget');
 const active=new Map(),drafts=new Map(),attempts=new Map();
 let busy=false,lastStarted=null,turn='nico',lastSnapshot=null,failures=0,retryAfter=0;
 const copy=x=>JSON.parse(JSON.stringify(x));
 function replace(inputs,observedAt,now=clock()){
  if(!Number.isSafeInteger(observedAt)||observedAt>now||now-observedAt>MAX_AGE||lastSnapshot!==null&&observedAt<lastSnapshot||!Array.isArray(inputs)||inputs.length>MAX_ROWS)return false;
  const next=new Map(),identities=new Set();
  for(const input of inputs){
   const e=evidence(input,now);if(!e||e.observedAt>observedAt)continue;
   const identity=e.platform+'|'+e.id;
   if(identities.has(identity))return false;
   identities.add(identity);
   const old=active.get(e.key);
   if(old&&old.observedAt>e.observedAt)return false;
   next.set(e.key,{input:copy(input),observedAt:e.observedAt,platform:e.platform});
  }
  // Revoke previously supplied excerpt evidence immediately when it disappears
  // or changes source type. Also invalidate in-flight analysis of that source.
  for(const [k,v] of next){
   const old=active.get(k)?.input;
   if(old?.excerptOptIn===true&&old.contentExcerpt&&(v.input.excerptOptIn!==true||!v.input.contentExcerpt||old.excerptKind!==v.input.excerptKind)){
    drafts.delete(k);attempts.delete(k);
   }
  }
  // Any evidence change invalidates a previous draft and in-flight attempt.
  // This is especially important when comment/media consent is withdrawn.
  for(const [k,v] of next){
   const old=active.get(k)?.input;if(!old)continue;
   const changed=old.observedAt!==v.input.observedAt||old.title!==v.input.title||old.excerptOptIn!==v.input.excerptOptIn||old.contentExcerpt!==v.input.contentExcerpt||old.excerptKind!==v.input.excerptKind||JSON.stringify(old.metrics||{})!==JSON.stringify(v.input.metrics||{});
   if(changed){drafts.delete(k);attempts.delete(k);}
  }
  active.clear();for(const [k,v] of next)active.set(k,v);
  for(const k of drafts.keys())if(!active.has(k))drafts.delete(k);
  for(const k of attempts.keys())if(!active.has(k))attempts.delete(k);
  lastSnapshot=observedAt;return true;
 }
 async function tick(){
  if(!enabled)return {status:'disabled'};
  if(typeof model!=='string'||!/^[a-zA-Z0-9_.:/-]{1,80}$/.test(model))return {status:'unconfigured'};
  if(busy)return {status:'busy'};
  const now=clock();if(!Number.isFinite(now)||now<retryAfter||lastStarted!==null&&now-lastStarted<minGapMs)return {status:'deferred'};
  const eligible=[...active].filter(([key,v])=>{
   const a=attempts.get(key);if(!evidence(v.input,now))return false;
   if(a&&a.observedAt>=v.observedAt)return false;
   return !a||now-a.at>=(a.ok?revisitMs:RETRY);
  });
  const cmp=(a,b)=>(attempts.get(a[0])?.at??-Infinity)-(attempts.get(b[0])?.at??-Infinity);
  const group=eligible.filter(([,v])=>v.platform===turn);
  const item=(group.length?group:eligible).sort(cmp)[0];
  if(!item)return {status:'idle'};
  const [key,v]=item;busy=true;lastStarted=now;turn=v.platform==='nico'?'kick':'nico';
  const attempt={at:now,observedAt:v.observedAt,ok:false};attempts.set(key,attempt);
  try{
   const result=await run(copy(v.input),{enabled:true,model,clock});
   const ended=clock(),current=active.get(key),d=result?.draft;
   if(!current||attempts.get(key)!==attempt||current.observedAt<v.observedAt||ended-v.observedAt>MAX_AGE||ended<v.observedAt)return {status:'superseded'};
   if(result?.status!=='draft'||d?.key!==key||d.observedAt!==v.observedAt||d.model!==model||d.publication!=='review-required'){
    failures=Math.min(5,failures+1);retryAfter=ended+Math.min(300000,RETRY*2**(failures-1));return {status:'retry'};
   }
   attempt.ok=true;failures=0;retryAfter=0;drafts.set(key,copy(d));return {status:'draft',key};
  }catch{
   failures=Math.min(5,failures+1);retryAfter=clock()+Math.min(300000,RETRY*2**(failures-1));return {status:'retry'};
  }finally{busy=false;}
 }
 function view(now=clock()){
  const current=[...drafts.values()].filter(d=>active.has(d.key)&&d.observedAt<=now&&now-d.observedAt<=MAX_AGE).map(copy);
  const groups=new Map();
  for(const d of current){if(!d.coverage?.length)continue;const key=d.platform+'|'+d.coverage.join(',');if(!groups.has(key))groups.set(key,{platform:d.platform,coverage:d.coverage});}
  return {publication:'review-required',active:active.size,analyzed:current.length,busy,model,drafts:current,rankings:[...groups.values()].map(g=>({...g,rows:rankDrafts(current,{...g,model,now})})),news:current.map(d=>newspaperDraft(d,now)).filter(Boolean)};
 }
 return {replace,tick,view};
}
module.exports={createAnalysisQueue};
