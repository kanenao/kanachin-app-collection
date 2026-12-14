// Local-only MediaMTX status bridge; no OBS password, stream key or video is transmitted.
import {readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateTvState} from '../../rankings/independent-tv.mjs';
const LOCAL='http://127.0.0.1:9997/v3/paths/list',METRICS='http://127.0.0.1:9998/metrics?type=hls_sessions&path=tv',INTERVAL=10000,MAX=32768;
export function pathStatus(doc,now){
 if(!doc||!Number.isSafeInteger(doc.itemCount)||doc.itemCount<0||!Number.isSafeInteger(doc.pageCount)||doc.pageCount<0||doc.pageCount>1||!Array.isArray(doc.items)||doc.items.length!==doc.itemCount||doc.items.length>100)return null;
 const rows=doc.items.filter(r=>r?.name==='tv');if(rows.length>1)return null;
 if(!rows.length)return {live:false,startedAt:null};
 const r=rows[0];if(r.online===false)return {live:false,startedAt:null};
 if(r.online!==true||r.available!==true||r.source?.type!=='rtmpConn')return null;
 const startedAt=Date.parse(r.onlineTime);if(!Number.isSafeInteger(startedAt)||startedAt<=0||startedAt>now)return null;
 return {live:true,startedAt};
}
// Aggregate sessions only; never collect or transmit client identifiers.
export function hlsSessionCount(text){
 if(typeof text!=='string'||text.length>MAX)return null;
 const lines=text.split(/\r?\n/).filter(l=>/^hls_sessions\{path="tv"\}(?:\s|$)/.test(l));
 if(lines.length!==1)return null;
 const match=/^hls_sessions\{path="tv"\}\s+(\d{1,7})\s*$/.exec(lines[0]);
 if(!match)return null;const n=Number(match[1]);return Number.isSafeInteger(n)&&n<=1000000?n:null;
}
export function makeTvPayload(status,metadata,now,viewerSessions=null){
 if(!status||!metadata||!Array.isArray(metadata.schedule)||metadata.schedule.length>48)return null;
 const planned=metadata.scheduleSource==='obs-planned-clock';
 const fresh=!planned||(Number.isSafeInteger(metadata.generatedAt)&&metadata.generatedAt<=now&&now-metadata.generatedAt<90000);
 const schedule=fresh?metadata.schedule.filter(p=>p&&Number.isSafeInteger(p.to)&&p.to>now):[];
 const current=schedule.find(p=>p.from<=now&&now<p.to);
 const title=planned?(current?'予定：'+current.title:'KANACHIN TV（OBS送出）'):(current?.title??metadata.title??'KANACHIN TV');
 return validateTvState({schema:1,observedAt:now,live:status.live,startedAt:status.startedAt,title:status.live?title:'放送停止',schedule,viewerSessions,cruise:status.live&&!planned?metadata.cruise:null},now);
}
export function statusEndpoint(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.pathname==='/api/independent-tv'?u.href:null;}catch{return null;}
}
async function boundedJson(res){
 const text=await res.text();if(text.length>MAX)throw Error('response size');return JSON.parse(text);
}
export async function bridgeTick({fetcher=globalThis.fetch,clock=Date.now,metadata=async()=>({title:'KANACHIN TV',schedule:[]}),endpoint=null,token=null,publish=false}={}){
 if(publish&&(!statusEndpoint(endpoint)||typeof token!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(token)))return {status:'unconfigured'};
 let payload;
 try{
  // Read metadata before sampling so a delayed file read cannot extend the life of an old LIVE observation.
  const meta=await metadata();
  const readStatus=async()=>{
   const r=await fetcher(LOCAL,{redirect:'error',signal:AbortSignal.timeout(4000),cache:'no-store'});
   if(!r.ok)return {status:null,error:'source-unavailable'};
   const doc=await boundedJson(r),observedAt=clock(),status=pathStatus(doc,observedAt);
   return {status,observedAt,error:status?null:'source-invalid'};
  };
  let sample=await readStatus(),viewerSessions=null;
  if(!sample.status)return {status:sample.error};
  if(sample.status.live){
   let count=null,observedAt=null;
   try{
    const mr=await fetcher(METRICS,{redirect:'error',signal:AbortSignal.timeout(2500),cache:'no-store'});
    if(mr.ok){count=hlsSessionCount(await mr.text());observedAt=clock();}
   }catch{/* optional metric; never substitute a count */}
   // Always recheck after the scrape attempt, even when it failed or contained no metric.
   // A failed mandatory recheck must not fall through to publishing the old LIVE state.
   const current=await readStatus();
   if(!current.status)return {status:current.error};
   if(count!==null&&current.status.live&&current.status.startedAt===sample.status.startedAt&&observedAt>=sample.observedAt&&observedAt<=current.observedAt)viewerSessions={source:'mediamtx-hls-sessions',count,observedAt};
   sample=current;
  }
  const now=clock();
  if(now<sample.observedAt||now-sample.observedAt>=15000)return {status:'source-unavailable'};
  payload=makeTvPayload(sample.status,meta,sample.observedAt,viewerSessions);if(!payload)return {status:'source-invalid'};
 }catch{return {status:'source-unavailable'};}
 if(!publish)return {status:'dry-run',payload};
 try{
  const r=await fetcher(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(payload)});
  if(!r.ok)return {status:r.status===409?'older-or-duplicate':'publish-failed'};
  const ack=await boundedJson(r);return {status:ack.status==='accepted'?'accepted':'publish-failed',live:payload.live};
 }catch{return {status:'publish-failed'};}
}
async function loadMetadata(file){
 if(!file)return {title:'KANACHIN TV',schedule:[]};
 const s=await stat(file);if(!s.isFile()||s.size>MAX)throw Error('metadata size');
 return JSON.parse(await readFile(file,'utf8'));
}
export async function main(args=process.argv.slice(2),env=process.env){
 if(args.some(x=>!['--publish','--once'].includes(x)))throw Error('Usage: node status-bridge.mjs [--publish] [--once]');
 const publish=args.includes('--publish'),endpoint=env.INDEPENDENT_TV_STATUS_ENDPOINT,token=env.INDEPENDENT_TV_TOKEN;
 if(publish&&(!statusEndpoint(endpoint)||!token||!/^[A-Za-z0-9_-]{32,128}$/.test(token)))throw Error('Set explicit HTTPS status endpoint and token');
 let stopped=false;const stop=()=>{stopped=true;};process.once('SIGINT',stop);process.once('SIGTERM',stop);
 try{do{
  const r=await bridgeTick({publish,endpoint,token,metadata:()=>loadMetadata(env.INDEPENDENT_TV_METADATA_FILE)});
  console.log(new Date().toISOString(),r.status,r.payload?.live===true||r.live===true?'LIVE':'');
  if(args.includes('--once')){if(!['accepted','dry-run'].includes(r.status))process.exitCode=1;break;}
  if(!stopped)await new Promise(r=>setTimeout(r,INTERVAL));
 }while(!stopped);}finally{process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(()=>{console.error('Independent TV bridge configuration or startup failed');process.exitCode=1;});
