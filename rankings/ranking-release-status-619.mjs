// Public release announcement. Fixed repository URL, no caller-controlled upstream.
const MANIFEST619='https://raw.githubusercontent.com/kanenao/kanachin-app-collection/main/live-ranking-updates/manifest.json';
export function manifestVersion619(d){
 if(d?.schema!==1||d.channel!=='stable'||typeof d.version!=='string'||!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(d.version)||d.bundle!=='v'+d.version+'.json'||typeof d.sha256!=='string'||!(/^[a-f0-9]{64}$/).test(d.sha256))return null;
 return 'hybrid-v'+d.version;
}
export async function rankingReleaseStatus619(request,{fetcher=fetch,cache=globalThis.caches?.default,clock=Date.now,bundledManifest=null}={}){
 const url=new URL(request.url),reply=(body,code=200)=>new Response(JSON.stringify(body),{status:code,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
 if(request.method!=='GET'||url.search)return reply({status:'error'},request.method!=='GET'?405:400);
 const key=new Request(new URL('/__cache/ranking-release-619',url.origin)),now=clock();
 try{const r=await cache?.match(key),d=r&&await r.json();if(d?.schema===1&&['ok','unavailable'].includes(d.status)&&Number.isSafeInteger(d.checkedAt)&&d.checkedAt<=now&&now-d.checkedAt<(d.status==='ok'?60000:15000)&&(d.status==='unavailable'||/^hybrid-v\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(d.stableVersion)))return reply(d);}catch{}
 let out={schema:1,status:'unavailable',checkedAt:now,stableVersion:null};
 try{
  const r=await fetcher(MANIFEST619,{headers:{accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(5000)});
  if(!r.ok||!r.body||Number(r.headers.get('content-length')||0)>4096)throw Error('manifest unavailable');
  const reader=r.body.getReader(),dec=new TextDecoder();let bytes=0,raw='';
  try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>4096){await reader.cancel();throw Error('manifest size');}raw+=dec.decode(value,{stream:true});}raw+=dec.decode();}finally{reader.releaseLock();}
  const stableVersion=manifestVersion619(JSON.parse(raw));if(!stableVersion)throw Error('manifest invalid');
  out={schema:1,status:'ok',stableVersion,checkedAt:clock(),source:'live-manifest'};
 }catch{}
 // The deployment checkout includes the exact stable manifest. When the live
 // GitHub fetch is unavailable, this proves the release in the current Web
 // build, not that no newer release exists upstream.
 if(out.status!=='ok'){const stableVersion=manifestVersion619(bundledManifest);if(stableVersion)out={schema:1,status:'ok',stableVersion,checkedAt:clock(),source:'web-build-manifest'};}
 try{await cache?.put(key,new Response(JSON.stringify(out),{headers:{'content-type':'application/json','cache-control':'public, max-age='+(out.status==='ok'?60:15)}}));}catch{}
 return reply(out);
}
