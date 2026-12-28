import { dispatchBoard600, boardApi600 } from './board-relay-600.mjs';
const preparation='<!doctype html><html lang="ja"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>かなちん掲示板｜準備中</title><h1>かなちん掲示板</h1><p>掲示板は準備中です。1000レス・次スレ対応版と管理者設定の確認が完了するまで、投稿は受け付けていません。</p><a href="/rankings/next">ランキングに戻る</a></html>';
export async function boardDeployment643(request,{env={},html,homeOrigin,adminReady=false,adminAuthorized,fetcher=fetch}={}){
 const url=new URL(request.url),path=url.pathname,secret=env.BOARD_HOME_LINK_SECRET;let enabled=env.BOARD_ENABLED==='1'&&adminReady===true&&typeof adminAuthorized==='function'&&typeof secret==='string'&&secret.length>=32&&secret.length<=256&&secret!==env.KICK_ADMIN_PASSWORD&&secret!==env.KICK_CLIENT_SECRET&&secret!==env.REPORTER_HOME_LINK_SECRET;
 const pages=['/rankings/board','/rankings/board/','/rankings/board/admin'],apis=['/api/board/health','/api/board/session','/api/board/list','/api/board/thread','/api/board/new','/api/board/reply','/api/board/report','/api/board/admin'];
 if(!pages.includes(path)&&!apis.includes(path))return null;
 // Never open the public deployment on an older home. Every actual write checks the signed home capability;
 // disabled or unconfigured deployments make no home request at all.
 if(enabled){
  try{
   const cap=await boardApi600(new Request(new URL('/api/board/health',url.origin)),{enabled,secret,homeOrigin,adminAuthorized,fetcher});
   const data=cap.ok?await cap.clone().json():null;enabled=!!data&&data.state==='ready'&&data.perThread===1000&&data.nextThreads===true;
   if(enabled&&path==='/api/board/health'&&request.method==='GET')return cap;
  }catch{enabled=false;}
 }
 if(!enabled&&['/rankings/board','/rankings/board/'].includes(path)&&['GET','HEAD'].includes(request.method)){
  return new Response(request.method==='HEAD'?null:preparation,{status:503,headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'same-origin','content-security-policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});
 }
 return dispatchBoard600(request,{enabled,secret,homeOrigin,html,adminAuthorized,fetcher,newCategory:'talk',nextCapabilityVerified:enabled});
}
