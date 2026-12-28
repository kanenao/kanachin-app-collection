import { dispatchBoard600, boardApi600 } from './board-relay-600.mjs';
const preparation='<!doctype html><html lang="ja"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>かなちん掲示板｜準備中</title><h1>かなちん掲示板</h1><p>掲示板は準備中です。1000レス・次スレ対応版と管理者設定の確認が完了するまで、投稿は受け付けていません。</p><a href="/rankings/next">ランキングに戻る</a></html>';
let readMemo=null;
async function readCapability655(url,{enabled,secret,homeOrigin,adminAuthorized,fetcher}){
 const ttl=8000,now=Date.now(),memoize=fetcher===fetch;
 let fingerprint=null;if(memoize){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret));fingerprint=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');if(readMemo&&readMemo.homeOrigin===homeOrigin&&readMemo.fingerprint===fingerprint&&readMemo.until>now)return readMemo.data;}
 const cap=await boardApi600(new Request(new URL('/api/board/health',url.origin)),{enabled,secret,homeOrigin,adminAuthorized,fetcher});const body=cap.ok?await cap.json():null;
 const data=body&&body.state==='ready'&&body.perThread===1000&&body.nextThreads===true?{state:'ready',schema:1,perThread:1000,nextThreads:true}:null;
 if(memoize)readMemo={homeOrigin,fingerprint,until:now+ttl,data};return data;
}
export async function boardDeployment643(request,{env={},html,homeOrigin,adminReady=false,adminAuthorized,fetcher=fetch}={}){
 const url=new URL(request.url),path=url.pathname,secret=env.BOARD_HOME_LINK_SECRET;let enabled=env.BOARD_ENABLED==='1'&&adminReady===true&&typeof adminAuthorized==='function'&&typeof secret==='string'&&secret.length>=32&&secret.length<=256&&secret!==env.KICK_ADMIN_PASSWORD&&secret!==env.KICK_CLIENT_SECRET&&secret!==env.REPORTER_HOME_LINK_SECRET;
 const pages=['/rankings/board','/rankings/board/','/rankings/board/admin'],apis=['/api/board/health','/api/board/session','/api/board/list','/api/board/thread','/api/board/new','/api/board/reply','/api/board/report','/api/board/admin'];
 if(!pages.includes(path)&&!apis.includes(path))return null;
 // Never open the public deployment on an older home. Every actual write checks the signed home capability;
 // disabled or unconfigured deployments make no home request at all.
 if(enabled&&request.method!=='POST'){
  try{
   const data=await readCapability655(url,{enabled,secret,homeOrigin,adminAuthorized,fetcher});enabled=!!data;
   if(enabled&&path==='/api/board/health'&&request.method==='GET')return Response.json(data,{headers:{'cache-control':'no-store, private','x-content-type-options':'nosniff','referrer-policy':'same-origin'}});
  }catch{enabled=false;}
 }
 if(!enabled&&['/rankings/board','/rankings/board/'].includes(path)&&['GET','HEAD'].includes(request.method)){
  return new Response(request.method==='HEAD'?null:preparation,{status:503,headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'same-origin','content-security-policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});
 }
 return dispatchBoard600(request,{enabled,secret,homeOrigin,html,adminAuthorized,fetcher,newCategory:'talk',require1000:request.method==='POST'});
}
