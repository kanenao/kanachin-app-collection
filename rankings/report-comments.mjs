// Collect a short public sample only while a signed-in operator is reporting.
// The ranking counters, WebSocket sessions and message storage are independent.
const decode=b=>b instanceof Uint8Array?new TextDecoder().decode(b):'';
function cleanMessage(text){
 if(typeof text!=='string')return '';
 return text.normalize('NFKC').replace(/https?:\/\/\S+|\S+@\S+|@[\w.-]+|\d[0-9 -]{6,}\d|\[emote:[^\]]*\]/gi,' ')
  .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]+/g,' ').trim().slice(0,64);
}
export function recentComments(rows,from,to){
 const texts=new Set(),out=[];
 for(const x of rows.filter(r=>r.at>=from&&r.at<=to).sort((a,b)=>b.at-a.at)){
  const body=cleanMessage(x.body);
  if(!body||texts.has(body))continue;
  texts.add(body);out.push({at:x.at,body});
  if(out.length>=10)break;
 }
 return out.reverse();
}
export async function reportComments(session,io){
 const {p,id,start,from,to}=session;
 const rows=[];
 if(p==='kick'){
  const read=async url=>JSON.parse(await io.fetchBounded(url,{headers:{accept:'application/json'}},1048576));
  const channel=await read('https://kick.com/api/v2/channels/'+encodeURIComponent(id));
  const identity=io.kickVerifiedIdentity(channel,{id,startedAt:new Date(start).toISOString()});
  const page=await io.readKickHistoryPage(identity,'',read);
  for(const m of page?.data?.messages||[]){
   if(!m||m.deleted_at||m.is_deleted||m.type&&!['message','reply'].includes(m.type))continue;
   if(m.chatroom_id!=null&&String(m.chatroom_id)!==identity.room)continue;
   rows.push({at:io.kickChatTime(m.created_at),body:m.content});
  }
 }else{
  const detail=io.publicNicoDetail(await io.fetchBounded('https://live.nicovideo.jp/watch/'+id),id);
  if(!detail?.statisticsEndpoint)throw Error('no public session');
  const signal=AbortSignal.timeout(11500);
  const feed=await messageServer(io,detail.statisticsEndpoint,signal);
  await readNicoSample(io,feed,signal,rows,from);
 }
 return recentComments(rows,Math.max(from,start),to);
}
async function messageServer(io,endpoint,signal){
 const response=await io.nicoFetchNoRedirect(endpoint,{headers:{Upgrade:'websocket',Origin:'https://live.nicovideo.jp'},signal});
 const ws=response.webSocket;
 if(!ws){await response.body?.cancel();throw Error('no socket');}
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
export async function readNicoSample(io,view,signal,rows,from){
 const fields=io.activityFields,stamp=b=>b instanceof Uint8Array?Number(fields(b).get(1))*1000:NaN;
 const parse=chunk=>{
  const meta=chunk.get(1),raw=chunk.get(2);
  if(!meta||!raw)return;
  const at=stamp(fields(meta).get(2)),msg=fields(raw),chat=msg.get(1)||msg.get(20);
  if(chat&&at>=from&&rows.length<1200)rows.push({at,body:decode(fields(chat).get(1))});
 };
 const segments=new Map();let back=null;
 view.searchParams.set('at','now');
 try{
  for await(const e of io.activityFrames(view,AbortSignal.any([signal,AbortSignal.timeout(4000)]))){
   for(const tag of [1,3])if(e.has(tag)){
    const seg=fields(e.get(tag)),url=io.activityFeedUrl(decode(seg.get(3))),end=stamp(seg.get(2));
    if(url&&end>=from)segments.set(url.href,{url,end});
   }
   if(e.has(2)){
    const tail=fields(e.get(2));
    if(stamp(tail.get(1))>=from)back=io.activityFeedUrl(decode(tail.get(2)));
   }
   if(e.has(4)||segments.size>=3)break;
  }
 }catch{if(!segments.size&&!back)throw Error('no segment');}
 for(const {url} of [...segments.values()].sort((a,b)=>b.end-a.end).slice(0,2)){
  try{for await(const chunk of io.activityFrames(url,signal))parse(chunk);}catch{}
 }
 if(back&&rows.length<10){
  try{fields(await io.activityBytes(back,signal),1,b=>parse(fields(b)));}catch{}
 }
}
