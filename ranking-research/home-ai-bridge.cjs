'use strict';
// Normalize the existing home server snapshot without inventing missing metrics.
// A trusted local operator supplies per-channel permissions and clip metadata.
const num=n=>Number.isSafeInteger(n)&&n>=0;
const ts=v=>typeof v==='number'?v:typeof v==='string'?Date.parse(v):NaN;
const id=v=>typeof v==='string'&&/^[1-9]\d{0,19}$/.test(v);
const sid=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
const key=x=>x.platform+':'+x.channelId;
function normalizeHome(snapshot,now=Date.now()){
 const out=[];
 if(!snapshot||snapshot.status!=='ok'||snapshot.stale===true)return out;
 for(const platform of ['niconico','kick']){
  const at=ts(snapshot[platform+'FetchedAt']),rows=snapshot[platform];
  if(snapshot[platform+'Stale']!==false||!num(at)||at>now||now-at>180000||!Array.isArray(rows)||rows.length>1000)continue;
  for(const r of rows){
   if(!r||r.stale===true)continue;
   const start=ts(r.startedAt);if(!num(start)||start>at)continue;
   const uid=platform==='kick'?r.kickBroadcasterId:r.providerKind==='user'?String(r.userId??''):null;
   const stream=platform==='kick'?r.kickStreamId:r.id;
   if(!id(uid)||!sid(stream)||platform==='niconico'&&!/^lv[1-9]\d*$/.test(stream))continue;
   const o={platform,channelId:uid,streamId:stream,startedAt:start,at,title:typeof r.title==='string'?r.title.slice(0,240):null};
   function metric(k,value,stamp,max=180000){
    const t=ts(stamp);if(num(value)&&num(t)&&t>=start&&t<=now&&now-t<=max){o[k]=value;o[k+'At']=t;o.at=Math.max(o.at,t);}
   }
   if(platform==='niconico'){
    metric('commentTotal',r.comments,r.commentsAt);
    metric('visitorTotal',r.visitors,r.visitorsAt);
    metric('activeCount',r.activeEstimate,r.activeEstimateAt);o.activeDefinition='nico-estimated-active';
   }else{
    metric('concurrentViewers',r.viewers,at);
    const window=r.chatWindowSeconds;
    const t=ts(r.chatSampledAt??r.sampledAt),v=r.chatCounts?.[window];
    if(r.chatPartial===false&&[5,10,15,30,60].includes(window)&&num(v)&&num(t)&&t<=now&&now-t<=45000&&t-window*1000>=start){
     Object.assign(o,{chatWindowSeconds:window,chatWindowCount:v,chatWindowAt:t,chatWindowComplete:true});o.at=Math.max(o.at,t);
    }
    if(r.activePartial===false&&r.activeWindowSeconds===600){metric('activeCount',r.activeUsers,r.activeSampledAt,90000);o.activeDefinition='chat-unique-10m';}
   }
   out.push(o);
  }
 }
 const counts=new Map();for(const o of out)counts.set(key(o),(counts.get(key(o))||0)+1);
 return out.filter(o=>counts.get(key(o))===1);
}
function createHomeBridge({clock=Date.now}={}){
 let history=new Map();
 function build(snapshot,permissions=[],clips=[]){
  if(!Array.isArray(permissions)||permissions.length>1000||!Array.isArray(clips)||clips.length>1000)throw Error('invalid bridge input');
  const now=clock(),observations=[],accepted=[];
  const latest=normalizeHome(snapshot,now),next=new Map();
  for(const o of latest){
   const k=key(o),p=history.get(k);
   const matches=permissions.filter(x=>x&&x.platform===o.platform&&x.channelId===o.channelId);
   const allowed=matches.length===1&&matches[0].editorialAllowed===true;
   const old=p&&p.current.streamId===o.streamId&&p.current.startedAt===o.startedAt?p:null;
   // Retain a baseline at least 60 seconds earlier, not the most recent poll.
   let samples=old?.samples??[];
   samples=samples.filter(s=>s.at<o.at&&o.at-s.at<=900000);
   const previous=[...samples].reverse().find(s=>o.at-s.at>=60000)??null;
   samples.push(o);
   if(samples.length>181)samples=samples.slice(-181);
   if(old&&o.at<old.current.at)continue;
   const pair={current:o,previous,editorialAllowed:allowed};
   next.set(k,{current:o,previous,samples});observations.push(pair);
   if(!allowed||matches[0].transcriptAllowed!==true)continue;
   const c=clips.filter(x=>x&&x.platform===o.platform&&x.channelId===o.channelId&&x.streamId===o.streamId&&x.startedAt===o.startedAt&&num(x.observedAt)&&x.observedAt>=o.startedAt&&x.observedAt<=o.at&&now-x.observedAt<=180000&&x.transcriptAllowed===true).sort((a,b)=>b.observedAt-a.observedAt);
   if(c.length&&c.filter(x=>x.observedAt===c[0].observedAt).length===1)accepted.push({...c[0]});
  }
  history=next;
  return {schema:1,generatedAt:now,observations,clips:accepted};
 }
 return {build};
}
module.exports={normalizeHome,createHomeBridge};
