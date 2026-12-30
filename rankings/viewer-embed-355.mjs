// Check the provider's public external-player entitlement only, on demand.
// Never expose, cache or use audience tokens, endpoints or media information.
export async function viewerEmbed355(request,io,now=Date.now()){
 const u=new URL(request.url),id=u.searchParams.get('id')||'';
 const reply=(d,status=200,cache='no-store')=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':cache,'x-content-type-options':'nosniff'}});
 const base={id,status:'unknown',checkedAt:now};
 if(request.method!=='GET')return reply(base,405);
 if(!/^lv\d{5,15}$/.test(id)||request.headers.get('sec-fetch-site')==='cross-site')return reply(base,400);
 const key=new Request(new URL('/__cache/viewer-embed-status-451/'+id,u.origin));
 try{const hit=await io.cache.match(key);if(hit){const d=await hit.json();if(d.id===id&&now-d.checkedAt>=0&&now-d.checkedAt<60000)return reply(d);}}catch{}
 let d=base;
 try{
  // Prefer direct public metadata; a home/ranking timeout must not block an off-ranking selection.
  let session=null;try{session=await io.lookup?.(id);}catch{}if(session?.p!=='nico'||session.id!==id)session=null;
  if(!session)try{session=(await io.sessions()).find(r=>r.p==='nico'&&r.id===id)||null;}catch{}
  if(!session)return reply(base);
  if(Number.isSafeInteger(session.start)&&session.start>0&&session.start<=now){base.start=session.start;if(Number.isSafeInteger(session.scheduledEnd)&&session.scheduledEnd>session.start&&session.scheduledEnd-session.start<=7*86400000)base.scheduledEnd=session.scheduledEnd;}
  const title=typeof session.title==='string'?session.title.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,180):'';
  if(!title)return reply(base);base.title=title;
  if(['user','channel','official'].includes(session.providerKind))base.providerKind=session.providerKind;
  if(id==='lv351700250'||/歌枠|歌ってみた|カラオケ|歌唱|音楽|楽曲|演奏|歌ライブ|紅白歌枠|music concert|singing|karaoke/i.test(title)||session.music===true){d={...base,status:'official-only'};return reply(d);}
  const raw=await io.metadata(id),provided=raw?.data;
  if(provided&&(String(provided.programId)===id||String(provided.programId)===id.slice(2))){
   d={...base,status:provided.audienceToken||provided.websocketEndpointUrl?'offered':provided.audienceToken===null&&provided.websocketEndpointUrl===null?'restricted':'unknown'};
  }
 }catch(e){if(/^HTTP 403\b/.test(String(e?.message||'')))d={...base,status:'restricted',httpStatus:403};}
 try{await io.cache.put(key,reply(d,200,'public, max-age=60'));}catch{}
 return reply(d);
}
