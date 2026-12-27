'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const mod=require('../rankings/kick-raid-commands-319.cjs'),{sqliteArchive308}=require('../rankings/home-archive.cjs');
(async()=>{
 const now=Date.now(),targets=new Map([['caster',{bid:101}],['target',{bid:202}]]),p={broadcaster:{channel_slug:'caster',user_id:101,is_anonymous:false},sender:{channel_slug:'caster',user_id:101,is_anonymous:false},content:'/host @target',created_at:new Date(now).toISOString()};
 const valid=mod.detectKickCommand319(p,targets,now);assert.deepEqual(valid,{at:now,from:'caster',to:'target',kind:'host',targetVerified:true,confirmed:false});
 for(const content of ['hello /host target','!host target','/host target extra','/host https://kick.com/target','/host caster','/host target\n','/host target @other','/host target https://x','/host @'])assert.equal(mod.detectKickCommand319({...p,content},targets,now),null,content);
 for(const sender of [{...p.sender,user_id:202},{...p.sender,is_anonymous:true},{...p.sender,channel_slug:'target'}])assert.equal(mod.detectKickCommand319({...p,sender},targets,now),null);
 assert.equal(mod.detectKickCommand319({...p,replies_to:{content:'/host target'}},targets,now),null);
 assert.equal(mod.detectKickCommand319({...p,content:'/raid other'},targets,now).targetVerified,false);assert.deepEqual(mod.detectKickCommand319({...p,content:'/raid'},targets,now),{at:now,from:'caster',to:'',kind:'raid',targetVerified:false,confirmed:false});
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kick-command319-')),db=new DatabaseSync(path.join(dir,'webhooks.sqlite')),archive=sqliteArchive308(path.join(dir,'archive'));try{
  mod.initKickCommands319(db);
  for(let i=0;i<35;i++)assert.equal(mod.recordKickCommand319(db,i===34?{...p,content:'/raid other'}:p,targets,now+i,Buffer.alloc(32,7),'msg-'+i),true);
  mod.recordKickCommand319(db,p,targets,now,Buffer.alloc(32,7),'msg-0');const pending=mod.pendingKickCommands319(db);assert.equal(pending.length,35);assert.equal(JSON.stringify(pending).includes('/host @target'),false);assert.equal(JSON.stringify(pending).includes('msg-0'),false);
  const ids=await archive.tx(st=>mod.saveKickCommands319(st,pending,now));mod.ackKickCommands319(db,ids);assert.equal(mod.pendingKickCommands319(db).length,0);
  const first=await mod.readKickCommands319(archive.storage,null,null,now);assert.equal(first.rows.length,30);const last=await mod.readKickCommands319(archive.storage,null,first.nextCursor,now);assert.equal(last.rows.length,5);assert.equal(last.nextCursor,null);
  assert.equal((await mod.readKickCommands319(archive.storage,'other',null,now)).rows.length,0,'unverified target not attributed to individual creator');
  assert.equal((await mod.readKickCommands319(archive.storage,'target',null,now)).rows.length,30);assert.equal((await mod.readKickCommands319(archive.storage,'caster',null,now)).rows.length,30);
  assert.equal((await mod.readKickCommands319(archive.storage,'target',first.nextCursor,now)).status,'error');
 }finally{archive.close();db.close();fs.rmSync(dir,{recursive:true,force:true});}
 if(process.env.KICK319_STAGE){
  const {createHomeKick}=require(path.join(process.env.KICK319_STAGE,'server.cjs')),dir=fs.mkdtempSync(path.join(os.tmpdir(),'kick-signed319-'));
  const {privateKey,publicKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048}),sub='01AAAAAAAAAAAAAAAAAAAAAAAA',sub2='01BBBBBBBBBBBBBBBBBBBBBBBB';
  const subscriptions=[{id:sub,method:'webhook',version:1,event:'chat.message.sent',broadcaster_user_id:101},{id:sub2,method:'webhook',version:1,event:'chat.message.sent',broadcaster_user_id:202}];
  const read=async(url,opts)=>{if(url.endsWith('/public-key'))return publicKey.export({type:'spki',format:'pem'});if(url.includes('/channels?'))return JSON.stringify({data:[{slug:'caster',broadcaster_user_id:101},{slug:'target',broadcaster_user_id:202}]});if(url.endsWith('/events/subscriptions'))return JSON.stringify({data:opts?.method==='POST'?[]:subscriptions});throw Error('unexpected URL');};
  let tick=now;const h=createHomeKick({dir,enabled:true,configured:true,read,getToken:async()=>'fixture',clock:()=>tick});
  try{
   await h.sync([{id:'caster'},{id:'target'}]);
   function signed(payload,id,bad=false){const raw=Buffer.from(JSON.stringify(payload)),timestamp=new Date(tick).toISOString(),sig=crypto.sign('RSA-SHA256',Buffer.concat([Buffer.from(id+'.'+timestamp+'.'),raw]),privateKey).toString('base64');return h.processEvent({'kick-event-type':'chat.message.sent','kick-event-version':'1','kick-event-subscription-id':sub,'kick-event-message-id':id,'kick-event-message-timestamp':timestamp,'kick-event-signature':bad?'wrong':sig},raw,tick);}
   const id='01CCCCCCCCCCCCCCCCCCCCCCCC';assert.equal(signed(p,id,true),403);assert.equal(signed({...p,sender:{...p.sender,user_id:202}},'01DDDDDDDDDDDDDDDDDDDDDDDD'),204);assert.equal(signed(p,id),204);assert.equal(signed(p,id),204);const rows=h.pendingRaidCommands319();assert.equal(rows.length,1);assert.equal(rows[0].from,'caster');assert.equal(rows[0].to,'target');assert.equal(rows[0].confirmed,false);h.ackRaidCommands319([rows[0].id]);assert.equal(h.pendingRaidCommands319().length,0);
   // The broadcaster has left the top list while its official subscription still exists.
   tick=now+30000;await h.sync([{id:'target'}]);
   const p2={...p,created_at:new Date(tick).toISOString()},fresh='01EEEEEEEEEEEEEEEEEEEEEEEE';
   assert.equal(signed(p2,fresh,true),403);
   assert.equal(signed({...p2,content:'ordinary message'},'01FFFFFFFFFFFFFFFFFFFFFFFF'),204);
   assert.equal(signed({...p2,content:'/raid unknown'},'01GGGGGGGGGGGGGGGGGGGGGGGG'),204);
   assert.equal(signed({...p2,sender:{...p2.sender,user_id:202}},'01HHHHHHHHHHHHHHHHHHHHHHHH'),204);
   assert.equal(h.pendingRaidCommands319().length,0);
   assert.equal(signed(p2,fresh),204);assert.equal(signed(p2,fresh),204);assert.equal(h.pendingRaidCommands319().length,1);
   assert.equal(h.pendingRaidCommands319()[0].targetVerified,true);
   tick=now+901000;await h.sync([{id:'target'}]);
   assert.equal(signed({...p2,created_at:new Date(tick).toISOString()},'01JJJJJJJJJJJJJJJJJJJJJJJJ'),204);assert.equal(h.pendingRaidCommands319().length,1,'expired identity is not accepted');

  }finally{h.close();fs.rmSync(dir,{recursive:true,force:true});}
  console.log('Generated home runtime signed webhook path verified; wrong signature/viewer/duplicate rejected');
 }
 console.log('Command parsing, no raw data, SQLite transfer, sender and verified target scope, pagination passed');
})().catch(e=>{console.error(e);process.exitCode=1});
