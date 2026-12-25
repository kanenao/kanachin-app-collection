// Explicit public projection: no underlying account IDs, event IDs, channels or raw payloads.
export function listenerGiftQuery375(u){
 const platform=u.searchParams.get('platform'),days=Number(u.searchParams.get('days')||'30'),sort=u.searchParams.get('sort')||(platform==='nico'?'points':'kicks'),page=Number(u.searchParams.get('page')||'1');
 return ['nico','kick'].includes(platform)&&[1,7,30].includes(days)&&Number.isSafeInteger(page)&&page>=1&&page<=10000&&(platform==='nico'?['points','count']:['kicks','subs','count']).includes(sort)?{platform,days,sort,page}:null;
}
export function listenerGiftPublic375(data,q,now=Date.now()){
 const n=v=>Number.isSafeInteger(v)&&v>=0?v:null,stamp=v=>n(v)&&v<=now+30000?v:null;
 const wait=()=>({status:'unavailable',...q,complete:false,rows:[]});
 if(!data||!['ok','waiting'].includes(data.status)||data.platform!==q.platform||data.days!==q.days||data.sort!==q.sort||(data.page??1)!==(q.page??1)||!Array.isArray(data.rows)||data.rows.length>100)return wait();
 const rows=[];
 for(const r of data.rows){
  if(typeof r?.name!=='string'||!r.name.trim()||r.name.length>100||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(r.name)||/^\s*(?:匿名(?:ユーザー)?|名無し(?:さん)?|anonymous|unknown|非公開|未取得)\s*$/i.test(r.name)||!n(r.rank)||!n(r.count))continue;
  if(q.platform==='nico'){if(n(r.points)===null)continue;rows.push({rank:r.rank,name:r.name,count:r.count,points:r.points,sameName:r.sameName===true,...(/^[a-f0-9]{32}$/.test(r.detailToken||'')?{detailToken:r.detailToken}:{})});}
  else{if(n(r.kicks)===null||n(r.subs)===null)continue;rows.push({rank:r.rank,name:r.name,count:r.count,kicks:r.kicks,subs:r.subs,sameName:r.sameName===true});}
 }
 return {status:data.status,...q,nextPage:data.nextPage===(q.page??1)+1?data.nextPage:null,complete:false,sourceAt:stamp(data.sourceAt),startedAt:stamp(data.startedAt),from:stamp(data.from),checkedAt:stamp(data.checkedAt),observedReceipts:n(data.observedReceipts),observedListeners:n(data.observedListeners),rows};
}

export function listenerGiftDetailPublic377(data,page){
 const n=v=>Number.isSafeInteger(v)&&v>=0?v:null,txt=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v)?v:null;
 const unavailable={status:'unavailable',rows:[]};
 if(!data||data.status!=='ok'||data.page!==page||!Array.isArray(data.rows)||data.rows.length>30||[data.total,data.detailed,data.missing].some(v=>n(v)===null)||data.total!==data.detailed+data.missing)return unavailable;
 const image=v=>typeof v==='string'&&/^https:\/\/(?:ir\.cdn\.nimg\.jp|secure-dcdn\.cdn\.nimg\.jp)\/(?:nicoad\/)?res\/nage\/thumbnail\/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|gif)(?:\?updatedAt=\d{1,15})?$/i.test(v)?v:null;
 const rows=data.rows.filter(r=>txt(r.gift,100)&&n(r.count)>0&&n(r.points)!==null).map(r=>({gift:r.gift,recipient:txt(r.recipient,100),title:txt(r.title,250),count:r.count,points:r.points,...(image(r.thumbnail)?{thumbnail:image(r.thumbnail)}:{})}));
 return {status:'ok',page,nextPage:data.nextPage===page+1?page+1:null,total:data.total,detailed:data.detailed,missing:data.missing,rows};
}
