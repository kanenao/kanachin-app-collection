'use strict';
// A worker thread owns the V23 frontend: no second manual startup, no fixed
// frontend port, and never changes the collector's fetch globals or storage.
function createManagedHomeWeb905({createBridge,workerSource,sha256,filename,dir=__dirname,collectorPort=Number(process.env.RANKING_PORT||3001),enabled=()=>process.env.HOME_WEB_ENABLE!=='0',offline=()=>process.env.RANKING_OFFLINE_TEST==='1',retryMs=120000}={}){
 const {Worker}=require('node:worker_threads');
 let worker=null,bridge=null,retryAt=0,deadline=null;
 function stop(w){if(w!==worker)return;clearTimeout(deadline);deadline=null;bridge=null;worker=null;retryAt=Date.now()+retryMs;w.terminate().catch(()=>{});}
 function start(){
  if(worker||Date.now()<retryAt||!enabled())return;
  try{
   const w=new Worker(workerSource,{eval:true,workerData:{sha256,filename,dir,collectorPort,offline:offline()},resourceLimits:{maxOldGenerationSizeMb:192,maxYoungGenerationSizeMb:32}});
   worker=w;w.unref();deadline=setTimeout(()=>stop(w),45000);deadline.unref();
   w.on('message',message=>{if(w!==worker)return;if(message?.type==='ready'&&Number.isInteger(message.port)&&message.port>=1024&&message.port<=65535){clearTimeout(deadline);deadline=null;bridge=createBridge({port:message.port,enabled,initiallyReady:true});}else if(message?.type==='failed')stop(w);});
   w.on('error',()=>stop(w));w.on('exit',()=>stop(w));
  }catch{retryAt=Date.now()+retryMs;}
 }
 return function managed(req,res,u){
  if(!enabled())return false;
  // The existing health check can warm the frontend without blocking it.
  // Direct dashboard visits also trigger initialization if health checks are absent.
  if(['GET','HEAD'].includes(req.method)&&((u.pathname==='/health'&&u.searchParams.get('summary')==='1')||(u.pathname==='/dashboard'&&u.searchParams.get('view')!=='classic'&&u.searchParams.get('embed')!=='1')||/^\/rankings\/next(?:\/|$)/.test(u.pathname)))start();
  if(bridge)return bridge(req,res,u);
  if(/^\/rankings\/next(?:\/|$)/.test(u.pathname)&&['GET','HEAD'].includes(req.method)){res.writeHead(302,{'location':'/dashboard?view=classic','cache-control':'no-store'});res.end();return true;}
  return false;
 };
}
module.exports={createManagedHomeWeb905};
