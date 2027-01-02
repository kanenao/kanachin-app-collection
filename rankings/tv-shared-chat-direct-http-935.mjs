// Node adapter for the existing home server only. Not part of stable manifest.
// It does not create a server, DB, worker, port, or automatic route activation.
import { createDirectShared935 } from './tv-shared-chat-direct-935.mjs';
import { isIP } from 'node:net';
const HOME='https://kane-nao.tail7d733c.ts.net';
const prefix='/api/tv-shared-direct-v1/';
export function createDirectHomeHttp935({origin=HOME,enabled=()=>false,committed=()=>false,...deps}={}){
 const networkByRequest=new WeakMap();
 const direct=createDirectShared935({...deps,origin,enabled,committed,network:r=>networkByRequest.get(r)||null});
 let busy=0;
 return async function directHttp(req,res){
  if(typeof req.url!=='string'||!req.url.startsWith(prefix))return false;
  const send=(status,body,headers={})=>{if(!res.headersSent&&!res.destroyed){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers});res.end(body);}};
  // The external Host must be the exact configured TLS service. This is not
  // a trusted proxy-IP claim; forwarded host and forwarded client IP ignored.
  if(!enabled()||!committed()){send(503,'{"status":"paused"}');req.resume();return true;}
  if(req.headers.host!==new URL(origin).host||!['POST','OPTIONS'].includes(req.method)){send(403,'{"status":"denied"}');req.resume();return true;}
  if(busy>=8||Number(req.headers['content-length']||0)>2048){send(busy>=8?429:413,'{"status":"unavailable"}',{'retry-after':'30'});req.resume();return true;}
  busy++;const timer=setTimeout(()=>req.destroy(),5000);timer.unref?.();
  try{
   let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>2048){send(413,'{"status":"invalid"}');req.destroy();return true;}chunks.push(c);}
   const headers=new Headers();for(const name of ['origin','content-type','x-tv-chat-ticket','x-tv-chat-actor','access-control-request-method','access-control-request-headers']){const value=req.headers[name];if(typeof value==='string')headers.set(name,value);}
   const request=new Request(new URL(req.url,origin),{method:req.method,headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});
   // Use only actual socket address. Behind a trusted reverse proxy this may
   // group all clients together, conservatively throttling writes; never trust
   // a browser-supplied X-Forwarded-For/CF-Connecting-IP to bypass that limit.
   const remote=req.socket?.remoteAddress;if(typeof remote==='string'&&isIP(remote))networkByRequest.set(request,remote);
   const response=await direct(request);send(response.status,Buffer.from(await response.arrayBuffer()),Object.fromEntries(response.headers));
  }catch{send(503,'{"status":"unavailable"}');}finally{clearTimeout(timer);busy--;}
  return true;
 };
}
