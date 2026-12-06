'use strict';
// Optional authenticated loopback-only review server. No public API, no write access.
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {buildPreview}=require('./live-ai-preview.cjs');
const LIMIT=8*1024*1024;
const tokenOk=t=>typeof t==='string'&&/^[A-Za-z0-9_-]{32,128}$/.test(t);
function authorized(header,token){
 if(typeof header!=='string'||header.length>256||!header.startsWith('Basic '))return false;
 const value=Buffer.from(header.slice(6),'base64'),expected=Buffer.from('admin:'+token);
 return value.length===expected.length&&crypto.timingSafeEqual(value,expected);
}
async function readPrivateView(dir){
 const file=await fs.open(path.join(path.resolve(dir),'live-ai-drafts.json'),'r');
 try{const st=await file.stat();if(!st.isFile()||st.size>LIMIT)throw Error('invalid draft file');const buf=Buffer.alloc(st.size+1);let used=0;while(used<buf.length){const {bytesRead}=await file.read(buf,used,buf.length-used,null);if(!bytesRead)break;used+=bytesRead;}if(used!==st.size)throw Error('draft changed');return JSON.parse(buf.subarray(0,used).toString('utf8'));}finally{await file.close();}
}
function createReviewServer({dir,token,read=readPrivateView,clock=Date.now}={}){
 if(typeof dir!=='string'||!dir.trim()||!tokenOk(token))throw Error('Private directory and 32-128 character review token required');
 const server=http.createServer({requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192},async(req,res)=>{
  const headers={'Cache-Control':'no-store, max-age=0','Pragma':'no-cache','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
  function end(status,body='',extra={}){res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8',...headers,...extra});res.end(req.method==='HEAD'?undefined:body);}
  const host='127.0.0.1:'+server.address()?.port;
  if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host||['cross-site','same-site'].includes(req.headers['sec-fetch-site']))return end(403,'Forbidden');
  if(!['GET','HEAD'].includes(req.method))return end(405,'Method not allowed',{'Allow':'GET, HEAD'});
  if(req.url!=='/')return end(404,'Not found');
  if(!authorized(req.headers.authorization,token))return end(401,'Authentication required',{'WWW-Authenticate':'Basic realm="LIVE AI local review", charset="UTF-8"'});
  let view=null;try{view=await read(dir);}catch{}
  let html;try{html=buildPreview(view,clock(),{autoRefresh:true});}catch{html=buildPreview(null,clock(),{autoRefresh:true});}
  return end(200,html,{'Content-Type':'text/html; charset=utf-8'});
 });
 server.maxConnections=8;server.keepAliveTimeout=2000;
 return server;
}
function start(env=process.env){
 if(env.LIVE_AI_REVIEW_ENABLED!=='1'){console.log('LIVE AI review disabled.');return null;}
 const port=Number(env.LIVE_AI_REVIEW_PORT||3010);
 if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('Invalid review port');
 const server=createReviewServer({dir:env.LIVE_AI_PRIVATE_DIR,token:env.LIVE_AI_REVIEW_TOKEN});
 server.on('error',e=>{console.error('LIVE AI review server:',e.code||'listen failure');process.exitCode=1;});
 server.listen(port,'127.0.0.1',()=>console.log('Private AI review: http://127.0.0.1:'+port+'/'));
 return server;
}
if(require.main===module){try{start();}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={createReviewServer,readPrivateView,start};
