'use strict';
// Test child only. The authenticated local loopback route is allowed;
 // external services (including external fetch, media, sockets and helpers) are not.
const net=require('node:net'),cp=require('node:child_process'),Module=require('node:module');
const loop=host=>host==='127.0.0.1'||host==='::1'||host==='localhost'||host==='[::1]';
const realFetch=globalThis.fetch;globalThis.fetch=(input,init)=>{const u=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);if(u.protocol!=='http:'||!loop(u.hostname))return Promise.reject(Error('fixture external fetch closed'));return realFetch(input,init);};
const connect=net.Socket.prototype.connect;net.Socket.prototype.connect=function(...args){const a=Array.isArray(args[0])?args[0]:args,v=a[0];const host=typeof v==='object'&&v?v.host:typeof a[1]==='string'?a[1]:undefined;const port=typeof v==='object'&&v?v.port:typeof v==='number'?v:null;if(!Number.isInteger(Number(port))||Number(port)<=0||host&&!loop(host)||typeof v==='object'&&v.path)throw Error('fixture external socket closed');return connect.apply(this,args);};
globalThis.WebSocket=class {constructor(){throw Error('fixture external websocket closed')}};
for(const k of ['spawn','spawnSync','exec','execSync','execFile','execFileSync','fork'])cp[k]=()=>{throw Error('fixture external helper closed');};
// Fixture-only read callback, injected only in the compiled copy. It is
// never included in the review bundle and cannot be configured in production.
const old=Module.prototype._compile,anchor="()=>({niconico:publicRows.niconico,kick:publicRows.kick,errors:{niconico:errors.niconico,kick:errors.kick}})";
Module.prototype._compile=function(s,f){
 if(process.env.DIRECT_935_FIXTURE_RAW==='1'&&f.endsWith('server.cjs')&&s.includes(anchor)&&s.includes("const p=u.pathname;")){
  if(s.split(anchor).length!==2)throw Error('fixture raw anchor conflict');
  s=s.replace(anchor,`()=>{const n=Date.now(),at=new Date(n-1000).toISOString(),startedAt=new Date(Math.floor((n-600000)/1000)*1000).toISOString();return {niconico:{source:'ニコニコ生放送・公式直接取得',at,stale:false,rows:[{id:'lv123456',providerKind:'user',userId:'123',channelId:'',startedAt,nicoObservedAt:n-1000}]},kick:{source:'Kick公式API',at,stale:false,rows:[{id:'fixture',kickBroadcasterId:'12345',startedAt}]},errors:{}}}`);
 }
 return old.call(this,s,f);
};
