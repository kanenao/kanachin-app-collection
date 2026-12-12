'use strict';
// Official observations only. No synthetic startup zero, BOT correction or raid subtraction.
const MAX_GAP=90000;
function summarizeViewerSamples({streamKey,startedAt,endedAt=null,samples,now=Date.now()}={}){
 const fail=reason=>({status:'insufficient',reason,current:null,average:null,peak:null,viewerHours:null,coverage:null});
 if(typeof streamKey!=='string'||!streamKey||streamKey.length>150||!Number.isFinite(startedAt)||!Number.isFinite(now)||startedAt>now||!Array.isArray(samples)||samples.length>100000)return fail('invalid-input');
 const end=endedAt===null?now:endedAt;
 if(!Number.isFinite(end)||end<startedAt||end>now)return fail('invalid-window');
 const byTime=new Map();
 for(const p of samples){
  if(!p||p.streamKey!==streamKey||p.startedAt!==startedAt||!Number.isFinite(p.at)||p.at<startedAt||p.at>end)continue;
  const valid=p.official===true&&p.stale===false&&p.interrupted!==true&&Number.isSafeInteger(p.viewers)&&p.viewers>=0;
  const value=valid?p.viewers:null;
  if(byTime.has(p.at)&&byTime.get(p.at)!==value)return fail('conflicting-sample');
  byTime.set(p.at,value);
 }
 const points=[...byTime].sort((a,b)=>a[0]-b[0]);
 const good=points.filter(p=>p[1]!==null);
 if(!good.length)return fail('no-observations');
 let covered=0,viewerMs=0,peak=0;
 for(const p of good)peak=Math.max(peak,p[1]);
 for(let i=1;i<points.length;i++){
  const [a,x]=points[i-1],[b,y]=points[i],dt=b-a;
  if(x===null||y===null||dt>MAX_GAP)continue;
  // Trapezoidal estimate over consecutive observations, never across missing gaps.
  covered+=dt;viewerMs+=(x/2+y/2)*dt;
 }
 if(!Number.isFinite(viewerMs))return fail('overflow');
 const windowMs=end-startedAt,coverage=windowMs>0?covered/windowMs:null,last=points.at(-1);
 const average=covered>0?Math.round(viewerMs/covered*10)/10:null;
 return {status:covered===0?'point-only':covered<windowMs?'partial':'observed',current:endedAt===null&&last[1]!==null&&now-last[0]<=MAX_GAP?last[1]:null,currentAt:endedAt===null&&last[1]!==null&&now-last[0]<=MAX_GAP?last[0]:null,average,peak,viewerHours:covered>0?Math.round(viewerMs/3600000*100)/100:null,coverage:coverage===null?null:Math.round(coverage*1000)/10,observedSeconds:covered/1000,windowSeconds:windowMs/1000,sampleCount:good.length,firstObservedAt:good[0][0],lastObservedAt:good.at(-1)[0],averageMethod:'time-weighted-observed-intervals',peakMethod:'sampled-maximum'};
}
module.exports={summarizeViewerSamples};
