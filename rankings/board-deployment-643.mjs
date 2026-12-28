import { dispatchBoard600 } from './board-relay-600.mjs';
const preparation='<!doctype html><html lang="ja"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>かなちん掲示板｜準備中</title><h1>かなちん掲示板</h1><p>掲示板は準備中です。投稿はまだ受け付けていません。</p><a href="/rankings/next">ランキングに戻る</a></html>';
export async function boardDeployment643(request,{env={},html,homeOrigin,adminReady=false,adminAuthorized,fetcher=fetch}={}){
 const path=new URL(request.url).pathname,secret=env.BOARD_HOME_LINK_SECRET,enabled=env.BOARD_ENABLED==='1'&&adminReady===true&&typeof adminAuthorized==='function'&&typeof secret==='string'&&secret.length>=32&&secret.length<=256&&secret!==env.KICK_ADMIN_PASSWORD&&secret!==env.KICK_CLIENT_SECRET&&secret!==env.REPORTER_HOME_LINK_SECRET;
 if(!enabled&&['/rankings/board','/rankings/board/'].includes(path)&&['GET','HEAD'].includes(request.method)){
  return new Response(request.method==='HEAD'?null:preparation,{status:503,headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'same-origin','content-security-policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});
 }
 return dispatchBoard600(request,{enabled,secret,homeOrigin,html,adminAuthorized,fetcher,newCategory:'talk'});
}
