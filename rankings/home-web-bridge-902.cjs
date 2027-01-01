'use strict';
// Existing home collector integration. The frontend is a separate loopback service.
function createHomeWebBridge902({fetchImpl=globalThis.fetch,port=3005,enabled=()=>process.env.HOME_WEB_ENABLE!=='0'}={}){
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('invalid fixed frontend port');
 const origin='http://127.0.0.1:'+port,cloud='https://kanachin-app-collection.kanenao0224.workers.dev',prefix='/_home-web';
 const pages=new Set(['/dashboard','/rankings/next','/rankings/next/','/rankings/next/niconico','/rankings/next/kick','/rankings/next/combined','/rankings/creator-search','/rankings/thumb-history','/rankings/kick-program-archive','/rankings/nico-gift-encyclopedia']);
 const apis=new Set(['annual-ranking','nico-annual-support','listener-gifts','listener-gifts-detail','gift-usage','gift-usage-detail','creator-achievements','creator-official-recovery','creator-records','creator-daily','creator-gifts','creator-search','creator-insights','creator-official-ranks','kick-raid-archive','kick-raid-commands','kick-growth-archive','kick-viewer-rank-archive','kick-viewer-observations','home-ranking-data','home-ranking-status','home-ranking-thumbnail','nico-gift-news','nico-gift-events','kick-gift-news','kick-gift-ranking','kick-program-archive','thumb-history','thumb-history-image','live-thumbnail','ranking-ui-version','ranking-release-status','health','creator-official-history','gift-author-metadata','jma-earthquake','kick-events','kick-followers','kick-team-rosters','kick-walking-2026','kick-walking-weather','kickbans-reference','live-ai-desk','live-ai-reviewed','live-profile','national-weather','nico-active-event-rankings','nico-campaign-details','nico-epg','nico-event-cards','nico-live-counts','nico-public-profiles','ranking-fallback','viewer-comments','viewer-embed-status','ranking-page']);
 const asset=p=>/^\/assets\/event-badges-335\/[A-Za-z0-9_-]+\.webp$/.test(p);
 const allowedCreator=p=>/^\/rankings\/creator\/(?:nico|kick)\/[A-Za-z0-9_-]{1,40}$/.test(p);
 function rewrite(html){
  // Only quoted relative API URLs from the trusted bundled V23. The prefix prevents
  // mounted browser requests from colliding with the collector's own API calls.
  return html.replace(/(["'\x60])\/api\/([a-zA-Z0-9_-]+)/g,(all,q,p)=>apis.has(p)?q+prefix+'/api/'+p:all)
   .replace(/(["'\x60])(\/KANACHINTV)(?=[?/"'\x60]|$)/g,(all,q,p)=>q+cloud+p)
   .replace(/(["'\x60])(\/rankings\/(?:board|admin|nico-award-2026|kouhaku-2026-setlist|kick-walking-2026))(?=[?/"'\x60]|$)/g,(all,q,p)=>q+cloud+p);
 }
 function target(u){
  if(!enabled())return null;const p=u.pathname;
  if(p==='/dashboard'&&(u.searchParams.get('view')==='classic'||u.searchParams.get('embed')==='1'))return null;
  if(u.search.length>2000)return null;
  if(p.startsWith(prefix+'/api/')){const api=p.slice((prefix+'/api/').length);return apis.has(api)?{path:'/api/'+api,kind:'api',api}:null;}
  if(pages.has(p)||allowedCreator(p))return {path:p,kind:'page'};
  if(asset(p))return {path:p,kind:'asset'};

  return null;
 }
 let failuresUntil=0,active=0,ready=false,probeAt=0,probing=false;
 function probe(){
  if(probing||Date.now()-probeAt<10000)return;
  probing=true;probeAt=Date.now();
  Promise.resolve().then(()=>fetchImpl(origin+'/dashboard',{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(1500)})).then(r=>{ready=r.status===200&&r.headers.get('x-home-frontend')==='v23-shared-readonly'&&/^text\/html\b/i.test(r.headers.get('content-type')||'');}).catch(()=>{ready=false;}).finally(()=>{probing=false;});
 }
 function write(res,status,headers,body,method){res.writeHead(status,headers);res.end(method==='HEAD'?undefined:body);}
 function unavailable(res,t,method){if(t.kind==='page')return write(res,302,{'cache-control':'no-store','location':'/dashboard?view=classic'},undefined,method);return write(res,503,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'},JSON.stringify({status:'unavailable',source:'home-frontend'}),method);}
 async function limited(res){const reader=res.body?.getReader();if(!reader)return Buffer.alloc(0);let total=0;const chunks=[];try{for(;;){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>5*1024*1024){await reader.cancel();throw Error('response too large');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}return Buffer.concat(chunks,total);}
 async function relay(req,res,u,t){
  let method=req.method;
  
  if(t.api==='ranking-page'){const v=u.searchParams.get('rankView');return write(res,302,{'cache-control':'no-store',location:'/dashboard?view=classic'+(['nico','kick'].includes(v)?'&rankView='+v:'')},undefined,method);}
  // During sidecar failure, don't delay or disturb the original JSON collector/health.
  if(Date.now()<failuresUntil||active>=12)return unavailable(res,t,method);
  active++;
  try{
   const r=await fetchImpl(origin+t.path+u.search,{method,redirect:'manual',headers:{accept:String(req.headers.accept||'*/*').slice(0,200)},signal:AbortSignal.timeout(t.kind==='page'?3500:12000)});
   if(t.kind==='page'&&r.status===200&&r.headers.get('x-home-frontend')!=='v23-shared-readonly')throw Error('frontend marker mismatch');
   if(r.status>=300&&r.status<400){const loc=r.headers.get('location')||'';if(!(loc.startsWith(cloud+'/')||/^\/(?!\/)(?:rankings\/|dashboard(?:\?|$))/.test(loc)))throw Error('unexpected redirect');return write(res,r.status,{'cache-control':'no-store',location:loc},undefined,method);}
   const type=r.headers.get('content-type')||'';
   if(t.kind==='page'&&(r.status!==200||!/^text\/html\b/i.test(type)))throw Error('frontend page unavailable');
   if(!/^(?:text\/html|application\/json|image\/(?:jpeg|png|webp))(?:;|$)/i.test(type)&&r.status===200)throw Error('unexpected content type');
   const headers={'cache-control':t.kind==='asset'?'public,max-age=86400':'no-store','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'};
   for(const h of ['content-type','content-security-policy','x-home-frontend','x-ranking-source']){const v=r.headers.get(h);if(v)headers[h]=v;}
   const body=method==='HEAD'?undefined:await limited(r);
   if(t.kind==='page'&&body){const text=body.toString('utf8');if(!text.includes('<html')||!text.includes('KANACHIN'))throw Error('unexpected frontend page');return write(res,r.status,headers,Buffer.from(rewrite(text)),method);}
   write(res,r.status,headers,body,method);
  }catch{ready=false;failuresUntil=Date.now()+3000;unavailable(res,t,method);}finally{active--;}
 }
 return function bridge(req,res,u){
  if(!['GET','HEAD'].includes(req.method))return false;
  const t=target(u);if(!t)return false;
  probe();
  if((!ready||Date.now()<failuresUntil)&&u.pathname==='/dashboard')return false; // live collector/old dashboard unchanged
  if(!ready||Date.now()<failuresUntil){unavailable(res,t,req.method);return true;}
  relay(req,res,u,t).catch(()=>{if(!res.headersSent)unavailable(res,t,req.method);else res.destroy();});
  return true;
 };
}
function patchHomeWeb902(source){
 const at='const p=u.pathname;';if(source.split(at).length!==2)throw Error('home web route anchor mismatch');
 return source.replace(at,at+"if(require('./image-relay.cjs').bridgeHomeWeb902(req,res,u))return;");
}
module.exports={createHomeWebBridge902,patchHomeWeb902};
