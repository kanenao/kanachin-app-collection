import { dispatchBoard600, boardApi600 } from './board-relay-600.mjs';
const preparation='<!doctype html><html lang="ja"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>かなちん掲示板｜準備中</title><h1>かなちん掲示板</h1><p>掲示板は準備中です。1000レス・次スレ対応版と管理者設定の確認が完了するまで、投稿は受け付けていません。</p><a href="/rankings/next">ランキングに戻る</a></html>';
let readMemo=null;
async function readCapability655(url,{enabled,secret,homeOrigin,adminAuthorized,fetcher}){
 const ttl=8000,now=Date.now(),memoize=fetcher===fetch;
 let fingerprint=null;if(memoize){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret));fingerprint=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');if(readMemo&&readMemo.homeOrigin===homeOrigin&&readMemo.fingerprint===fingerprint&&readMemo.until>now)return readMemo.data;}
 const cap=await boardApi600(new Request(new URL('/api/board/health',url.origin)),{enabled,secret,homeOrigin,adminAuthorized,fetcher});const body=cap.ok?await cap.json():null;
 const data=body&&body.state==='ready'&&body.perThread===1000&&body.nextThreads===true?{state:'ready',schema:1,perThread:1000,nextThreads:true,...(body.persistentPosterId===true?{persistentPosterId:true}:{}),...(body.reversibleThreadRemoval===true?{reversibleThreadRemoval:true}:{}),...(body.verifiedAdminPosting===true?{verifiedAdminPosting:true}:{}),...(body.hardThreadDeletion===true?{hardThreadDeletion:true}:{}),...(body.adminPostModeration===true?{adminPostModeration:true}:{}),...(body.tripcode===true?{tripcode:true}:{}),...(body.scheduledThreadDeletion===true?{scheduledThreadDeletion:true}:{})}:null;
 if(memoize)readMemo={homeOrigin,fingerprint,until:now+ttl,data};return data;
}
export async function boardDeployment643(request,{env={},html,homeOrigin,adminReady=false,adminAuthorized,fetcher=fetch}={}){
 const url=new URL(request.url),path=url.pathname,secret=env.BOARD_HOME_LINK_SECRET,checks=boardConfig673(env,adminReady,adminAuthorized);let enabled=checks.boardFlag&&checks.keyMeetsRequirements&&checks.adminReady;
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

function boardConfig673(env,adminReady,adminAuthorized){
 const secret=env.BOARD_HOME_LINK_SECRET;
 return {boardFlag:env.BOARD_ENABLED==='1',keyMeetsRequirements:typeof secret==='string'&&secret.length>=32&&secret.length<=256&&secret!==env.KICK_ADMIN_PASSWORD&&secret!==env.KICK_CLIENT_SECRET&&secret!==env.REPORTER_HOME_LINK_SECRET,adminReady:adminReady===true&&typeof adminAuthorized==='function'};
}
const diagnosticHeaders673={'content-type':'text/html; charset=utf-8','cache-control':'no-store, private','x-content-type-options':'nosniff','referrer-policy':'same-origin','x-frame-options':'DENY','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
const diagnosticReply673=(body,status)=>new Response(body,{status,headers:diagnosticHeaders673});
export async function boardDiagnostic673(request,{env={},homeOrigin,adminReady=false,adminAuthorized,fetcher=fetch}={}){
 const u=new URL(request.url);
 let authorized=false;try{authorized=u.protocol==='https:'&&adminReady===true&&typeof adminAuthorized==='function'&&await adminAuthorized(request)===true;}catch{}
 if(!authorized)return diagnosticReply673('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>管理者ログインが必要です</title><h1>管理者ログインが必要です。</h1><p><a href="/admin">管理者ページからログインする</a></p><p>ログイン後、画面上部の「掲示板の接続を診断する」を押してください。</p></html>',403);
 if(request.method!=='GET')return diagnosticReply673('読み取り専用です。',405);
 const checks=boardConfig673(env,adminReady,adminAuthorized);let state='not_checked';
 if(checks.boardFlag&&checks.keyMeetsRequirements&&checks.adminReady){
  // Read-only health uses the same signed relay and time window as production. Capture only a
  // fixed status category, never log, return or interpolate headers, URLs, bodies or errors.
  let rawStatus=null,timedOut=false,signal=null;try{
   const observe=async (url,options)=>{signal=options.signal;try{const r=await fetcher(url,options);rawStatus=r.status;return r;}catch(e){timedOut=options.signal?.aborted===true||e?.name==='TimeoutError';throw e;}};
   const cap=await boardApi600(new Request(new URL('/api/board/health',u.origin)),{enabled:true,secret:env.BOARD_HOME_LINK_SECRET,homeOrigin,adminAuthorized,fetcher:observe});
   if(rawStatus>=300&&rawStatus<400)state='redirect_refusal';
   else if(rawStatus===401||rawStatus===403)state='auth_refusal';
   else if(rawStatus===404||rawStatus===405)state='old_capability';
   else if(rawStatus===429)state='busy';
   else if(rawStatus===503)state='service_unavailable';
   else if(rawStatus>=500&&rawStatus<=599)state='upstream_error';
   else if(rawStatus>=400&&rawStatus<=499)state='request_refusal';
   else if(cap.ok){const body=await cap.json();state=body?.state==='ready'&&body?.perThread===1000&&body?.nextThreads===true?'ready':'old_capability';}
   else if(timedOut||signal?.aborted===true)state='timeout';
   else if(rawStatus!==null)state='invalid_response';
   else state='unreachable';
  }catch{state='unreachable';}
 }
 const flag=v=>v?'確認済み':'未確認',states={not_checked:'設定未確認のため接続確認なし',unreachable:'署名付き確認の通信失敗（HTTP応答なし）',timeout:'署名付き確認が時間切れ（最大12秒）',invalid_response:'応答形式または受信が不正・能力を確認できません',service_unavailable:'接続先がサービス利用不可を応答（503）',upstream_error:'接続先または中継のサーバーエラー（5xx）',redirect_refusal:'安全のため接続先の転送応答を拒否（3xx）',request_refusal:'接続先が署名付き要求を拒否（4xx）',busy:'自宅または中継が混雑（429）',auth_refusal:'署名付き確認を自宅側が拒否',old_capability:'1000レス・次スレ対応未確認',ready:'利用可能'};
 const suggestion=!checks.boardFlag?'CloudflareのWorker公開設定を確認してください。':!checks.keyMeetsRequirements?'Cloudflareの掲示板専用Secretの登録・区別を確認してください。':!checks.adminReady?'管理者設定を確認してください。':({unreachable:'開発側でWorkerから自宅への通信経路を確認します。',timeout:'開発側で自宅への接続時間を確認します。設定の再入力は不要です。',invalid_response:'開発側で掲示板の応答形式を確認します。',service_unavailable:'開発側で自宅サービス・保存機能の状態を切り分けます。',upstream_error:'開発側で自宅サービスと中継の状態を確認します。',redirect_refusal:'開発側で自宅の正規接続先を確認します。',request_refusal:'開発側で自宅との接続方式を確認します。',busy:'少し時間をおいて再診断してください。',auth_refusal:'Cloudflareと自宅の専用Secretが同じか、PCの時刻が正しいか確認してください。',old_capability:'自宅の掲示板が1000レス・次スレ対応版か確認してください。',ready:'掲示板を開いて利用できます。',not_checked:'設定を確認してください。'})[state];
 return diagnosticReply673('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>掲示板接続診断</title><style>body{margin:0;background:#f1f5fa;color:#1b2c42;font:16px/1.65 system-ui,sans-serif}main{max-width:580px;margin:32px auto;padding:20px;background:white;border-radius:12px;overflow-wrap:anywhere}h1{font-size:24px}dt{font-weight:bold}dd{margin:0 0 12px}a{color:#1859b8}</style><main><h1>かなちん掲示板｜接続診断</h1><p>読み取り専用。投稿・設定変更は行いません。</p><dl><dt>掲示板の有効化</dt><dd>'+flag(checks.boardFlag)+'</dd><dt>Cloudflare専用Secretの設定要件</dt><dd>'+flag(checks.keyMeetsRequirements)+'</dd><dt>管理者設定</dt><dd>'+flag(checks.adminReady)+'</dd><dt>自宅との署名付き接続</dt><dd>'+states[state]+'</dd></dl><p><strong>次にすること：</strong>'+suggestion+'</p>'+(state==='ready'?'<p><a href="/rankings/board">掲示板を開く</a></p>':'')+'<p><a href="/admin/board-check">もう一度診断</a> ／ <a href="/admin">管理者ページに戻る</a></p></main></html>',200);
}
