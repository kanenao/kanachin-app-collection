// Collect a short public sample only while a signed-in operator is reporting.
// The ranking counters, WebSocket sessions and message storage are independent.
const decode=b=>b instanceof Uint8Array?new TextDecoder().decode(b):'';
function cleanMessage(text){
 if(typeof text!=='string')return '';
 return text.normalize('NFKC').replace(/https?:\/\/\S+|\S+@\S+|@[\w.-]+|\d[0-9 -]{6,}\d|\[emote:[^\]]*\]/gi,' ')
  .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]+/g,' ').trim().slice(0,64);
}
export function recentComments(rows,from,to,{limit=10,viewer=false}={}){
 const texts=new Set(),out=[];
 for(const x of rows.filter(r=>r.at>=from&&r.at<=to).sort((a,b)=>b.at-a.at)){
  const body=cleanMessage(x.body);
  const key=viewer?x.at+'|'+body:body;
  if(!body||texts.has(key))continue;
  texts.add(key);out.push({at:x.at,body});
  if(out.length>=limit)break;
 }
 return out.reverse();
}
const isRateLimit=e=>e?.message==='rate-limited'||/^HTTP 429\b/.test(String(e?.message||''));
const rateError=e=>{if(isRateLimit(e))throw Error('rate-limited');};
export async function reportComments(session,io,{viewer=false}={}){
 const limit=viewer?60:10;
 const {p,id,start,from}=session,rows=[];let to=session.to;
 try{if(p==='kick'){
  const read=async url=>JSON.parse(await io.fetchBounded(url,{headers:{accept:'application/json'}},1048576));
  // The viewer route has just verified this exact selected public live session.
  // Share only its ten-second identity cache; do not repeat the profile lookup per poll.
  const known=session.kickIdentity603,identityAge=Date.now()-Number(known?.verifiedAt);
  let identity=viewer&&identityAge>=0&&identityAge<10000&&/^\d+$/.test(String(known.channelId))&&/^\d+$/.test(String(known.room))&&Date.parse(known.startedAt)===start?known:null;
  if(!identity){const channel=await read('https://kick.com/api/v2/channels/'+encodeURIComponent(id));
   identity=io.kickVerifiedIdentity(channel,{id,startedAt:new Date(start).toISOString()});
   if(viewer){const data=channel?.data&&typeof channel.data==='object'&&!Array.isArray(channel.data)?channel.data:channel,live=data?.livestream;
    const actual=io.kickChatTime(live?.start_time??live?.created_at??live?.started_at);
    if(!live||live.is_live===false||data.is_live===false||!Number.isFinite(actual)||Math.abs(actual-start)>1000)throw Error('stream identity mismatch');
   }
  }
  // Live viewing needs the newest page, not retrospective pagination.
  const max=viewer?1:3,deadline=Date.now()+7000;let cursor='',last=Infinity,readOk=false;const visited=new Set();
  for(let i=0;i<max;i++){
   if(i&&Date.now()>=deadline)break;
   let page;try{page=await io.readKickHistoryPage(identity,cursor,read);}catch(e){rateError(e);if(!readOk)throw e;break;}
   if(!i&&!page.snapshotOnly&&Array.isArray(page?.data?.messages)&&!page.data.messages.length){cursor=String(Math.floor(to)*1000);page=await io.readKickHistoryPage(identity,cursor,read);}
   if(viewer)to=Math.max(to,Date.now());
   const items=page?.data?.messages;if(!Array.isArray(items)||items.length>1000)throw Error('comment feed unavailable');readOk=true;
   const times=items.map(m=>io.kickChatTime(m?.created_at)).filter(Number.isFinite),oldest=times.length?Math.min(...times):Infinity;
   if(times.length&&oldest>=last)break;if(times.length)last=oldest;
   for(const m of items){if(!m||m.deleted_at||m.is_deleted||m.type&&!['message','reply'].includes(m.type))continue;if(m.chatroom_id!=null&&String(m.chatroom_id)!==identity.room)continue;const at=io.kickChatTime(m.created_at);if(Number.isFinite(at)&&at>=Math.max(start,from)&&at<=to)rows.push({at,body:m.content});}
   if(page.snapshotOnly||oldest<=Math.max(start,from)||recentComments(rows,Math.max(start,from),to,{limit,viewer}).length>=limit)break;
   const next=typeof page.data.cursor==='string'?page.data.cursor:Number.isSafeInteger(page.data.cursor)?String(page.data.cursor):'';
   if(!items.length||!next||next.length>512||/[\x00-\x20\x7f]/.test(next)||next===cursor||visited.has(next))break;visited.add(cursor);cursor=next;
  }
 }else{
  const known=session.nicoIdentity611,age=Date.now()-Number(known?.verifiedAt);let endpoint=null;
  if(viewer&&known?.id===id&&known.start===start&&age>=0&&age<30000)try{const u=new URL(known.endpoint);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&/^([a-z0-9-]+\.)*live2\.nicovideo\.jp$/i.test(u.hostname)&&/^\/(?:unama\/)?wsapi\/v2\/watch\/\d+\/?$/.test(u.pathname))endpoint=u.href;}catch{}
  if(!endpoint){const detail=io.publicNicoDetail(await io.fetchBounded('https://live.nicovideo.jp/watch/'+id),id);
   if(!detail?.statisticsEndpoint)throw Error('no public session');
   if(viewer&&(!Number.isFinite(Date.parse(detail.startedAt))||Math.abs(Date.parse(detail.startedAt)-start)>1000))throw Error('stream identity mismatch');endpoint=detail.statisticsEndpoint;}
  const signal=AbortSignal.timeout(18000),feed=await messageServer(io,endpoint,signal);
  await readNicoSample(io,feed,signal,rows,from,to,limit,{viewer});if(viewer)to=Math.max(to,Date.now());
 }
 return recentComments(rows,Math.max(from,start),to,{limit,viewer});
 }catch(e){rateError(e);throw e;}
}
export async function messageServer(io,endpoint,signal){
 const response=await io.nicoFetchNoRedirect(endpoint,{headers:{Upgrade:'websocket',Origin:'https://live.nicovideo.jp'},signal});
 const ws=response.webSocket;
 if(!ws){await response.body?.cancel();if(response.status===429)throw Error('rate-limited');throw Error('comment feed unavailable');}
 return new Promise((resolve,reject)=>{
  let done=false;
  function finish(url){
   if(done)return;done=true;signal.removeEventListener('abort',abort);
   try{ws.close(1000,'report sample');}catch{}
   if(url)resolve(url);else reject(Error('comment feed unavailable'));
  }
  const abort=()=>finish();
  signal.addEventListener('abort',abort,{once:true});
  ws.addEventListener('close',abort);ws.addEventListener('error',abort);
  ws.addEventListener('message',e=>{
   if(done)return;
   try{
    const raw=typeof e.data==='string'?e.data:decode(new Uint8Array(e.data));
    if(raw.length>65536)return;
    const m=JSON.parse(raw);
    if(m.type==='ping')ws.send('{"type":"pong"}');
    if(m.type==='messageServer')finish(io.activityFeedUrl(m.data?.viewUri));
    if(m.type==='error'||m.type==='disconnect')finish();
   }catch{finish();}
  });
  try{ws.accept();ws.send(JSON.stringify(io.watchStartRequest()));}catch{finish();}
 });
}
export async function readNicoSample(io,view,signal,rows,from,to=Date.now(),limit=10,{viewer=false}={}){
 const fields=io.activityFields,stamp=b=>b instanceof Uint8Array?Number(fields(b).get(1))*1000:NaN,decodeUrl=b=>io.activityFeedUrl(decode(b));
 const parse=chunk=>{const meta=chunk.get(1),raw=chunk.get(2);if(!meta||!raw)return;const at=stamp(fields(meta).get(2)),msg=fields(raw),chat=msg.get(1)||msg.get(20);if(chat&&at>=from&&at<=(viewer?Math.max(to,Date.now()):to)&&rows.length<1200)rows.push({at,body:decode(fields(chat).get(1))});};
 const segments=new Map(),backs=new Map(),seen=new Set();let cursor=null,readOk=false,viewerReads=0;
 const readView=async at=>{
  const u=new URL(view.href);u.searchParams.set('at',String(at));
  try{for await(const e of io.activityFrames(u,AbortSignal.any([signal,AbortSignal.timeout(3500)]))){
   for(const tag of [1,3])if(e.has(tag)){const seg=fields(e.get(tag)),url=decodeUrl(seg.get(3)),start=stamp(seg.get(1)),end=stamp(seg.get(2));if(url&&Number.isFinite(end)&&end>=from&&(!Number.isFinite(start)||start<=(viewer?Math.max(to,Date.now()):to))&&end<=Date.now()+120000)segments.set(url.href,{url,start,end});}
   if(e.has(2)){const tail=fields(e.get(2)),end=stamp(tail.get(1));let url=null;try{if(tail.has(2))url=decodeUrl(fields(tail.get(2)).get(1));}catch{}if(url&&Number.isFinite(end)&&end>=from&&end<=Date.now()+5000)backs.set(url.href,{end,url});}
   if(e.has(4)){cursor=Number(fields(e.get(4)).get(1));break;}if(segments.size>=8)break;
  }}catch(e){rateError(e);if(signal.aborted&&!segments.size&&!backs.size)throw e;}
 };
 const readSegments=async()=>{for(const {url} of [...segments.values()].sort((a,b)=>b.end-a.end).filter(x=>!seen.has(x.url.href)).slice(0,3)){if(signal.aborted||viewer&&viewerReads>=2)break;if(viewer)viewerReads++;seen.add(url.href);try{for await(const chunk of io.activityFrames(url,signal)){parse(chunk);if(viewer&&rows.length>=limit)break;}readOk=true;if(viewer&&rows.length>=limit)break;}catch(e){rateError(e);}}};
 await readView('now');await readSegments();
 if(rows.length<(viewer?1:limit)&&!signal.aborted){for(const {url} of [...backs.values()].sort((a,b)=>b.end-a.end).slice(0,1)){let next=url;for(let i=0;i<2&&next&&!signal.aborted&&rows.length<limit;i++){if(seen.has(next.href))break;seen.add(next.href);let oldest=Infinity;try{const packet=fields(await io.activityBytes(next,signal),1,b=>{const chunk=fields(b);if(chunk.has(1)){const at=stamp(fields(chunk.get(1)).get(2));if(Number.isFinite(at))oldest=Math.min(oldest,at);}parse(chunk);});readOk=true;if(oldest<=from||!packet.has(2))break;next=decodeUrl(fields(packet.get(2)).get(1));}catch(e){rateError(e);break;}}}}
 if(rows.length<(viewer?1:limit)&&!signal.aborted){const at=Math.floor(from/1000),now=Math.floor(Date.now()/1000);if(Number.isSafeInteger(at)&&at>=now-900&&at<=now+2){await readView(at);await readSegments();}if(!readOk&&!segments.size&&Number.isSafeInteger(cursor)&&cursor>=now-900&&cursor<=now+2&&!signal.aborted){await readView(cursor);await readSegments();}}
 if(!readOk&&!rows.length)throw Error('comment feed unavailable');
}
