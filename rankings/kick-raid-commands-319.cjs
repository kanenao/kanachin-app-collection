'use strict';
// Called only after the existing signed Kick Webhook is validated against its subscription.
// No raw content, personal sender IDs, profile links or unverified raid counts are saved.
const crypto=require('node:crypto');
const slug=s=>typeof s==='string'&&/^[a-z0-9_-]{1,40}$/.test(s);
const num=x=>Number.isSafeInteger(x)&&x>0;
const normalize=s=>typeof s==='string'?s.toLowerCase():'';
function detectKickCommand319(payload,targets,at){
 const c=payload?.content;if(typeof c!=='string'||c.length>60)return null;
 // No unstructured or quoted chat, multi-target or URL matches; no !raid bot command.
 const match=/^\/(host|raid)(?:[ \t]+@?([A-Za-z0-9_-]{1,40}))?[ \t]*(?![\s\S])/i.exec(c);
 if(!match||!num(at)||payload.replies_to!=null)return null;
 const b=payload.broadcaster,s=payload.sender,from=normalize(b?.channel_slug),to=normalize(match[2]);
 if(!num(b?.user_id)||s?.user_id!==b.user_id||b.is_anonymous!==false||s.is_anonymous!==false||normalize(s.channel_slug)!==from||!slug(from)||(to!==''&&!slug(to))||from===to||targets?.get(from)?.bid!==b.user_id)return null;
 return {at,from,to,kind:match[1].toLowerCase(),targetVerified:to!==''&&num(targets.get(to)?.bid),confirmed:false};
}
function initKickCommands319(db){
 db.exec("CREATE TABLE IF NOT EXISTS raid_command_observations319(id TEXT PRIMARY KEY,at INTEGER NOT NULL,from_slug TEXT NOT NULL,to_slug TEXT NOT NULL,kind TEXT NOT NULL,target_verified INTEGER NOT NULL,archived INTEGER NOT NULL DEFAULT 0); CREATE INDEX IF NOT EXISTS raid_command_pending319 ON raid_command_observations319(archived,at);");
}
function recordKickCommand319(db,p,targets,at,secret,message){
 const x=detectKickCommand319(p,targets,at);if(!x)return false;
 const id=crypto.createHmac('sha256',secret).update('kick-command-319:'+message).digest('hex');
 db.prepare('INSERT OR IGNORE INTO raid_command_observations319(id,at,from_slug,to_slug,kind,target_verified) VALUES(?,?,?,?,?,?)').run(id,x.at,x.from,x.to,x.kind,Number(x.targetVerified));return true;
}
function pendingKickCommands319(db){
 if(!db)return [];
 return db.prepare('SELECT id,at,from_slug AS "from",to_slug AS "to",kind,target_verified AS targetVerified FROM raid_command_observations319 WHERE archived=0 ORDER BY at,id LIMIT 100').all().map(r=>({...r,targetVerified:r.targetVerified===1,confirmed:false}));
}
function ackKickCommands319(db,ids){if(!db||!Array.isArray(ids))return;const q=db.prepare('UPDATE raid_command_observations319 SET archived=1 WHERE id=?');for(const id of ids.slice(0,100))if(/^[a-f0-9]{64}$/.test(id))q.run(id);}
const PREFIX='kick-command-319:',CHANNEL='kick-command-channel-319:';
function commandPrefix319(handle){return handle===null?PREFIX:slug(handle)?CHANNEL+handle+':':null;}
function validCommandRow319(r,now){return r&&typeof r.id==='string'&&/^[a-f0-9]{64}$/.test(r.id)&&num(r.at)&&r.at<=now+60000&&slug(r.from)&&(slug(r.to)||r.to===''&&r.targetVerified===false)&&r.from!==r.to&&['host','raid'].includes(r.kind)&&typeof r.targetVerified==='boolean'&&r.confirmed===false;}
async function saveKickCommands319(storage,rows,now=Date.now()){
 const write={},ids=[];for(const r of (rows||[]).slice(0,100)){if(!validCommandRow319(r,now))continue;const clean={id:r.id,at:r.at,from:r.from,to:r.to,kind:r.kind,targetVerified:r.targetVerified,confirmed:false};
  const suffix=String(r.at).padStart(13,'0')+':'+r.id;
  write[PREFIX+suffix]=clean;write[CHANNEL+r.from+':'+suffix]=clean;
  // Do not associate an unverified target string with somebody's creator page.
  if(r.targetVerified)write[CHANNEL+r.to+':'+suffix]=clean;
  ids.push(r.id);
 }if(ids.length)await storage.put(write);return ids;
}
async function readKickCommands319(storage,handle=null,cursor=null,now=Date.now()){
 const prefix=commandPrefix319(handle);
 if(!prefix||cursor!==null&&(typeof cursor!=='string'||!cursor.startsWith(prefix)||!/^\d{13}:[a-f0-9]{64}$/.test(cursor.slice(prefix.length))))return {status:'error',rows:[]};
 const all=[...await storage.list({prefix,reverse:true,limit:31,...(cursor?{end:cursor}:{})})],page=all.slice(0,30);
 return {status:'ok',rows:page.map(([,r])=>r).filter(r=>validCommandRow319(r,now)).map(({id,at,from,to,kind,targetVerified})=>({id,at,from,to,kind,targetVerified,confirmed:false})),nextCursor:all.length>30?page.at(-1)[0]:null,retention:'no-expiry',checkedAt:now,note:'配信者本人の署名済み公開チャットのコマンド観測。実際のレイド・移動人数・到着は未確認。'};
}

// Short-lived identity cache from successful official channel lookups only. No new subscriptions.
function retainKickCommandTargets546(cache,next,now){
 for(const [k,v] of cache)if(!num(v?.seenAt)||now-v.seenAt>=900000||v.seenAt>now)cache.delete(k);
 for(const [k,v] of next){
  if(!slug(k)||!num(v?.bid))continue;
  for(const [old,q] of cache)if(old!==k&&q.bid===v.bid)cache.delete(old);
  cache.delete(k);cache.set(k,{bid:v.bid,seenAt:now});
 }
 while(cache.size>250)cache.delete(cache.keys().next().value);
}
function recordRecentKickCommand546(db,p,cache,at,secret,message,now,verifiedOnly=false){
 if(typeof p?.content!=='string'||!/^\/(host|raid)\b/i.test(p.content))return false;
 const targets=new Map([...cache].filter(([,v])=>num(v?.seenAt)&&v.seenAt<=now&&now-v.seenAt<900000));
 const x=detectKickCommand319(p,targets,at);
 if(!x||verifiedOnly&&!x.targetVerified)return false;
 return recordKickCommand319(db,p,targets,at,secret,message);
}
module.exports={retainKickCommandTargets546,recordRecentKickCommand546,detectKickCommand319,initKickCommands319,recordKickCommand319,pendingKickCommands319,ackKickCommands319,saveKickCommands319,readKickCommands319};
