'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHmac,timingSafeEqual,randomBytes}=require('node:crypto');
const {reportStore}=require('live-reporter.mjs');
const {reporterActions320,reporterDomain320}=require('reporter-home-320.mjs');
function createReporterHome320(dir,secret){
 const file=path.join(dir,'reporter-state-320.json'),nonces=new Map();
 const keyFile=path.join(dir,'reporter-link-key.txt');let link=null;
 try{fs.mkdirSync(dir,{recursive:true});try{fs.writeFileSync(keyFile,randomBytes(32).toString('hex')+'\n',{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}const v=fs.readFileSync(keyFile,'utf8').trim();if(/^[a-f0-9]{64}$/.test(v))link=v;}catch{}
 let queue=Promise.resolve();
 function run(body,headers,now=Date.now()){
  const at=headers['x-report-time'],nonce=headers['x-report-nonce'],signature=headers['x-report-signature'];
  if(!/^\d{13}$/.test(at||'')||Math.abs(now-Number(at))>30000||!/^[a-f0-9-]{36}$/.test(nonce||'')||! /^[a-f0-9]{64}$/.test(signature||'')||Buffer.byteLength(body)>65536)return Promise.resolve({status:401,data:{error:'auth'}});
  const valid=[secret,link].filter(k=>typeof k==='string'&&k.length>=16).some(k=>timingSafeEqual(createHmac('sha256',reporterDomain320+k).update(at+'\n'+nonce+'\n'+body).digest(),Buffer.from(signature,'hex')));
  if(!valid)return Promise.resolve({status:401,data:{error:'auth'}});
  let req;try{req=JSON.parse(body);}catch{return Promise.resolve({status:400,data:{error:'input'}});}
  if(!reporterActions320.has(req?.action)||!req.payload||typeof req.payload!=='object')return Promise.resolve({status:400,data:{error:'input'}});
  for(const [k,t] of nonces)if(now-t>65000)nonces.delete(k);
  if(nonces.has(nonce)||nonces.size>=2000)return Promise.resolve({status:409,data:{error:'replay'}});
  nonces.set(nonce,now);
  return perform(req,now);
 }
 function perform(req,now){
  const work=queue.then(async()=>{
   let data={};try{data=JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
   let dirty=false;
   const storage={get:async k=>structuredClone(data[k]),put:async(k,v)=>{dirty=true;data[k]=structuredClone(v);}};
   const result=await reportStore(storage,req.action,req.payload,now);
   if(dirty){fs.mkdirSync(dir,{recursive:true});const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(data),{mode:0o600});fs.renameSync(tmp,file);}
   return {status:200,data:result};
  });
  queue=work.catch(()=>{});return work.catch(()=>({status:503,data:{error:'storage'}}));
 }
 async function handle(req,res){
  const reply=(status,data)=>{if(res.writableEnded)return;res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(data));};
  if(req.method==='GET'&&req.url==='/api/reporter-public-321'){const result=await perform({action:'read',payload:{}},Date.now());return reply(result.status,result.data);}
  if(req.method!=='POST'||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')||Number(req.headers['content-length'])>65536)return reply(405,{error:'method'});
  if(!req.headers['x-report-signature'])return reply(401,{error:'auth'});
  try{let bytes=0,chunks=[];for await(const b of req){bytes+=b.length;if(bytes>65536){reply(413,{error:'size'});return;}chunks.push(b);}
   const result=await run(Buffer.concat(chunks).toString('utf8'),req.headers);reply(result.status,result.data);
  }catch{reply(503,{error:'storage'});}
 }
 return {run,handle};
}
module.exports={createReporterHome320};
