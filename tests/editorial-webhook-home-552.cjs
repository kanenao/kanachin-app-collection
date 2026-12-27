'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const stage=process.env.EDITORIAL552_STAGE;if(!stage)throw Error('exact candidate required');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kick-expression552-')),now=Date.now(),{privateKey,publicKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048});
let tick=now,start=now-600000;
const sub='01AAAAAAAAAAAAAAAAAAAAAAAA',subscriptions=[{id:sub,method:'webhook',version:1,event:'chat.message.sent',broadcaster_user_id:101}];
const read=async(url,opts)=>{if(url.endsWith('/public-key'))return publicKey.export({type:'spki',format:'pem'});if(url.includes('/channels?'))return JSON.stringify({data:[{slug:'caster',broadcaster_user_id:101,stream:{is_live:true,start_time:new Date(start).toISOString()}}]});if(url.endsWith('/events/subscriptions'))return JSON.stringify({data:opts?.method==='POST'?[]:subscriptions});throw Error('unexpected source');};
const row=()=>({id:'caster',startedAt:new Date(start).toISOString(),kickOfficialId:101}),{createHomeKick}=require(path.join(stage,'server.cjs')),h=createHomeKick({dir,enabled:true,configured:true,read,getToken:async()=>'fixture',clock:()=>tick});
(async()=>{try{
 await h.sync([row()]);
 function signed(content,index,bad=false,extra={}){const id='01'+String(index).padStart(24,'0'),timestamp=new Date(tick).toISOString(),payload={broadcaster:{channel_slug:'caster',user_id:101},sender:{channel_slug:'UNIQUE_SENDER',user_id:321},content,created_at:new Date(tick-15000+index*100).toISOString(),...extra},raw=Buffer.from(JSON.stringify(payload)),sig=crypto.sign('RSA-SHA256',Buffer.concat([Buffer.from(id+'.'+timestamp+'.'),raw]),privateKey).toString('base64');return h.processEvent({'kick-event-type':'chat.message.sent','kick-event-version':'1','kick-event-subscription-id':sub,'kick-event-message-id':id,'kick-event-message-timestamp':timestamp,'kick-event-signature':bad?'invalid':sig},raw,tick);}
 a.equal(signed('草',90,true),403);const words=['がんばれ','頑張って','応援してる','草','ｗｗ','www','なぜ？','質問？','どう？'];for(let i=0;i<words.length;i++)a.equal(signed(words[i],i+1),204);
 a.equal(signed(words[0],1),204,'duplicate receipt not counted');
 const result=h.editorialComment552(row(),tick,tick);a.ok(result);a.equal(result.n,9);a.deepEqual(result.counts,{cheer:3,laugh:3,question:3});a.equal(result.source,'official-kick-webhook-expression-v1');a.doesNotMatch(JSON.stringify(result),/UNIQUE_SENDER|がんばれ|質問？|sender|user_id/);
 a.equal(h.editorialComment552({...row(),startedAt:new Date(start+1).toISOString()},tick,tick),null);
 a.equal(h.editorialComment552(row(),tick-15000,tick),null,'no observations after article cutoff');
 a.equal(h.editorialComment552(row(),tick,tick+91000),null,'expired registration');
 tick+=60000;start=tick-1000;await h.sync([row()]);
 a.equal(h.editorialComment552(row(),tick,tick),null,'new session clears old anonymous sample');
 console.log('Exact home signed webhook, dedup, fixed anonymous counts, same live session/cutoff, expiration and restart PASS');
 }finally{h.close();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
