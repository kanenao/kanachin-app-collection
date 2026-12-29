// Public reachability/recency projection; no internal diagnostics or host names.
const validTime=(v,now)=>{const n=typeof v==='string'?Date.parse(v):Number.isSafeInteger(v)?v:NaN;return Number.isSafeInteger(n)&&n>0&&n<=now+5000?n:null;};
export function publicHomeHealth680(d,now=Date.now()){
 const valid=d?.server==='LIVE Ranking Server'&&typeof d.mode==='string'&&/^(?:hybrid-v[0-9]+\.[0-9]+\.[0-9]+|live-bridge)$/.test(d.mode);
 const blank=()=>({state:'unknown',fetchedAt:null});
 if(!valid)return {state:'unknown',updatedAt:null,nico:blank(),kick:blank()};
 if(d.status==='maintenance')return {state:'maintenance',updatedAt:null,nico:blank(),kick:blank()};
 if(!['OK','partial','pending'].includes(d.status))return {state:'unknown',updatedAt:null,nico:blank(),kick:blank()};
 const updatedAt=validTime(d.updatedAt,now),homeFresh=updatedAt!==null&&now-updatedAt<=45000;
 const platform=(key,max)=>{
  const fetchedAt=validTime(d[key+'FetchedAt'],now),stale=d[key+'Stale'],count=d[key];
  if(stale===true||fetchedAt!==null&&now-fetchedAt>240000||updatedAt!==null&&!homeFresh)return {state:'stale',fetchedAt};
  if(d.status==='pending')return {state:'pending',fetchedAt};
  if(fetchedAt===null||updatedAt===null||typeof stale!=='boolean'||!Number.isSafeInteger(count)||count<0||count>max)return {state:'unknown',fetchedAt};
  if(count===0||key==='niconico'&&d.niconicoSource!=='ニコニコ生放送・公式直接取得')return {state:'degraded',fetchedAt};
  return {state:'healthy',fetchedAt};
 };
 const nico=platform('niconico',100),kick=platform('kick',50),state=d.status==='pending'?'pending':updatedAt===null?'unknown':!homeFresh?'stale':d.status==='OK'&&nico.state==='healthy'&&kick.state==='healthy'?'healthy':'degraded';
 return {state,updatedAt,nico,kick};
}
