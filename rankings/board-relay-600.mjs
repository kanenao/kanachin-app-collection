// Dedicated forum relay; do not share the Kick, admin or reporter signing keys.
const DOMAIN='kanachin:board-relay:v1:',COOKIE='__Host-kanachin-board',MAX=8192;
const enc=new TextEncoder();
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store, private','x-content-type-options':'nosniff','referrer-policy':'same-origin',...headers}});
const bad=(status,error)=>json({error},status);
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
async function sign(secret,domain,s){
 const key=await crypto.subtle.importKey('raw',enc.encode(domain+secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return hex(await crypto.subtle.sign('HMAC',key,enc.encode(s)));
}
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
function sessionCookie(request){return (request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||''}
const DAY=86400000, IDENTITY_TTL=400*DAY;
async function session(request,secret,now){
 const m=/^([a-f0-9-]{36})\.(\d{13})\.([a-f0-9]{64})$/.exec(sessionCookie(request));
 if(!m||Number(m[2])<=now||Number(m[2])>now+IDENTITY_TTL)return null;
 const signed=m[1]+'.'+m[2],identity=equal(await sign(secret,'board-identity-v2:',signed),m[3]);
 const legacy=!identity&&Number(m[2])<=now+DAY&&equal(await sign(secret,'board-session-v1:',signed),m[3]);
 if(!identity&&!legacy)return null;
 const slot=Math.floor(now/DAY),csrf=identity?await sign(secret,'board-csrf-v2:',signed+':'+slot):await sign(secret,'board-csrf-v1:',signed);
 return{uuid:m[1],expiry:Number(m[2]),legacy,actor:await sign(secret,'board-actor-v1:',m[1]),posterId:(await sign(secret,'board-public-id-v1:',m[1])).slice(0,16),csrf,csrfExpiresAt:identity?(slot+1)*DAY:Number(m[2])};
}
async function issueSession(secret,uuid,now,adminPostingAuthorized=false){
 const token=uuid+'.'+(now+IDENTITY_TTL),sig=await sign(secret,'board-identity-v2:',token),slot=Math.floor(now/DAY);
 return json({csrf:await sign(secret,'board-csrf-v2:',token+':'+slot),csrfExpiresAt:(slot+1)*DAY,posterId:(await sign(secret,'board-public-id-v1:',uuid)).slice(0,16),authenticated:true,adminPostingAuthorized},200,{'set-cookie':COOKIE+'='+token+'.'+sig+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=34560000'});
}
async function readLimited(request,max){
 if(Number(request.headers.get('content-length')||0)>max||!request.body)throw Error('size');
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let n=0,s='';
 try{while(true){const x=await reader.read();if(x.done)break;n+=x.value.length;if(n>max){await reader.cancel();throw Error('size')}s+=decoder.decode(x.value,{stream:true});}return s+decoder.decode();}finally{reader.releaseLock()}
}
async function relay({homeOrigin,secret,fetcher,now},action,payload){
 const body=JSON.stringify({action,payload}),at=String(now),nonce=crypto.randomUUID();if(enc.encode(body).length>MAX)throw Error('size');
 const sig=await sign(secret,DOMAIN,at+'\n'+nonce+'\n'+body);
 const r=await fetcher(homeOrigin+'/api/internal/board-v1',{method:'POST',headers:{'content-type':'application/json','x-board-time':at,'x-board-nonce':nonce,'x-board-signature':sig},body,redirect:'manual',signal:AbortSignal.timeout(action==='health'?12000:5000)});
 // Workers before compatibility date 2026-12-22 reject redirect:'error' before sending.
 // Manual mode + explicit 3xx rejection preserves fail-closed behavior without forwarding a signature.
 if(r.status>=300&&r.status<400){try{await r.body?.cancel();}catch{}throw Error('redirect rejected');}
 const text=await readLimited(r,512*1024);let result;try{result=JSON.parse(text)}catch{throw Error('format')}
 if(!result||Array.isArray(result)||typeof result!=='object')throw Error('format');
 if(!r.ok){if([400,403,404,409,423,429,503].includes(r.status)&&typeof result.error==='string')return bad(r.status,result.error.slice(0,100));throw Error('storage')}
 return json(result);
}
const queryInt=(u,k,d)=>/^\d{1,8}$/.test(u.searchParams.get(k)||'')?Number(u.searchParams.get(k)):d;
export async function boardApi600(request,{enabled=false,secret,homeOrigin,adminAuthorized=async()=>false,fetcher=fetch,clock=Date.now,newCategory=null,nextCapabilityVerified=false,require1000=false}={}){
 const u=new URL(request.url),path=u.pathname,now=clock();
 if(!enabled||typeof secret!=='string'||secret.length<32||!/^https:\/\/[a-z0-9.-]+$/i.test(homeOrigin||''))return bad(503,'掲示板は準備中です。投稿はまだ受け付けていません');
 if(u.protocol!=='https:')return bad(403,'HTTPS専用です');
 let action,payload;
 const get=request.method==='GET';
 if(path==='/api/board/session'&&get){
  // Same-origin pages can fetch a CSRF token, but it is not accessible to a cross-origin site.
  if(request.headers.get('sec-fetch-site')&&!['same-origin','none'].includes(request.headers.get('sec-fetch-site')))return bad(403,'同じサイトからご利用ください');
  const existing=await session(request,secret,now);let adminPostingAuthorized=false;try{adminPostingAuthorized=await adminAuthorized(request)===true}catch{}
  if(existing&&!existing.legacy&&existing.expiry>now+390*DAY)return json({csrf:existing.csrf,csrfExpiresAt:existing.csrfExpiresAt,posterId:existing.posterId,authenticated:true,adminPostingAuthorized});
  return issueSession(secret,existing?.uuid||crypto.randomUUID(),now,adminPostingAuthorized);
 }
 if(path==='/api/board/health'&&get){action='health';payload={};}
 else if(path==='/api/board/list'&&get){action='list';payload={category:u.searchParams.get('category'),search:(u.searchParams.get('search')||'').slice(0,80),offset:queryInt(u,'offset',0)};}
 else if(path==='/api/board/thread'&&get){action='thread';payload={id:queryInt(u,'id',null),offset:queryInt(u,'offset',0)};}
 else if(path==='/api/board/admin'&&get){if(!await adminAuthorized(request))return bad(403,'管理者専用です');action='admin';const view=u.searchParams.get('action');if(view==='thread-posts'){const id=queryInt(u,'id',null),offset=queryInt(u,'offset',0);if(!Number.isSafeInteger(id)||id<=0||offset>1000)return bad(400,'対象スレッドが不正です');payload={admin:true,action:'thread-posts',id,offset};}else if(view==null||view==='queue'){const threadOffset=queryInt(u,'threadOffset',0);if(threadOffset>1000)return bad(400,'対象ページが不正です');payload={admin:true,action:'queue',threadOffset};}else return bad(400,'管理操作が不正です');}
 else if(['/api/board/new','/api/board/reply','/api/board/report','/api/board/admin'].includes(path)&&request.method==='POST'){
  if(request.headers.get('origin')!==u.origin||request.headers.get('sec-fetch-site')&&request.headers.get('sec-fetch-site')!=='same-origin'||!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return bad(403,'同じサイトからご利用ください');
  const auth=await session(request,secret,now);if(!auth||!equal(request.headers.get('x-board-csrf'),auth.csrf))return bad(403,'投稿セッションを確認できません');
  let v;try{v=JSON.parse(await readLimited(request,MAX));if(!v||typeof v!=='object'||Array.isArray(v))throw Error()}catch{return bad(400,'入力形式が不正です')}
  action=path.split('/').at(-1);
  if(action==='admin'){
   if(!await adminAuthorized(request))return bad(403,'管理者専用です');
   if(!['approve','hide','delete','lock','unlock','dismiss-report','remove-thread','restore-thread','hard-delete-thread','delete-individual-post'].includes(v.action))return bad(400,'管理操作が不正です');
   payload={admin:true,action:v.action,id:v.id};
   if(v.action==='remove-thread'&&v.confirm!=null){if(!Number.isSafeInteger(v.id)||v.id<=0||v.confirm!=='SCHEDULE DELETE #'+v.id)return bad(400,'削除予定対象IDの再確認が必要です');payload.confirm=v.confirm;}
   if(v.action==='hard-delete-thread'){if(!Number.isSafeInteger(v.id)||v.id<=0||v.confirm!=='DELETE #'+v.id)return bad(400,'削除対象IDの再確認が必要です');payload.confirm=v.confirm;}
   if(v.action==='delete-individual-post'){if(!Number.isSafeInteger(v.id)||v.id<=0||!Number.isSafeInteger(v.threadId)||v.threadId<=0||!Number.isSafeInteger(v.number)||v.number<1||v.number>1000||v.confirm!=='DELETE #'+v.threadId+'/'+v.number)return bad(400,'削除対象レスの再確認が必要です');payload.threadId=v.threadId;payload.number=v.number;payload.confirm=v.confirm;}
  }else{
   // CF-Connecting-IP is supplied by the platform. Never store or forward the address.
   const ip=request.headers.get('cf-connecting-ip');
   if(!ip||ip.length>64||!/^[0-9a-f:.]+$/i.test(ip))return bad(403,'投稿元を確認できません');
   const bucket=await sign(secret,'board-rate-day-v1:',Math.floor(now/86400000)+':'+ip);
   payload={actor:auth.actor,bucket};
   if(action==='new'||action==='reply')payload.posterId=auth.posterId;
   if(action==='new'){Object.assign(payload,{category:newCategory||v.category,title:v.title,name:v.name,body:v.body});if(v.previousThreadId!=null){if(!Number.isSafeInteger(v.previousThreadId)||v.previousThreadId<=0)return bad(400,'前スレッドIDが不正です');payload.previousThreadId=v.previousThreadId;}}
   if(action==='reply')Object.assign(payload,{id:v.id,name:v.name,body:v.body});
   if(action==='report')Object.assign(payload,{id:v.id,reason:v.reason});
   if((action==='new'||action==='reply')&&v.adminPost===true){
    let authorized=false;try{authorized=await adminAuthorized(request)===true}catch{}if(!authorized)return bad(403,'管理者ID投稿は管理者ログインが必要です');
    payload.verifiedAdminPost=true;delete payload.posterId;payload.name='';
   }
   if((action==='new'||action==='reply')&&!payload.verifiedAdminPost){
    // Only this edge receives the secret. Split on the first delimiter, and forward a
    // domain-separated derived display value; never forward, log or persist the secret.
    if(v.name!=null&&typeof v.name!=='string')return bad(400,'名前の形式が不正です');
    const rawName=v.name??'',delimiter=rawName.search(/[#＃]/u),display=(delimiter<0?rawName:rawName.slice(0,delimiter)).normalize('NFKC').trim();
    if(/[◆◇◈◊⬥⬦♦♢]/u.test(display))return bad(400,'識別記号を名前に直接入力できません');
    if([...display].length>40)return bad(400,'名前は40文字以内です');
    payload.name=display;
    if(delimiter>=0){
     const pass=rawName.slice(delimiter+1);
     if([...pass].length<8||[...pass].length>64||!pass.trim()||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(pass))return bad(400,'トリップの合言葉は8〜64文字で入力してください');
     payload.tripToken=(await sign(secret,'board-tripcode-v1:',pass)).slice(0,16);
    }
   }
  }
 }else return bad(405,'操作が不正です');
 try{
  if(require1000||payload.verifiedAdminPost===true||payload.tripToken!=null||action==='admin'&&['remove-thread','restore-thread','hard-delete-thread','delete-individual-post','thread-posts'].includes(payload.action)||action==='new'&&payload.previousThreadId!=null&&!nextCapabilityVerified){const cap=await relay({homeOrigin,secret,fetcher,now},'health',{});if(!cap.ok)return bad(503,'掲示板の正式版対応状況を確認できません');const info=await cap.json();if(info?.state!=='ready'||info?.perThread!==1000||info?.nextThreads!==true)return bad(503,'1000レス版の掲示板は準備中です');if(action==='admin'&&['remove-thread','restore-thread'].includes(payload.action)&&info.reversibleThreadRemoval!==true)return bad(503,'スレッド削除・復元は自宅更新待ちです');if(payload.verifiedAdminPost===true&&info.verifiedAdminPosting!==true)return bad(503,'管理者ID投稿は自宅更新待ちです');if(action==='admin'&&payload.action==='hard-delete-thread'&&info.hardThreadDeletion!==true)return bad(503,'完全削除機能は自宅更新待ちです');if(action==='admin'&&['delete-individual-post','thread-posts'].includes(payload.action)&&info.adminPostModeration!==true)return bad(503,'個別レス管理は自宅更新待ちです');if(action==='admin'&&payload.action==='remove-thread'&&payload.confirm&&info.scheduledThreadDeletion!==true)return bad(503,'24時間自動完全削除は自宅更新待ちです');if(payload.tripToken!=null&&info.tripcode!==true)return bad(503,'トリップ機能は自宅更新待ちです');}
  return await relay({homeOrigin,secret,fetcher,now},action,payload)
 }catch{return bad(503,'自宅掲示板に接続できません。投稿が反映されたか確認してください')}
}

export function boardPage600(request,html,{enabled=false}={}){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});
 // Disabled installations expose neither UI nor write API.
 if(!enabled)return new Response('Not found',{status:404,headers:{'cache-control':'no-store'}});
 return new Response(request.method==='HEAD'?null:html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'same-origin','x-frame-options':'DENY','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});
}

const boardPages=new Set(['/rankings/board','/rankings/board/','/rankings/board/admin']);
const boardApis=new Set(['/api/board/health','/api/board/session','/api/board/list','/api/board/thread','/api/board/new','/api/board/reply','/api/board/report','/api/board/admin']);
export async function dispatchBoard600(request,config={}){
 const path=new URL(request.url).pathname,enabled=config.enabled===true&&typeof config.secret==='string'&&config.secret.length>=32&&typeof config.adminAuthorized==='function';
 if(boardPages.has(path))return boardPage600(request,config.html,{enabled});
 if(boardApis.has(path))return boardApi600(request,{...config,enabled});
 return null;
}
