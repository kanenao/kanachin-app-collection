'use strict';
// Independent local review daemon. No public routes or automatic publication.
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const {createReviewQueue}=require('./live-review-queue.cjs');
const {createWhisperReader}=require('./audio-edition.cjs');
const {createLocalSummarizer}=require('./local-ai-summary.cjs');
const MAX=4*1024*1024,MAX_AGE=60000;
async function readInput(file){
 const fd=await fs.open(file,'r');
 try{const st=await fd.stat();if(!st.isFile()||st.size>MAX)throw Error('input size');const raw=await fd.readFile();if(raw.length>MAX)throw Error('input size');return JSON.parse(raw.toString('utf8'));}
 finally{await fd.close();}
}
function createReviewService({queue,load,html,clock=Date.now,pollMs=5000}={}){
 if(!queue||typeof load!=='function'||typeof html!=='string'||!Number.isSafeInteger(pollMs)||pollMs<1000)throw Error('invalid service options');
 let active=false,reading=null,working=null,timer=null,lastInputAt=null,validUntil=null,state='waiting',closed=false;
 function reset(){state='waiting';lastInputAt=null;validUntil=null;queue.sync({observations:[],clips:[]});}
 function refresh(){
  if(closed)return Promise.resolve(false);
  if(reading)return reading;
  reading=Promise.resolve().then(load).then(input=>{
   const now=clock();
   if(closed)return false;
   if(input?.schema!==1||!Number.isSafeInteger(input.generatedAt)||input.generatedAt>now||now-input.generatedAt>MAX_AGE)throw Error('stale input');
   const deadline=input.validUntil===undefined?input.generatedAt+MAX_AGE:input.validUntil;
   if(!Number.isSafeInteger(deadline)||deadline<input.generatedAt||deadline>input.generatedAt+MAX_AGE||now>=deadline)throw Error('expired policy');
   queue.sync(input);lastInputAt=input.generatedAt;validUntil=deadline;state='ok';return true;
  }).catch(()=>{reset();return false;}).finally(()=>{reading=null;});
  return reading;
 }
 function cycle(){
  if(closed)return Promise.resolve(false);
  return refresh().then(ok=>{
   if(!ok||working||closed)return ok;
   working=Promise.resolve().then(()=>queue.tick()).catch(()=>{}).finally(()=>{working=null;});
   return ok;
  });
 }
 function response(req,res){
  const host=req.headers.host||'';
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
  const send=(status,body,type='application/json; charset=utf-8',extra={})=>{res.writeHead(status,{...headers,'Content-Type':type,...extra});res.end(body);};
  if(!/^127\.0\.0\.1(?::\d{1,5})?$/.test(host)||req.headers.origin&&req.headers.origin!=='http://'+host||req.headers['sec-fetch-site']==='cross-site')return send(403,'{"status":"forbidden"}');
  if(req.method!=='GET')return send(405,'{"status":"method-not-allowed"}',undefined,{Allow:'GET'});
  if(req.url==='/')return send(200,html,'text/html; charset=utf-8');
  if(req.url!=='/api/review')return send(404,'{"status":"not-found"}');
  const now=clock();
  if(closed||state!=='ok'||lastInputAt===null||now-lastInputAt>MAX_AGE||lastInputAt>now||now>=validUntil){reset();return send(503,'{"status":"waiting"}');}
  try{const snapshot=queue.snapshot();return send(200,JSON.stringify({...snapshot,inputStatus:'ok',inputGeneratedAt:lastInputAt}));}catch{reset();return send(503,'{"status":"waiting"}');}
 }
 const server=http.createServer(response);server.requestTimeout=10000;server.headersTimeout=5000;
 async function start(port=31996){
  if(active||closed||!Number.isSafeInteger(port)||port<0||port>65535)throw Error('invalid start');
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.removeListener('error',reject);resolve();});});
  active=true;await cycle();timer=setInterval(()=>{void cycle();},pollMs);return server.address().port;
 }
 async function close(){
  closed=true;if(timer)clearInterval(timer);reset();
  if(server.listening)await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));
  if(reading)await reading;if(working)await working;
 }
 return {start,close,cycle,refresh,response};
}
async function main(){
 const [file,python,whisperModel,ollamaModel,port='31996']=process.argv.slice(2);
 if(!file||!python||!whisperModel||!ollamaModel)throw Error('usage: live-review-service.cjs input.json python whisperModel ollamaModel [port]');
 const queue=createReviewQueue({transcribe:createWhisperReader({python,modelDirectory:whisperModel}),analyze:createLocalSummarizer({model:ollamaModel}).analyze});
 const service=createReviewService({queue,load:()=>readInput(file),html:await fs.readFile(path.join(__dirname,'live-review-monitor.html'),'utf8')});
 const actual=await service.start(Number(port));console.log('Private AI review: http://127.0.0.1:'+actual+'/');
 let stopping=false;for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{if(!stopping){stopping=true;service.close().catch(()=>{process.exitCode=1;});}});
}
if(require.main===module)main().catch(()=>{console.error('Private AI service failed: check configuration and local models.');process.exitCode=1;});
module.exports={createReviewService,readInput};
