'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createKickChatPattern567}=require('../rankings/kick-chat-pattern-567.cjs');
const now=Date.UTC(2026,11,28,10),start=now-600000,bid=101,row={id:'caster',startedAt:new Date(start).toISOString(),kickBroadcasterId:bid},targets=new Map([[row.id,{bid}]]),subs=new Map([['sub',{kind:'chat.message.sent',bid}]]);
const message=(i,text)=>({sender:{user_id:i,is_anonymous:false},content:text});
const samples=Array.from({length:24},(_,i)=>({id:i%6+10,at:now-22000+i*500,text:'unique fixture words '+i}));
const patterned=Array.from({length:24},(_,i)=>({id:i<8?10:i<16?11:i%4+12,at:now-22000+i*200,text:i<8?'synthetic repeating phrase alpha':i<16?'synthetic repeating phrase bravo':'unique synthetic words '+i}));
const evalRows=(events)=>{const o=createKickChatPattern567(()=>now);try{o.sync([row],targets,subs,now-65000);o.sync([row],targets,subs,now-30000);for(const p of events)o.observe(bid,message(p.id,p.text),p.at,p.at);return o.summary(row,bid,now);}finally{o.close()}};
const normal=evalRows(samples);assert.equal(normal.total,24);assert.equal(normal.combined,false);
const q=evalRows(patterned);assert.equal(q.combined,true);assert.equal(q.repeatMessages,16);assert.equal(q.burstMessages>=16,true);
assert.equal(evalRows(samples.map(p=>({...p,text:'同一の応援フレーズです'}))).combined,false,'one audience phrase is not a composite warning');
assert.equal(evalRows(samples.map(p=>({...p,text:'👏👏👏👏'}))),null,'emoji-only is not comparable');
assert.equal(evalRows(samples.map(p=>({...p,id:10}))),null,'small audience cannot be individually inferred');
assert.equal(JSON.stringify(q).includes('synthetic'),false);assert.deepEqual(Object.keys(q).sort(),['at','burstMessages','combined','crossMessages','eligible','model','repeatMessages','seconds','source','start','total'].sort());
const o=createKickChatPattern567(()=>now);try{o.sync([row],targets,subs,now-65000);o.sync([row],targets,subs,now-30000);
 for(const p of patterned)o.observe(bid,message(p.id,p.text),p.at,p.at+60000);assert.equal(o.summary(row,bid,now),null,'delayed arrivals cannot create burst');
 for(let n=0;n<301;n++)o.observe(bid,message(n%6+10,'synthetic fixture words '+n),now-1000,now-1000);assert.equal(o.summary(row,bid,now),null,'overflow is not sampled as certainty');
 o.sync([{...row,startedAt:new Date(now-30000).toISOString()}],targets,subs,now);assert.equal(o.summary(row,bid,now),null,'same slug different session resets');
}finally{o.close()}
(async()=>{const {validKickChatPattern567}=await import('../rankings/kick-chat-pattern-validation-567.mjs');assert.deepEqual(validKickChatPattern567(q,start,now),q);assert.equal(validKickChatPattern567(q,start+1000,now),null);assert.equal(validKickChatPattern567(q,start,now+60001),null);assert.equal(validKickChatPattern567({...q,crossMessages:301},start,now),null);assert.equal(validKickChatPattern567({...normal,combined:true},start,now),null);
 const worker=fs.readFileSync(path.resolve(__dirname,'../worker.js'),'utf8'),begin=worker.indexOf('function rankingLite('),end=worker.indexOf('// The badge join',begin);assert.ok(begin>=0&&end>begin);const lite=new Function(worker.slice(begin,end)+';return rankingLite;')();const mobile=lite({status:'ok',frames:{kick:{entries:[{id:'caster',kickChatPattern567:q,privateText:'not-transfer'}]}}},'kick');assert.deepEqual(mobile.frames.kick.entries[0].kickChatPattern567,q);assert.equal(mobile.frames.kick.entries[0].privateText,undefined);
 if(process.env.KICK567_STAGE){
  const {createHomeKick}=require(path.join(process.env.KICK567_STAGE,'server.cjs')),dir=fs.mkdtempSync(path.join(os.tmpdir(),'kick-chat567-')),keys=crypto.generateKeyPairSync('rsa',{modulusLength:2048}),sub='01AAAAAAAAAAAAAAAAAAAAAAAA',clock={value:now-65000};
  const read=async(u,opts)=>{if(u.endsWith('/public-key'))return keys.publicKey.export({type:'spki',format:'pem'});if(u.includes('/channels?'))return JSON.stringify({data:[{slug:'caster',broadcaster_user_id:bid}]});if(u.endsWith('/events/subscriptions'))return JSON.stringify({data:opts?.method==='POST'?[]:[{id:sub,method:'webhook',version:1,event:'chat.message.sent',broadcaster_user_id:bid}]});throw Error('unexpected request');};
  const h=createHomeKick({dir,enabled:true,configured:true,read,getToken:async()=>'fixture',clock:()=>clock.value});
  try{await h.sync([row]);clock.value=now-30000;await h.sync([row]);
   const signed=(p,i,bad=false)=>{clock.value=p.at;const payload={broadcaster:{channel_slug:'caster',user_id:bid,is_anonymous:false},sender:{user_id:p.id,is_anonymous:false,channel_slug:'fixture'},content:p.text,created_at:new Date(p.at).toISOString()},raw=Buffer.from(JSON.stringify(payload)),ts=new Date(p.at).toISOString(),mid='01'+String(i).padStart(24,'0'),sig=crypto.sign('RSA-SHA256',Buffer.concat([Buffer.from(mid+'.'+ts+'.'),raw]),keys.privateKey).toString('base64');
    return h.processEvent({'kick-event-type':'chat.message.sent','kick-event-version':'1','kick-event-subscription-id':sub,'kick-event-message-id':mid,'kick-event-message-timestamp':ts,'kick-event-signature':bad?'wrong':sig},raw,clock.value);};
   assert.equal(signed(patterned[0],999,true),403);for(const [i,p] of patterned.entries())assert.equal(signed(p,i),204);assert.equal(signed(patterned.at(-1),23),204,'receipt duplicate not counted');
   clock.value=now;const r={...row};h.apply(r,now);assert.equal(r.kickChatPattern567?.total,24);assert.equal(r.kickChatPattern567?.combined,true);
   assert.equal(JSON.stringify(r.kickChatPattern567).includes('synthetic'),false);console.log('Generated home signed webhook: exact-session aggregate and receipt dedupe PASS');
  }finally{h.close();fs.rmSync(dir,{recursive:true,force:true});}
 }
 console.log('Kick anonymous group pattern bounded window, ordinary cheer, low coverage, session and schema checks PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
