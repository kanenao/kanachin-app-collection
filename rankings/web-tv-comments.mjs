// Opt-in moderated Web TV comments; no raw IPs, names or unapproved text exposed publicly.
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const table="CREATE TABLE IF NOT EXISTS web_tv_comments_v1 (id TEXT PRIMARY KEY, submitted_at INTEGER NOT NULL, bucket INTEGER NOT NULL, actor TEXT NOT NULL, body TEXT NOT NULL, approved_at INTEGER, UNIQUE(actor,bucket))";
const index="CREATE INDEX IF NOT EXISTS web_tv_comments_v1_time ON web_tv_comments_v1(submitted_at)";
export function cleanTvComment(value){
 if(typeof value!=='string'||value.length>80||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069<>]/u.test(value))return null;
 const body=value.trim().replace(/\s+/gu,' ');
 return body&&!/^[12] \d{6}$/.test(body)&&!/(?:https?:\/\/|www\.)/i.test(body)?body:null;
}
async function read(request){
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||'')||!request.body)throw Error('json');
 const reader=request.body.getReader(),decoder=new TextDecoder();let s='',size=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048)throw Error('size');s+=decoder.decode(value,{stream:true});}return JSON.parse(s+decoder.decode());}finally{await reader.cancel().catch(()=>{});}
}
async function actorKey(ip,secret,now){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(Math.floor(now/86400000)+'|'+ip)));
 return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
}
async function authorized(req,secret){
 const header=req.headers.get('authorization')||'';
 if(!header.startsWith('Bearer ')||header.length>160)return false;
 const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
 const a=await hash(header.slice(7)),b=await hash(secret);let diff=0;for(let i=0;i<32;i++)diff|=a[i]^b[i];return diff===0;
}
export async function webTvCommentsRoute(request,env,clock=Date.now){
 const secret=env.WEB_TV_COMMENT_TOKEN,db=env.KICK_GIFT_DB,now=clock(),url=new URL(request.url),admin=url.searchParams.get('admin')==='1';
 if(url.searchParams.has('room'))return rankingRoomComments(request,env,clock);
 if(env.WEB_TV_ENABLED!=='1'||env.WEB_TV_COMMENTS_ENABLED!=='1'||typeof secret!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(secret)||!db)return json({status:'disabled',items:[]},request.method==='GET'?200:404);
 if(admin&&!await authorized(request,secret))return json({status:'unauthorized'},401);
 if(!['GET','POST'].includes(request.method))return json({status:'method-not-allowed'},405);
 let input=null;
 if(request.method==='POST'){
  if(!admin&&request.headers.get('origin')!==url.origin)return json({status:'forbidden'},403);
  try{input=await read(request);}catch{return json({status:'invalid'},400);}
 }
 try{
  await db.prepare(table).run();await db.prepare(index).run();
  await db.prepare('DELETE FROM web_tv_comments_v1 WHERE submitted_at < ?').bind(now-3600000).run();
  if(request.method==='GET'){
   const q=admin?'SELECT id,body,submitted_at,approved_at FROM web_tv_comments_v1 WHERE approved_at IS NULL AND submitted_at >= ? ORDER BY submitted_at ASC LIMIT 100':'SELECT id,body,approved_at FROM web_tv_comments_v1 WHERE approved_at >= ? AND approved_at <= ? ORDER BY approved_at ASC,id ASC LIMIT 50';
   const rows=admin?await db.prepare(q).bind(now-3600000).all():await db.prepare(q).bind(now-20000,now).all();
   return json({schema:1,status:'ok',observedAt:now,items:(rows.results||[]).map(r=>admin?{id:r.id,text:r.body,submittedAt:r.submitted_at}:{id:r.id,text:r.body,approvedAt:r.approved_at})});
  }
  if(admin){
   if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(input?.id||'')||!['approve','reject','revoke'].includes(input?.action))return json({status:'invalid'},400);
   const q=input.action==='approve'?'UPDATE web_tv_comments_v1 SET approved_at=? WHERE id=? AND approved_at IS NULL AND submitted_at>=?':'UPDATE web_tv_comments_v1 SET approved_at=0,body=\'\' WHERE id=? AND '+(input.action==='revoke'?'approved_at>0':'approved_at IS NULL');
   const result=input.action==='approve'?await db.prepare(q).bind(now,input.id,now-3600000).run():await db.prepare(q).bind(input.id).run();
   return json({status:result.meta?.changes===1?'accepted':'not-found'},result.meta?.changes===1?200:404);
  }
  const body=cleanTvComment(input?.text),ip=request.headers.get('cf-connecting-ip');
  if(!body)return json({status:'invalid'},400);
  if(!ip||ip.length>64||!/^[0-9a-f:.]+$/i.test(ip))return json({status:'unavailable'},503);
  const actor=await actorKey(ip,secret,now),bucket=Math.floor(now/30000);
  // One submission per source per 30-second bucket, hard cap 1000 stored rows. Single atomic insert.
  const result=await db.prepare('INSERT OR IGNORE INTO web_tv_comments_v1 (id,submitted_at,bucket,actor,body) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM web_tv_comments_v1)<1000').bind(crypto.randomUUID(),now,bucket,actor,body).run();
  return result.meta?.changes===1?json({status:'pending'},202):json({status:'rate-limited'},429);
 }catch{return json({status:'unavailable'},503);}
}

