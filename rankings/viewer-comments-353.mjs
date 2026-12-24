// Bounded public chat samples only; no platform posting, credentials, sender IDs,
// media requests or persistent comment storage. Selected live session is verified.
const valid=(p,id)=>p==='nico'?/^lv\d{5,15}$/.test(id):p==='kick'?/^[a-z0-9_-]{1,40}$/.test(id):false;
const response=(d,status=200,cache='no-store')=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':cache,'x-content-type-options':'nosniff'}});
export async function viewerComments353(request,io,now=Date.now()){
 const url=new URL(request.url),p=url.searchParams.get('platform'),id=url.searchParams.get('id')||'',start=Number(url.searchParams.get('start'));
 if(request.method!=='GET')return response({status:'error',rows:[]},405);
 if(!valid(p,id)||!Number.isSafeInteger(start)||start<=0||start>now||request.headers.get('sec-fetch-site')==='cross-site')return response({status:'error',rows:[]},400);
 const refreshMs=p==='kick'?10000:15000,retryMs=45000;
 const key=new Request(new URL('/__cache/viewer-comments-357/'+p+'/'+id+'/'+start,url.origin));
 try{const hit=await io.cache.match(key);if(hit){const d=await hit.json();if(d.p===p&&d.id===id&&d.start===start&&now-d.checkedAt>=0&&now-d.checkedAt<(d.status==='ok'?refreshMs:retryMs))return response(d);}}catch{}
 let d={status:'unavailable',p,id,start,checkedAt:now,refreshMs:retryMs,rows:[],source:'公開コメント取得待ち'};
 try{
  const session=(await io.sessions()).find(r=>r.p===p&&r.id===id&&r.start===start)||(p==='nico'?await io.lookup?.(id):null);
  if(!session||session.p!==p||session.id!==id||session.start!==start)return response({...d,source:'現在の公開配信を確認できません'},404);
  const from=Math.max(start,now-90000),raw=await io.comments({...session,from,to:now});
  if(!Array.isArray(raw))throw Error('invalid comment sample');
  // Upstream reporting sample already strips links, contact details and mentions.
  // Revalidate and expose only a time and at most 64 characters of public text.
  const seen=new Set(),rows=[];
  for(const r of raw.slice(-90).filter(r=>Number.isSafeInteger(r?.at)).sort((a,b)=>b.at-a.at)){
   if(!Number.isSafeInteger(r?.at)||r.at<from||r.at>now||typeof r.body!=='string')continue;
   const body=r.body.normalize('NFKC').replace(/https?:\/\/\S+|\S+@\S+|@[\w.-]+|\d[0-9 -]{6,}\d|[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]+/gi,' ').trim().slice(0,64),k=r.at+'|'+body;
   if(!body||seen.has(k))continue;seen.add(k);rows.push({at:r.at,body});if(rows.length>=30)break;
  }
  d={...d,status:'ok',refreshMs,rows:rows.sort((a,b)=>a.at-b.at),source:'配信元公開コメントの取得分（全件・時刻同期ではない）'};
 }catch(e){if(e?.message==='rate-limited')d.source='配信元の取得制限中';}
 d.checkedAt=Math.max(now,Date.now());
 try{await io.cache.put(key,response(d,200,'public, max-age='+Math.ceil(d.refreshMs/1000)));}catch{}
 return response(d);
}
