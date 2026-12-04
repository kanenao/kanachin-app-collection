'use strict';
// Loopback-only preview. No new public endpoint or modification of the stable server.
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const {buildFollowerBoard}=require('./follower-board.cjs');
const MAX=128*1024*1024;
async function readArchive(file){
 const fd=await fs.open(file,'r');
 try{
  const stat=await fd.stat();if(!stat.isFile()||stat.size>MAX)throw Error('archive size');
  const raw=await fd.readFile();if(raw.length>MAX)throw Error('archive size');
  return JSON.parse(raw.toString('utf8'));
 }finally{await fd.close();}
}
function createBoardService({load,html,clock=Date.now,interval=60000}){
 if(typeof load!=='function'||typeof html!=='string'||!Number.isSafeInteger(interval)||interval<1000)throw Error('invalid service options');
 let cached=null,pending=null,timer=null;
 function refresh(){
  if(pending)return pending;
  pending=Promise.resolve().then(load).then(snapshot=>{
   const now=clock(),feed=buildFollowerBoard(snapshot,{now});
   const rows=Object.values(feed.boards).flatMap(p=>Object.values(p).flatMap(g=>g.rows));
   // A cached board expires when its oldest included observation becomes stale.
   const expires=Math.min(now+interval*2,...rows.map(r=>r.observedAt+6*3600000));
   cached={body:JSON.stringify(feed),expires};return true;
  }).catch(()=>{cached=null;return false;}).finally(()=>{pending=null;});
  return pending;
 }
 function respond(req,res){
  const host=req.headers.host||'';
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
  const send=(status,body,type='application/json; charset=utf-8',extra={})=>{res.writeHead(status,{...headers,'Content-Type':type,...extra});res.end(body);};
  if(!/^127\.0\.0\.1(?::\d{1,5})?$/.test(host)||req.headers.origin&&req.headers.origin!=='http://'+host)return send(403,'{"status":"forbidden"}');
  if(req.method!=='GET')return send(405,'{"status":"method-not-allowed"}',undefined,{Allow:'GET'});
  if(req.url==='/')return send(200,html,'text/html; charset=utf-8');
  if(req.url!=='/api/follower-board')return send(404,'{"status":"not-found"}');
  if(!cached||clock()>=cached.expires)return send(503,'{"status":"unavailable"}');
  return send(200,cached.body);
 }
 const server=http.createServer(respond);server.requestTimeout=10000;server.headersTimeout=5000;
 async function start(port=0){
  if(!Number.isSafeInteger(port)||port<0||port>65535)throw Error('invalid port');
  await refresh();
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.removeListener('error',reject);resolve();});});
  timer=setInterval(refresh,interval);timer.unref?.();return server.address().port;
 }
 async function close(){if(timer)clearInterval(timer);if(server.listening)await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
 return {start,close,refresh,respond};
}
async function main(){
 const file=process.argv[2],port=Number(process.argv[3]||31995);
 if(!file)throw Error('usage: follower-preview-server.cjs archive.json [port]');
 const html=await fs.readFile(path.join(__dirname,'follower-board.html'),'utf8');
 const service=createBoardService({load:()=>readArchive(file),html});
 const actual=await service.start(port);console.log('Local follower preview: http://127.0.0.1:'+actual+'/');
}
if(require.main===module)main().catch(e=>{console.error('Preview server failed:',e.message);process.exitCode=1;});
module.exports={createBoardService,readArchive};