// Persistent creator rooms share the existing moderation, rate limits and bounded retention.
// Legacy broadcast room keys remain accepted for older clients.
export function validRankingCommentRoom(room,now=Date.now()){
 if(typeof room!=='string')return false;
 if(/^creator\|nico\|(user|channel):[1-9]\d{0,14}$/.test(room)||/^creator\|kick\|[a-z0-9_-]{1,40}$/.test(room))return true;
 const m=/^(nico|kick)\|([a-z0-9_-]{1,40})\|([0-9]{13})$/.exec(room);
 return !!m&&(m[1]==='kick'||/^lv\d{5,15}$/.test(m[2]))&&Number(m[3])<=now+30000&&Number(m[3])>=now-14*86400000;
}
async function rankingRoomComments(request,env,clock){
 const url=new URL(request.url),room=url.searchParams.get('room'),admin=url.searchParams.get('admin')==='1',now=clock(),secret=env.WEB_TV_COMMENT_TOKEN,db=env.KICK_GIFT_DB;
 if(env.RANKING_TV_COMMENTS_ENABLED!=='1'||env.WEB_TV_COMMENTS_ENABLED!=='1'||typeof secret!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(secret)||!db)return json({status:'disabled',items:[]},request.method==='GET'?200:404);
 if(admin&&!await authorized(request,secret))return json({status:'unauthorized'},401);
 if(!validRankingCommentRoom(room,now)&&!(admin&&room==='all'))return json({status:'invalid'},400);
 if(!['GET','POST'].includes(request.method))return json({status:'method-not-allowed'},405);
 let input;
 if(request.method==='POST'){if(request.headers.get('origin')!==url.origin)return json({status:'forbidden'},403);try{input=await read(request);}catch{return json({status:'invalid'},400);}}
 try{
  await db.prepare('CREATE TABLE IF NOT EXISTS web_tv_room_comments_v1 (id TEXT PRIMARY KEY, room TEXT NOT NULL, submitted_at INTEGER NOT NULL, bucket INTEGER NOT NULL, actor TEXT NOT NULL, body TEXT NOT NULL, approved_at INTEGER, UNIQUE(actor,bucket))').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS web_tv_room_comments_v1_room ON web_tv_room_comments_v1(room,approved_at)').run();
  await db.prepare('DELETE FROM web_tv_room_comments_v1 WHERE submitted_at<?').bind(now-3600000).run();
  if(request.method==='GET'){
   if(admin){const result=await db.prepare('SELECT id,room,body,submitted_at FROM web_tv_room_comments_v1 WHERE approved_at IS NULL AND (?=\'all\' OR room=?) ORDER BY submitted_at ASC LIMIT 100').bind(room,room).all();return json({schema:1,status:'ok',items:(result.results||[]).map(r=>({id:r.id,room:r.room,text:r.body,submittedAt:r.submitted_at}))});}
   const result=await db.prepare('SELECT id,body,approved_at FROM web_tv_room_comments_v1 WHERE room=? AND approved_at>0 AND approved_at<=? ORDER BY approved_at DESC,id DESC LIMIT 100').bind(room,now).all();
   return json({schema:1,status:'ok',room,items:(result.results||[]).reverse().map(r=>({id:r.id,text:r.body,approvedAt:r.approved_at}))});
  }
  if(admin){
   if(!/^[a-f0-9-]{36}$/.test(input?.id||'')||!['approve','reject','revoke'].includes(input?.action))return json({status:'invalid'},400);
   const q=input.action==='approve'?'UPDATE web_tv_room_comments_v1 SET approved_at=? WHERE id=? AND (?=\'all\' OR room=?) AND approved_at IS NULL':'UPDATE web_tv_room_comments_v1 SET approved_at=0,body=\'\' WHERE id=? AND (?=\'all\' OR room=?) AND '+(input.action==='revoke'?'approved_at>0':'approved_at IS NULL');
   const args=input.action==='approve'?[now,input.id,room,room]:[input.id,room,room];const result=await db.prepare(q).bind(...args).run();return json({status:result.meta?.changes===1?'accepted':'not-found'},result.meta?.changes===1?200:404);
  }
  const body=cleanTvComment(input?.text),ip=request.headers.get('cf-connecting-ip');if(!body)return json({status:'invalid'},400);if(!ip||ip.length>64||!/^[0-9a-f:.]+$/i.test(ip))return json({status:'unavailable'},503);
  const actor=await actorKey(ip,secret,now),bucket=Math.floor(now/30000);
  const result=await db.prepare('INSERT OR IGNORE INTO web_tv_room_comments_v1(id,room,submitted_at,bucket,actor,body) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM web_tv_room_comments_v1)<5000').bind(crypto.randomUUID(),room,now,bucket,actor,body).run();
  return result.meta?.changes===1?json({status:'pending'},202):json({status:'rate-limited'},429);
 }catch{return json({status:'unavailable'},503);}
}
