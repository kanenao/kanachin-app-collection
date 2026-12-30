// Dedicated optional TV_CHAT_DB only. Never use the gift database or private
// browser-local history. Default closed until separately provisioned/approved.
const COOKIE='__Host-kanachin_tv_chat',DAY=86400000,SESSION=86400,TICKET=1800,MAX_BODY=2048;
const SCHEMA=[
 'CREATE TABLE IF NOT EXISTS tv_chat_messages763(id TEXT PRIMARY KEY,room TEXT NOT NULL,at INTEGER NOT NULL,actor TEXT NOT NULL,net TEXT NOT NULL,alias TEXT NOT NULL,body TEXT NOT NULL,removed INTEGER NOT NULL DEFAULT 0)',
 'CREATE INDEX IF NOT EXISTS tv_chat_messages763_room ON tv_chat_messages763(room,at)',
 'CREATE INDEX IF NOT EXISTS tv_chat_messages763_actor ON tv_chat_messages763(actor,at)',
 'CREATE INDEX IF NOT EXISTS tv_chat_messages763_net ON tv_chat_messages763(net,at)',
 'CREATE INDEX IF NOT EXISTS tv_chat_messages763_at ON tv_chat_messages763(at)',
 'CREATE TABLE IF NOT EXISTS tv_chat_reports763(id TEXT NOT NULL,actor TEXT NOT NULL,net TEXT NOT NULL,at INTEGER NOT NULL,reason TEXT NOT NULL,PRIMARY KEY(id,actor))',
 'CREATE INDEX IF NOT EXISTS tv_chat_reports763_at ON tv_chat_reports763(at)',
 'CREATE INDEX IF NOT EXISTS tv_chat_reports763_actor ON tv_chat_reports763(actor,at)',
 'CREATE INDEX IF NOT EXISTS tv_chat_reports763_net ON tv_chat_reports763(net,at)'
];
const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
async function sign(secret,domain,message){const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,e.encode('kanachin-tv-chat-v1|'+domain+'|'+message)));}
function response(d,status=200,headers={}){return new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store, private','x-content-type-options':'nosniff','referrer-policy':'same-origin',...headers}});}
function ready(env,adminReady){return env?.TV_SHARED_CHAT_ENABLED==='1'&&/^[0-9a-f]{64}$/i.test(env?.TV_CHAT_SECRET||'')&&!!env?.TV_CHAT_DB?.prepare&&adminReady===true;}
function target(p,id){if(p==='nico'&&/^[uc][1-9]\d{0,14}$/.test(id||''))return {p,id};if(p==='kick'&&/^[a-z0-9_-]{1,40}$/.test(id||'')&&!['events','browse','categories','login','signup','settings','search','dashboard','privacy','terms','about','following','videos','clips','api'].includes(id))return {p,id};return null;}
function validRoom(r){return typeof r==='string'&&(/^(?:nico:[uc][1-9]\d{0,14}|kick:[a-z0-9_-]{1,40}:[1-9]\d{0,14})$/.test(r));}
export function sharedRoom763(t,d,now){
 if(!t||d?.p!==t.p||d.id!==t.id||!Number.isSafeInteger(d.checkedAt)||d.checkedAt>now+5000||now-d.checkedAt>60000||!Array.isArray(d.rows)||d.rows.length>20)return null;
 if(t.p==='kick'){if(d.source!=='Kick公式公開チャンネル'||!['live','offline'].includes(d.status)||!/^[1-9]\d{0,14}$/.test(String(d.uid||''))||(d.status==='live')!==!!d.rows.length||d.rows.some(r=>r.id!==t.id||String(r.kickOfficialId)!==String(d.uid)||r.live!==true))return null;return 'kick:'+t.id+':'+d.uid;}
 if(!['ニコニコ公式公開番組履歴','ニコニコ公式 新着放送（取得範囲）'].includes(d.source)||!['live','not-found'].includes(d.status)||(d.status==='live')!==!!d.rows.length||d.status==='not-found'&&d.source!=='ニコニコ公式公開番組履歴')return null;
 if(d.rows.some(r=>!/^lv\d{5,15}$/.test(r.id||'')||r.live!==true||(t.id[0]==='u'?(r.providerKind!=='user'||'u'+r.userId!==t.id||r.channelId):(!['channel','official'].includes(r.providerKind)||'c'+String(r.channelId||'').replace(/^ch/,'')!==t.id||r.userId))))return null;
 return 'nico:'+t.id;
}
async function verifiedRoom(request,t,readProof,now){try{return sharedRoom763(t,await readProof(new URL(request.url).origin,t),now);}catch{return null;}}
function sameOrigin(r,post){const u=new URL(r.url),origin=r.headers.get('origin'),site=r.headers.get('sec-fetch-site');return u.protocol==='https:'&&(!site||site==='same-origin')&&(post?origin===u.origin:!origin||origin===u.origin);}
async function body(r){if(!/^application\/json(?:\s*;|$)/i.test(r.headers.get('content-type')||'')||Number(r.headers.get('content-length')||0)>MAX_BODY||!r.body)return null;const reader=r.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let size=0,s='';try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BODY){await reader.cancel();return null;}s+=decoder.decode(value,{stream:true});}s+=decoder.decode();const d=JSON.parse(s);return d&&typeof d==='object'&&!Array.isArray(d)?d:null;}catch{return null;}finally{reader.releaseLock();}}
function only(d,keys){return d&&Object.keys(d).length===keys.length&&keys.every(k=>Object.hasOwn(d,k));}
function cookie(r){const rows=(r.headers.get('cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(COOKIE+'='));return rows.length===1?rows[0].slice(COOKIE.length+1):'';}
async function actor(r,secret,now){const raw=cookie(r),m=/^([0-9a-f]{32})\.(\d{10})\.([0-9a-f]{64})$/.exec(raw),sec=Math.floor(now/1000);if(!m||Number(m[2])<sec||Number(m[2])>sec+SESSION||!equal(m[3],await sign(secret,'actor',m[1]+'.'+m[2])))return null;return m[1];}
async function issue(r,secret,room,now){const sec=Math.floor(now/1000);let id=await actor(r,secret,now),set=null;if(!id){id=random();const exp=sec+SESSION,raw=id+'.'+exp;set=COOKIE+'='+raw+'.'+await sign(secret,'actor',raw)+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+SESSION;}const expiry=sec+TICKET,raw=room+'~'+expiry;return {ticket:raw+'~'+await sign(secret,'ticket',new URL(r.url).origin+'|'+id+'|'+raw),set,expiresAt:expiry*1000};}
async function verify(r,secret,now){const id=await actor(r,secret,now),m=/^([a-z0-9_:-]{1,90})~(\d{10})~([0-9a-f]{64})$/.exec(r.headers.get('x-tv-chat-ticket')||''),sec=Math.floor(now/1000);if(!id||!m||!validRoom(m[1])||Number(m[2])<sec||Number(m[2])>sec+TICKET||!equal(m[3],await sign(secret,'ticket',new URL(r.url).origin+'|'+id+'|'+m[1]+'~'+m[2])))return null;return {room:m[1],id,actor:await sign(secret,'actor-tag',id),alias:'視聴者 '+(await sign(secret,'room-alias',m[1]+'|'+id)).slice(0,8)};}
async function network(r,secret,now){const ip=r.headers.get('cf-connecting-ip');if(typeof ip!=='string'||ip.length<3||ip.length>45||!/^[0-9a-f:.]+$/i.test(ip))return null;return sign(secret,'short-rate-tag',Math.floor(now/3600000)+'|'+ip);}
function textRow(value){return typeof value==='string'?value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,80):'';}
async function rows(db,room,now){const r=await db.prepare('SELECT id,at,alias,body FROM tv_chat_messages763 WHERE room=? AND at>? AND at<=? AND removed=0 ORDER BY at DESC,id DESC LIMIT 60').bind(room,now-DAY,now).all();return (r.results||[]).reverse();}
async function initialized(db){await db.prepare('SELECT id FROM tv_chat_messages763 LIMIT 1').first();await db.prepare('SELECT id FROM tv_chat_reports763 LIMIT 1').first();}
function okWrite(result){return Number(result?.meta?.changes||0)===1;}
async function addPost(db,session,net,body,now){const q='INSERT INTO tv_chat_messages763(id,room,at,actor,net,alias,body) SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM tv_chat_messages763)<2500 AND (SELECT COUNT(*) FROM tv_chat_messages763 WHERE at>?)<2000 AND (SELECT COUNT(*) FROM tv_chat_messages763 WHERE room=? AND at>?)<200 AND (SELECT COUNT(*) FROM tv_chat_messages763 WHERE at>?)<120 AND (SELECT COUNT(*) FROM tv_chat_messages763 WHERE room=? AND at>?)<45 AND (SELECT COUNT(*) FROM tv_chat_messages763 WHERE actor=? AND at>?)<1 AND (SELECT COUNT(*) FROM tv_chat_messages763 WHERE actor=? AND at>?)<30 AND (SELECT COUNT(*) FROM tv_chat_messages763 WHERE net=? AND at>?)<20';return okWrite(await db.prepare(q).bind(random(),session.room,now,session.actor,net,session.alias,body,now-DAY,session.room,now-DAY,now-60000,session.room,now-60000,session.actor,now-5000,session.actor,now-3600000,net,now-60000).run());}
async function addReport(db,session,net,id,reason,now){const q='INSERT OR IGNORE INTO tv_chat_reports763(id,actor,net,at,reason) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM tv_chat_messages763 WHERE id=? AND room=? AND at>? AND removed=0) AND (SELECT COUNT(*) FROM tv_chat_reports763)<600 AND (SELECT COUNT(*) FROM tv_chat_reports763 WHERE at>?)<500 AND (SELECT COUNT(*) FROM tv_chat_reports763 WHERE actor=? AND at>?)<10 AND (SELECT COUNT(*) FROM tv_chat_reports763 WHERE net=? AND at>?)<20 AND (SELECT COUNT(*) FROM tv_chat_reports763 WHERE at>?)<60';return okWrite(await db.prepare(q).bind(id,session.actor,net,now,reason,id,session.room,now-DAY,now-DAY,session.actor,now-3600000,net,now-3600000,now-60000).run());}
export async function sharedChatCleanup763(env,adminReady,now=Date.now()){
 if(!env?.TV_CHAT_DB?.prepare)return false;
 try{const db=env.TV_CHAT_DB;await db.batch([db.prepare('DELETE FROM tv_chat_reports763 WHERE at<? OR id IN (SELECT id FROM tv_chat_messages763 WHERE at<?)').bind(now-DAY,now-DAY),db.prepare('DELETE FROM tv_chat_messages763 WHERE at<?').bind(now-DAY)]);return true;}catch{return false;}
}
export async function sharedChatRequest763(r,{env,adminReady,adminAuthorized,readProof},now=Date.now()){
 const u=new URL(r.url),op=u.pathname.split('/').at(-1),isAdmin=op==='admin',post=r.method==='POST';
 if(u.pathname!=='/api/tv-shared-chat/'+op||u.search||!['session','read','post','report','admin'].includes(op)||!['GET','POST'].includes(r.method)||(!isAdmin&&((op==='read')===post))||!sameOrigin(r,post))return response({status:'denied'},403);
 if(isAdmin&&!await adminAuthorized())return response({status:'denied'},403);
 if(!ready(env,adminReady))return response({status:'unavailable'},503);
 const db=env.TV_CHAT_DB,secret=env.TV_CHAT_SECRET;
 try{
 if(isAdmin){
  if(post){if(r.headers.get('x-tv-chat-admin')!=='1')return response({status:'denied'},403);const d=await body(r);
   if(only(d,['action','confirm'])&&d.action==='init'&&d.confirm==='TV_CHAT_DB'){await db.batch(SCHEMA.map(sql=>db.prepare(sql)));return response({status:'ok'});}
   if(!only(d,['action','id','confirm'])||d.action!=='remove'||!/^[0-9a-f]{32}$/.test(d.id||'')||d.confirm!=='REMOVE '+d.id)return response({status:'invalid'},400);
   const changed=await db.prepare("UPDATE tv_chat_messages763 SET removed=1,body='',alias='' WHERE id=? AND removed=0").bind(d.id).run();return response({status:okWrite(changed)?'ok':'not-found'},okWrite(changed)?200:404);
  }
  await initialized(db);const a=await db.prepare('SELECT m.id,m.room,m.at,m.alias,m.body,m.removed,(SELECT COUNT(*) FROM tv_chat_reports763 r WHERE r.id=m.id AND r.at>?) AS reports FROM tv_chat_messages763 m WHERE m.at>? ORDER BY reports DESC,m.at DESC LIMIT 100').bind(now-DAY,now-DAY).all();return response({status:'ok',rows:a.results||[]});
 }
 if(op==='session'){const d=await body(r),t=only(d,['platform','id'])&&target(d.platform,d.id);if(!t)return response({status:'invalid'},400);const room=await verifiedRoom(r,t,readProof,now);if(!room)return response({status:'identity-unconfirmed'},409);await initialized(db);const session=await issue(r,secret,room,now);return response({status:'ok',ticket:session.ticket,expiresAt:session.expiresAt},200,session.set?{'set-cookie':session.set}:{});}
 const session=await verify(r,secret,now);if(!session)return response({status:'expired'},401);
 if(op==='read')return response({status:'ok',rows:await rows(db,session.room,now)});
 const net=await network(r,secret,now);if(!net)return response({status:'unavailable'},503);
 const d=await body(r);
 if(op==='post'){const message=only(d,['text'])&&textRow(d.text);if(!message)return response({status:'invalid'},400);if(!await addPost(db,session,net,message,now))return response({status:'rate-limited'},429);return response({status:'ok',rows:await rows(db,session.room,now)});}
 if(!only(d,['id','reason'])||!/^[0-9a-f]{32}$/.test(d.id||'')||!['spam','abuse','privacy','other'].includes(d.reason))return response({status:'invalid'},400);
 return await addReport(db,session,net,d.id,d.reason,now)?response({status:'ok'}):response({status:'not-accepted'},409);
 }catch{return response({status:'unavailable'},503);}
}
export function sharedChatAdminHtml763(){return '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KANACHINTV 共有コメント管理</title><style>body{font:16px system-ui,sans-serif;background:#f5f7fa;color:#162337;margin:0}main{max-width:900px;margin:auto;padding:16px}button{font:inherit;margin:4px;padding:7px}article{background:white;border:1px solid #ccd3de;padding:12px;margin:8px 0;overflow-wrap:anywhere}small{display:block;color:#56657a}</style><main><a href="/admin">← 管理トップ</a><h1>共有コメント管理</h1><p>専用TV_CHAT_DB・専用鍵・有効フラグが必要です。既存独自コメントは非公開のままです。公開は24時間、期限後は削除処理。通報順・新着最大100件。削除は本文を公開から除きます。</p><button id="init">専用DBを初期化</button><button id="refresh">更新</button><p id="status" role="status">取得中</p><div id="rows"></div></main><script>const by=id=>document.getElementById(id),api="/api/tv-shared-chat/admin";async function request(body){return fetch(api,body?{method:"POST",headers:{"content-type":"application/json","x-tv-chat-admin":"1"},body:JSON.stringify(body),cache:"no-store"}:{cache:"no-store"}).then(r=>r.json());}function msg(text){by("status").textContent=text}async function load(){try{const d=await request();if(d.status!=="ok"){msg("未設定・初期化待ち、または取得不可");return}by("rows").replaceChildren();for(const r of d.rows){const item=document.createElement("article"),head=document.createElement("small"),body=document.createElement("p");head.textContent=r.room+" ／ "+new Date(r.at).toLocaleString("ja-JP")+" ／ 通報 "+r.reports+"件";body.textContent=r.removed?"削除済み":r.alias+"： "+r.body;item.append(head,body);if(!r.removed){const button=document.createElement("button");button.textContent="本文を削除";button.onclick=async()=>{if(!confirm("この公開コメントを削除しますか？"))return;try{const result=await request({action:"remove",id:r.id,confirm:"REMOVE "+r.id});if(result.status!=="ok"){msg("削除できません");return}await load()}catch{msg("削除できません")}};item.append(button)}by("rows").append(item)}msg("取得 "+d.rows.length+"件")}catch{msg("取得できません")}}by("refresh").onclick=load;by("init").onclick=async()=>{if(!confirm("専用TV_CHAT_DBに共有コメント用テーブルだけを作成しますか？"))return;try{const d=await request({action:"init",confirm:"TV_CHAT_DB"});if(d.status!=="ok"){msg("初期化できません");return}await load()}catch{msg("初期化できません")}};load();</script></html>';}
