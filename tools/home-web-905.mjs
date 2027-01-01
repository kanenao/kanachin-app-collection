// Candidate: same V23 frontend and archive adapters as Cloudflare, isolated from the collector.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
const root=import.meta.url.startsWith('file:')?resolve(dirname(fileURLToPath(import.meta.url)),'..'):process.cwd();
const publicHome='https://kane-nao.tail7d733c.ts.net',publicWeb='https://kanachin-app-collection.kanenao0224.workers.dev';
const localPage=new Set(['/','/dashboard','/rankings','/rankings/next','/rankings/next/','/rankings/next/niconico','/rankings/next/kick','/rankings/next/combined','/rankings/creator-search','/rankings/thumb-history','/rankings/kick-program-archive','/rankings/nico-gift-encyclopedia']);
const archiveApi=new Set(['annual-ranking','nico-annual-support','listener-gifts','listener-gifts-detail','gift-usage','gift-usage-detail','creator-achievements','creator-official-recovery','creator-records','creator-daily','creator-gifts','creator-search','creator-insights','creator-official-ranks','kick-raid-archive','kick-raid-commands','kick-growth-archive','kick-viewer-rank-archive','kick-viewer-observations']);
const homeApi=new Set(['/api/home-ranking-data','/api/home-ranking-status','/api/home-ranking-thumbnail','/api/nico-gift-news','/api/nico-gift-events','/api/kick-gift-news','/api/kick-gift-ranking','/api/kick-events','/api/kick-program-archive','/api/thumb-history','/api/thumb-history-image','/api/live-thumbnail','/api/ranking-ui-version','/api/ranking-release-status','/api/health',...Array.from(archiveApi,p=>'/api/'+p)]);
// These depend on the existing public service or its bindings; no new local collector.
const webApi=new Set(['/api/creator-official-history','/api/gift-author-metadata','/api/jma-earthquake','/api/kick-followers','/api/kick-team-rosters','/api/kick-walking-2026','/api/kick-walking-weather','/api/kickbans-reference','/api/live-ai-desk','/api/live-ai-reviewed','/api/live-profile','/api/national-weather','/api/nico-active-event-rankings','/api/nico-campaign-details','/api/nico-epg','/api/nico-event-cards','/api/nico-live-counts','/api/nico-public-profiles','/api/ranking-fallback','/api/viewer-comments','/api/viewer-embed-status']);
const homePaths=new Set(['/health','/api/rankings/compact','/api/nico-gift-news','/api/nico-gift-events','/api/kick-gift-news','/api/kick-gift-ranking','/api/kick-program-archive','/api/kick-events','/api/thumbnail','/api/live-thumbnail','/api/thumb-history','/api/thumb-history-image',...Array.from(archiveApi,p=>'/api/home-archive/'+p)]);
const json=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const unavailable=()=>json({status:'unavailable',reason:'source-unavailable'},503);
function boundedCache({maxEntries=160,maxBytes=32*1024*1024,maxResponse=4*1024*1024}={}){
 const rows=new Map(); let size=0;
 const drop=k=>{const old=rows.get(k);if(old){size-=old.body.byteLength;rows.delete(k);}};
 const key=req=>typeof req==='string'?req:req.url;
 return {async match(req){const k=key(req),v=rows.get(k);if(!v)return undefined;if(v.until<=Date.now()){drop(k);return undefined;}return new Response(v.body.slice(0),{status:v.status,headers:v.headers});},
 async put(req,res){if(res.status!==200)return;const age=Number(res.headers.get('cache-control')?.match(/(?:^|,)\s*max-age=(\d+)/)?.[1]||0);if(!age)return;const body=await res.arrayBuffer();if(body.byteLength>maxResponse)return;const k=key(req);drop(k);while(rows.size>=maxEntries||size+body.byteLength>maxBytes){const old=rows.keys().next().value;if(old===undefined)return;drop(old);}rows.set(k,{body,status:res.status,headers:Array.from(res.headers),until:Date.now()+Math.min(age,900)*1000});size+=body.byteLength;},async delete(req){drop(key(req));return true;}};
}
async function readLimited(r,max=4*1024*1024){
 const reader=r.body?.getReader();if(!reader)throw Error('empty upstream');
 const chunks=[];let size=0;try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Error('upstream too large');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
 return Buffer.concat(chunks,size);
}
function loopbackOrigin(port){if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('invalid collector port');return 'http://127.0.0.1:'+port;}
export async function buildSharedWorker902(base=root){
 const {build}=await import('esbuild');
 const result=await build({entryPoints:[resolve(base,'worker.js')],bundle:true,keepNames:true,format:'esm',platform:'node',loader:{'.html':'text'},plugins:[{name:'no-durable-objects-home-readonly',setup(b){
 b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'cloudflare:workers',namespace:'readonly'}));
 b.onLoad({filter:/.*/,namespace:'readonly'},()=>({contents:'export class DurableObject { constructor(){throw Error("read-only home frontend")} } export class WorkerEntrypoint { constructor(){throw Error("read-only home frontend")} }',loader:'js'}));
 }}],write:false});
 return result.outputFiles[0].text;
}
export async function createHomeWeb902({base=root,collectorPort=3001,fetchImpl=globalThis.fetch,webFallback=false,buildCode,assetBytes}={}){
 const home=loopbackOrigin(collectorPort),cache=boundedCache(),webCache=boundedCache({maxEntries:80,maxBytes:16*1024*1024}),pending=new Map();
 const originalFetch=globalThis.fetch,originalCaches=globalThis.caches;
 let minute=-1,minuteCount=0,day=-1,dayCount=0;
 // This service is a separate Node process. No cookies/authorization, external arbitrary URLs,
 // collector write endpoints or Cloudflare durable-object writes are permitted.
 globalThis.caches={default:cache};
 globalThis.fetch=async (input,init={})=>{
  const u=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);
  if(u.origin!==publicHome||!homePaths.has(u.pathname)||u.search.length>2000||String(init.method||input?.method||'GET').toUpperCase()!=='GET')throw Error('blocked non-home read');
  const target=new URL(u.pathname+u.search,home);
  return fetchImpl(target,{method:'GET',headers:{accept:new Headers(init.headers).get('accept')||'application/json'},redirect:'manual',signal:AbortSignal.timeout(12000)});
 };
 let worker;
 try{
  const code=buildCode??await buildSharedWorker902(base);
  worker=(await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).default;
 }catch(e){globalThis.fetch=originalFetch;globalThis.caches=originalCaches;throw e;}
 const ctx={waitUntil(p){Promise.resolve(p).catch(()=>{});},exports:{}};
 const env={};
 async function externalRead(u){
  if(!webFallback)return unavailable();
  const key=new Request(publicWeb+u.pathname+u.search);
  const hit=await webCache.match(key);if(hit)return hit;
  if(pending.has(key.url))return (await pending.get(key.url)).clone();
  const now=Date.now(),m=Math.floor(now/60000),d=Math.floor(now/86400000);
  if(m!==minute){minute=m;minuteCount=0;}if(d!==day){day=d;dayCount=0;}
  if(pending.size>=4||minuteCount>=20||dayCount>=2000)return unavailable();
  minuteCount++;dayCount++;
  const job=(async()=>{try{
   const r=await fetchImpl(key.url,{method:'GET',headers:{accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(10000)});
   if(!r.ok||!/^application\/json\b/i.test(r.headers.get('content-type')||'')||!r.body)return unavailable();
   const buf=await readLimited(r);
   const answer=new Response(buf,{headers:{'content-type':'application/json; charset=utf-8','cache-control':'public, max-age=60','x-ranking-source':'cloudflare-public'}});
   await webCache.put(key,answer.clone());return answer;
  }catch{return unavailable();}})();pending.set(key.url,job);try{return (await job).clone();}finally{pending.delete(key.url);}
 }
 async function handle(request){
  const u=new URL(request.url);
  if(!['GET','HEAD'].includes(request.method))return json({status:'read-only'},405);
  if(u.search.length>2000)return json({status:'invalid-query'},400);
  if(u.pathname==='/dashboard'||u.pathname==='/'){u.pathname='/rankings/next';}
  // Public UI assets from the same checkout. No arbitrary paths.
  if(/^\/assets\/event-badges-335\/[A-Za-z0-9_-]+\.webp$/.test(u.pathname)){
   try{const body=assetBytes?Buffer.from(assetBytes[u.pathname]||'', 'base64'):await readFile(resolve(base,'.'+u.pathname));if(!body.length)return new Response(null,{status:404});return new Response(request.method==='HEAD'?null:body,{headers:{'content-type':'image/webp','cache-control':'public,max-age=86400','x-content-type-options':'nosniff'}});}catch{return new Response(null,{status:404});}
  }
  if(webApi.has(u.pathname)){if(request.method!=='GET')return new Response(null,{status:405});return externalRead(u);}
  if(!(localPage.has(u.pathname)||homeApi.has(u.pathname)||/^\/rankings\/creator\/(?:nico|kick)\/[A-Za-z0-9_-]{1,40}$/.test(u.pathname))){
   // Keep the existing cloud-only UI accessible without mirroring private admin interfaces or write APIs.
   if(/^\/KANACHINTV(?:\/[A-Za-z0-9_/-]{0,120})?$/.test(u.pathname)||/^\/rankings\/(?:board|admin|nico-award-2026|kouhaku-2026-setlist|kick-walking-2026)$/.test(u.pathname))return new Response(null,{status:302,headers:{location:publicWeb+u.pathname+u.search,'cache-control':'no-store'}});
   return json({status:'not-found'},404);
  }
  const safe=new Request(u.href,{method:request.method,headers:{accept:request.headers.get('accept')||'*/*'}});
  try{const r=await worker.fetch(safe,env,ctx);const h=new Headers(r.headers);h.set('x-home-frontend','v23-shared-readonly');return new Response(r.body,{status:r.status,headers:h});}
  catch{return unavailable();}
 }
 return {handle,close(){globalThis.fetch=originalFetch;globalThis.caches=originalCaches;}};
}
export async function startHomeWeb902({port=3005,...opts}={}){
 const app=await createHomeWeb902(opts);
 const server=createServer(async(req,res)=>{
  try{
   const boundPort=server.address()?.port||port;const url=new URL(req.url,'http://127.0.0.1:'+boundPort);
   if(url.origin!=='http://127.0.0.1:'+boundPort){res.writeHead(400);return res.end();}
   const r=await app.handle(new Request(url,{method:req.method,headers:{accept:req.headers.accept||'*/*'}}));
   res.writeHead(r.status,Object.fromEntries(r.headers));res.end(req.method==='HEAD'?undefined:Buffer.from(await r.arrayBuffer()));
  }catch{res.writeHead(503);res.end();}
 });
 try{await new Promise((yes,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',yes);});}catch(e){app.close();throw e;}
 server.once('close',()=>app.close());return server;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const port=Number(process.env.HOME_WEB_PORT||3005),collectorPort=Number(process.env.HOME_COLLECTOR_PORT||3001);
 let buildCode;
 try{const manifest=JSON.parse(await readFile(resolve(root,'home-web-build.json'),'utf8'));const raw=await readFile(resolve(root,'home-web-worker-902.mjs'));if(!/^[a-f0-9]{64}$/.test(manifest.sha256)||createHash('sha256').update(raw).digest('hex')!==manifest.sha256)throw Error('frontend package verification failed');buildCode=raw.toString('utf8');}
 catch(e){if(e.code!=='ENOENT')throw e;}
 await startHomeWeb902({port,collectorPort,webFallback:process.env.HOME_WEB_CLOUDFLARE_READS==='1',buildCode});console.log('Home V23 preview: http://127.0.0.1:'+port+'/dashboard (read-only; production routes unchanged)');
}
