'use strict';
// Isolated test child only. Never starts external sockets, media or helpers.
const net=require('node:net'),cp=require('node:child_process');
const loop=host=>host==='127.0.0.1'||host==='::1'||host==='localhost'||host==='[::1]';
const realFetch=globalThis.fetch;globalThis.fetch=(input,init)=>{const u=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);if(u.protocol!=='http:'||!loop(u.hostname))return Promise.reject(Error('fixture external fetch closed'));return realFetch(input,init);};
const connect=net.Socket.prototype.connect;net.Socket.prototype.connect=function(...args){const a=Array.isArray(args[0])?args[0]:args,v=a[0];const host=typeof v==='object'&&v?v.host:typeof a[1]==='string'?a[1]:undefined;const port=typeof v==='object'&&v?v.port:typeof v==='number'?v:null;if(!Number.isInteger(Number(port))||Number(port)<=0||host&&!loop(host)||typeof v==='object'&&v.path)throw Error('fixture external socket closed');return connect.apply(this,args);};
globalThis.WebSocket=class {constructor(){throw Error('fixture external websocket closed')}};
for(const k of ['spawn','spawnSync','exec','execSync','execFile','execFileSync','fork'])cp[k]=()=>{throw Error('fixture external helper closed');};
