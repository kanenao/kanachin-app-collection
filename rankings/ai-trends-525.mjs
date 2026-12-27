// Short, bounded numeric history: same existing desk refresh, no new collection.
const MIN=60000,MAX_AGE=20*MIN,MAX_POINTS=6;
const num=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const stamp=v=>typeof v==='number'?v:Date.parse(v||'');
const ids=(p,id)=>typeof id==='string'&&(p==='nico'?/^lv\d{5,15}$/:/^[a-z0-9_-]{1,40}$/).test(id);
export function actualChat525(r,at,start){
 const fresh=t=>Number.isSafeInteger(t)&&t>=start&&t<=at&&at-t<=45000;
 const sec=r.chatWindowSeconds,t=stamp(r.sampledAt),v=num(r.chatCounts?.[sec]);
 if(r.chatPartial===false&&[5,10,15,30].includes(sec)&&v!==null&&fresh(t)&&t-start>=sec*1000)return {v,t,sec,source:'window'};
 const w=r.webhookChatWindowSeconds,wt=stamp(r.webhookChatSampledAt),wv=num(r.webhookChatReceived);
 if(r.chatSubscriptionVerified===true&&w===30&&wv!==null&&fresh(wt)&&wt-start>=w*1000)return {v:wv,t:wt,sec:w,source:'webhook'};
 return null;
}
function compact(p,d,now){
 if(!d||!Number.isSafeInteger(d.at)||d.at>now||now-d.at>180000||typeof d.home!=='boolean'||!Array.isArray(d.rows)||d.rows.length>150)return null;
 const counts=new Map();for(const r of d.rows)if(ids(p,r?.id))counts.set(r.id,(counts.get(r.id)||0)+1);
 const rows=d.rows.flatMap(r=>{
  if(!ids(p,r?.id)||counts.get(r.id)!==1||!Number.isSafeInteger(r.start)||r.start<=0||r.start>d.at)return [];
  const base={id:r.id,start:r.start,V:num(r.V)};
  if(p==='nico')base.comments=num(r.comments);
  else{const c=r.chat;if(c&&num(c.v)!==null&&Number.isSafeInteger(c.t)&&c.t>=r.start+c.sec*1000&&c.t<=d.at&&d.at-c.t<=45000&&[5,10,15,30].includes(c.sec)&&['window','webhook'].includes(c.source)&&(c.source!=='webhook'||c.sec===30))base.chat={v:c.v,t:c.t,sec:c.sec,source:c.source};}
  return [base];
 }).sort((a,b)=>a.id.localeCompare(b.id));
 return {at:d.at,home:d.home,rows};
}
export function appendTrends525(history,data,now){
 const next={};
 for(const p of ['nico','kick']){
  const old=Array.isArray(history?.[p])?history[p].filter(x=>Number.isSafeInteger(x?.at)&&x.at<=now&&now-x.at<=MAX_AGE&&Array.isArray(x.rows)).slice(-MAX_POINTS):[];
  const item=compact(p,data?.[p],now);
  if(!item){next[p]=old;continue;}
  const last=old.at(-1);
  if(last&&item.at<last.at){next[p]=[];continue;}
  if(last&&item.at===last.at){
   next[p]=JSON.stringify(last)===JSON.stringify(item)?old:[...old.slice(0,-1),{at:item.at,home:item.home,rows:[]}];
   continue;
  }
  next[p]=[...old,item].slice(-MAX_POINTS);
 }
 // Bound the aggregate value well below the Durable Object value limit.
 while(JSON.stringify(next).length>90000){const p=next.nico.length>=next.kick.length?'nico':'kick';if(!next[p].length)break;next[p].shift();}
 return next;
}
function analyze(points,cumulative){
 if(points.length<3)return null;
 const vals=points.map(x=>x.v),first=vals[0],last=vals.at(-1),diffs=vals.slice(1).map((v,i)=>v-vals[i]),rates=diffs.map((v,i)=>v*MIN/(points[i+1].at-points[i].at));
 let kind='mixed';
 if(diffs.every(x=>x===0))kind='flat';
 else if(cumulative){
  if(diffs.some(x=>x<0))return null;
  const a=rates[0],b=rates.at(-1);
  if(a>0&&a-b>=.5&&b<=a*.75&&rates.every((v,i)=>i===0||v<=rates[i-1]))kind='slowing';
  else if(b>0&&b-a>=.5&&a<=b*.75&&rates.every((v,i)=>i===0||v>=rates[i-1]))kind='accelerating';
  else if(diffs.every(x=>x>0))kind='continued';
  else kind='increase';
 }else if(diffs.every(x=>x>0))kind='rising';
 else if(diffs.every(x=>x<0))kind='falling';
 return {kind,n:points.length,from:points[0].at,to:points.at(-1).at,first,last,min:Math.min(...vals),max:Math.max(...vals),delta:last-first,...(cumulative?{firstRate:Math.round(rates[0]*100)/100,lastRate:Math.round(rates.at(-1)*100)/100}:{})};
}
export function trends525(history,data,now){
 const out={};
 for(const p of ['nico','kick']){
  const h=history?.[p]||[],current=data?.[p],head=h.at(-1);
  if(!head||!current||head.at!==current.at||head.home!==current.home||head.at>now||now-head.at>180000)continue;
  const rows=[];
  for(const r of head.rows){
   const metrics=[];
   for(const key of p==='nico'?['V','comments']:['V','chat']){
    let points=[],source=null,window=null;
    for(let i=h.length-1;i>=0;i--){
     const f=h[i],x=f.rows.find(x=>x.id===r.id);
     if(f.home!==head.home||!x||x.start!==r.start)break;
     const chat=key==='chat'?x.chat:null,v=key==='chat'?num(chat?.v):num(x[key]),at=chat?chat.t:f.at;
     if(v===null||!Number.isSafeInteger(at)||at<r.start)break;
     if(chat){if(source===null){source=chat.source;window=chat.sec;}else if(source!==chat.source||window!==chat.sec)break;}
     const newer=points[0];if(newer&&(newer.at-at<MIN||newer.at-at>6*MIN))break;
     points.unshift({v,at});
    }
    const a=analyze(points,p==='nico');if(a)metrics.push({key,...a,...(key==='chat'?{source,window}:{})});
   }
   if(metrics.length)rows.push({id:r.id,start:r.start,metrics});
  }
  out[p]={at:head.at,home:head.home,rows};
 }
 return out;
}
