import {publicKickObservations,recentRaidEvidence290,readKickArchive288,validArchiveCursor288} from './kick-observations.mjs';
import {estimateKick287} from './kick-estimates-shared.mjs';
const slug=x=>typeof x==='string'&&/^[a-z0-9_-]{1,40}$/.test(x);
const count=x=>Number.isSafeInteger(x)&&x>=0;
const validAt=(a,now,age)=>Number.isSafeInteger(a)&&a>0&&a<=now&&now-a<=age;
const summary=values=>{const valid=values.filter(count);return {average:valid.length?Math.round(valid.reduce((s,v)=>s+v,0)/valid.length*10)/10:null,peak:valid.length?Math.max(...valid):null,samples:valid.length};};
export async function readCreatorInsights294(storage,handle,start,cursor=null,now=Date.now()){
 if(!slug(handle)||start!==null&&(!Number.isSafeInteger(start)||start<=0||start>now)||cursor!==null&&!validArchiveCursor288(cursor))throw Error('invalid handle');
 let session=null;
 if(cursor===null&&start!==null){const state=await storage.get('kick-observations-287'),obs=publicKickObservations(state,now),track=obs.tracks?.find(t=>t.id===handle&&t.start===start);
  if(track){const points=(track.points||[]).filter(q=>Array.isArray(q)&&q[0]>=start&&validAt(q[0],now,1800000)&&count(q[1])).sort((a,b)=>a[0]-b[0]);const latest=points.at(-1);
   if(latest){const evidence=(await recentRaidEvidence290(storage,state,now)).filter(e=>e.id===handle&&e.start===start),engagement=(track.engagement||[]).filter(q=>Array.isArray(q)&&q.length===4&&q[0]>=start&&validAt(q[0],now,720000)&&q.slice(1).every(count)),history=points.map(([at,value])=>({at,value}));const estimates=history.map(q=>estimateKick287(q.value,history,evidence,q.at,engagement)),current=estimates.at(-1),raw=summary(points.map(q=>q[1])),real=summary(estimates.map(q=>q.real)),power=summary(estimates.map(q=>q.power));
    session={start,points,engagement,current:now-latest[0]<=90000,observedAt:latest[0],samples:points.length,raw:latest[1],real:current.real,power:current.power,quality:current.quality,reason:current.reason,powerReason:current.powerReason,model:current.model,anomaly:current.anomaly,surge:current.surge,average:raw.average,peak:raw.peak,realAverage:real.average,realPeak:real.peak,realSamples:real.samples,powerAverage:power.average,powerPeak:power.peak,powerSamples:power.samples};
   }
  }
 }
 let next=cursor,raids=[],scanned=0;
 // Bounded scan of existing immutable archive. A continuation may exist even when this scan finds no match.
 for(let i=0;i<3;i++){const d=await readKickArchive288(storage,next,now);if(d.status!=='ok')break;scanned+=d.rows.length;
  for(const e of d.rows){if(e.id!==handle&&e.senderCandidate?.id!==handle&&e.endedCandidate?.id!==handle&&e.reference?.sender!==handle)continue;
   const {reference,...base}=e,ref=reference?{kind:reference.kind,sender:reference.sender,senderName:reference.senderName,reportedAt:reference.reportedAt,reportedCount:reference.reportedCount,confirmed:false}:undefined;
   raids.push({...base,...(ref?{reference:ref}:{}),confirmed:false});}
  next=d.nextCursor;if(!next)break;
 }
 return {status:'ok',slug:handle,session,raids,nextCursor:next,scanned,retention:'no-expiry',checkedAt:now,note:'現行の公開チャンネル名と一致した保存候補。公式レイド確定ではありません。'};
}
