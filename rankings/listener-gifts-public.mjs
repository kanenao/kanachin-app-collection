// Explicit public projection: no underlying account IDs, event IDs, channels or raw payloads.
export function listenerGiftQuery375(u){
 const platform=u.searchParams.get('platform'),days=Number(u.searchParams.get('days')||'30'),sort=u.searchParams.get('sort')||(platform==='nico'?'points':'kicks');
 return ['nico','kick'].includes(platform)&&[1,7,30].includes(days)&&(platform==='nico'?['points','count']:['kicks','subs','count']).includes(sort)?{platform,days,sort}:null;
}
export function listenerGiftPublic375(data,q,now=Date.now()){
 const n=v=>Number.isSafeInteger(v)&&v>=0?v:null,stamp=v=>n(v)&&v<=now+30000?v:null;
 const wait=()=>({status:'unavailable',...q,complete:false,rows:[]});
 if(!data||!['ok','waiting'].includes(data.status)||data.platform!==q.platform||data.days!==q.days||data.sort!==q.sort||!Array.isArray(data.rows)||data.rows.length>100)return wait();
 const rows=[];
 for(const r of data.rows){
  if(typeof r?.name!=='string'||!r.name.trim()||r.name.length>100||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(r.name)||/^\s*(?:匿名(?:ユーザー)?|名無し(?:さん)?|anonymous|unknown|非公開|未取得)\s*$/i.test(r.name)||!n(r.rank)||!n(r.count))continue;
  if(q.platform==='nico'){if(n(r.points)===null)continue;rows.push({rank:r.rank,name:r.name,count:r.count,points:r.points,sameName:r.sameName===true});}
  else{if(n(r.kicks)===null||n(r.subs)===null)continue;rows.push({rank:r.rank,name:r.name,count:r.count,kicks:r.kicks,subs:r.subs,sameName:r.sameName===true});}
 }
 return {status:data.status,...q,complete:false,sourceAt:stamp(data.sourceAt),startedAt:stamp(data.startedAt),from:stamp(data.from),checkedAt:stamp(data.checkedAt),observedReceipts:n(data.observedReceipts),observedListeners:n(data.observedListeners),rows};
}
