import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createDirectShared935} from '../rankings/tv-shared-chat-direct-935.mjs';
import {createDirectHomeHttp935} from '../rankings/tv-shared-chat-direct-http-935.mjs';
import http from 'node:http';
const require=createRequire(import.meta.url),DAY=86400000;
const bytes=readFileSync(process.env.HOME_1411_BUNDLE||'live-ranking-updates/v1.4.11.json');
assert.equal(createHash('sha256').update(bytes).digest('hex'),'0c68fab479872d9efea0604bd47123faf0ecfeeb72d80e566ae253df14563377');
const all=JSON.parse(bytes).files['live-stats.cjs'],begin=all.indexOf('const chatModule921=(()=>{const module={exports:{}};'),end=all.indexOf('return module.exports;})();',begin);
assert.ok(begin>=0&&end>begin);
const core=new Function('require',all.slice(begin,end)+'return module.exports;})();\nreturn chatModule921;')(require);
const dir=mkdtempSync(join(tmpdir(),'tv-direct-935-'));let now=Date.parse('2027-01-03T00:00:00Z'),active=true,ready=true,live=true,networkReady=true,relayCalls=0,proofs=0;
const store=core.createTvChatStore770({directory:dir,initialize:true,clock:()=>now});let nonce=0;
const relay=(action,p)=>{relayCalls++;return store.handle(action,p,(++nonce).toString(16).padStart(32,'0'));};
const web='https://kanachin-app-collection.kanenao0224.workers.dev',home='https://kane-nao.tail7d733c.ts.net';
const proof=async t=>{proofs++;return t.p==='kick'?{p:t.p,id:t.id,uid:'12345',source:'Kick公式公開チャンネル',status:'offline',rows:[],checkedAt:now}:{p:t.p,id:t.id,source:'ニコニコ公式公開番組履歴',status:'not-found',rows:[],checkedAt:now};};
const programProof=async t=>({p:t.p,id:t.program,start:t.start,checkedAt:now,status:live?'ok':'not-live',stateOnly:true,programState774:{p:t.p,id:t.program,state:live?'live':'offline',start:t.start,checkedAt:now,creator:{uid:'12345'}}});
const direct=createDirectShared935({secret:'ab'.repeat(32),enabled:()=>active,committed:()=>ready,proof,programProof,relay,network:()=>networkReady?'192.0.2.1':null,clock:()=>now});
async function call(op,d,ticket,origin=web,path=op){
 const response=await direct(new Request(home+'/api/tv-shared-direct-v1/'+path,{method:'POST',headers:{origin,'content-type':'application/json',...(ticket?{'x-tv-chat-ticket':ticket}:{})},body:JSON.stringify(d)}));
 return {http:response.status,body:await response.json(),cors:response.headers.get('access-control-allow-origin'),retry:response.headers.get('retry-after')};
}
try{
 const kicked=await call('session',{platform:'event',id:'kick-walking-2026'});assert.equal(kicked.http,400);
 const forbidden=await call('session',{platform:'kick',id:'fixture'},null,'https://foreign.invalid');assert.equal(forbidden.http,403);assert.equal(forbidden.cors,null);assert.equal(relayCalls,0);
 active=false;assert.equal((await call('session',{platform:'kick',id:'fixture'})).http,503);assert.equal(relayCalls,0);active=true;
 ready=false;assert.equal((await call('session',{platform:'kick',id:'fixture'})).http,503);ready=true;
 const preflight=await direct(new Request(home+'/api/tv-shared-direct-v1/session',{method:'OPTIONS',headers:{origin:web,'access-control-request-method':'POST'}}));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),web);assert.equal(preflight.headers.get('access-control-allow-credentials'),null);
 const scope={platform:'kick',id:'fixture'},regular={...scope,program:'fixture',start:now-1000,uid:'12345'};
 const a=await call('session',scope),b=await call('session',regular),nico=await call('session',{platform:'nico',id:'u123'});
 assert.equal(a.http,200);assert.equal(b.http,200);assert.equal(nico.http,200);assert.equal((await call('session',{...regular,uid:'55555'})).http,409);
 const A=a.body.ticket,B=b.body.ticket,N=nico.body.ticket;
 assert.equal((await call('post',{text:'fixture test only'},A)).http,200);
 assert.equal((await call('read',{},B)).body.rows[0].body,'fixture test only');
 assert.deepEqual((await call('read',{},N)).body.rows,[]);
 const oldCount=relayCalls;live=false;assert.equal((await call('read',{},B)).http,409);assert.equal((await call('post',{text:'must not post'},B)).http,409);assert.equal(relayCalls,oldCount);live=true;
 networkReady=false;assert.equal((await call('post',{text:'no trusted ingress'},B)).http,503);networkReady=true;
 assert.equal((await call('read',{},A.slice(0,-1)+(A.endsWith('0')?'1':'0'))).http,401);
 assert.equal((await call('admin',{},A)).http,403);assert.equal((await call('session',{platform:'kick',id:'other'},A)).http,409);
 const row=(await call('read',{},A)).body.rows[0];assert.equal((await call('report',{id:row.id,reason:'spam'},B)).http,200);
 const previous=relayCalls;now+=1800001;assert.equal((await call('read',{},A)).http,401);assert.equal(relayCalls,previous);const renew=await call('session',scope,A);assert.equal(renew.http,200);assert.equal((await call('read',{},renew.body.ticket)).body.rows.length,1);
 // 24h of actual valid home requests, 12-second active interval, session renewals.
 // The fixture calls only the home handler and the original SQLite store.
 let ticket=renew.body.ticket,expires=renew.body.expiresAt,reads=0,renewals=0,dayEnd=now+DAY;
 while(now<dayEnd){if(now>=expires-30000){const n=await call('session',scope,ticket);assert.equal(n.http,200);ticket=n.body.ticket;expires=n.body.expiresAt;renewals++;}const r=await call('read',{},ticket);assert.equal(r.http,200);reads++;now+=12000;}
 assert.ok(reads>=7100&&renewals<=50);
 // Global runtime limiter now bounds home work before proof/SQLite; edge budget
 // unaffected because there is never any outgoing Cloudflare call in this test.
 now+=10000;const prior=proofs;const results=await Promise.all(Array.from({length:100},()=>call('session',scope)));assert.ok(results.filter(x=>x.http===200).length<=15);assert.ok(proofs-prior<=15);assert.ok(results.some(x=>x.http===429));
 active=false;assert.equal((await call('read',{},ticket)).http,503);
 // Real Node HTTP route adapter, same original SQLite store. Inbound Host
 // and origin are explicitly checked, spoofed forwarding headers ignored.
 active=true;now+=10000;
 const adapter=createDirectHomeHttp935({secret:'ab'.repeat(32),enabled:()=>active,committed:()=>ready,proof,programProof,relay,clock:()=>now});
 const server=http.createServer(async(req,res)=>{if(!await adapter(req,res)){res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const url='http://127.0.0.1:'+server.address().port;
  async function hc(op,data,token,host='kane-nao.tail7d733c.ts.net',extra={}){
   return new Promise((resolve,reject)=>{const raw=JSON.stringify(data),q=http.request(url+'/api/tv-shared-direct-v1/'+op,{method:'POST',headers:{host,origin:web,'content-type':'application/json','content-length':Buffer.byteLength(raw),...(token?{'x-tv-chat-ticket':token}:{}),...extra}},r=>{const chunks=[];r.on('data',c=>chunks.push(c));r.on('end',()=>resolve({status:r.statusCode,body:JSON.parse(Buffer.concat(chunks))}));});q.on('error',reject);q.end(raw);});
  }
  assert.equal((await hc('session',scope,null,'foreign.invalid')).status,403);
  const h=await hc('session',scope);assert.equal(h.status,200);
  assert.equal((await hc('post',{text:'HTTP fixture only'},h.body.ticket,'kane-nao.tail7d733c.ts.net',{'x-forwarded-for':'1.2.3.4','cf-connecting-ip':'8.8.8.8'})).status,200);
  assert.equal((await hc('read',{},h.body.ticket)).body.rows.at(-1).body,'HTTP fixture only');
  assert.equal((await hc('post',{text:'x'.repeat(2200)},h.body.ticket)).status,413);
  active=false;assert.equal((await hc('read',{},h.body.ticket)).status,503);active=true;
 }finally{await new Promise(r=>server.close(r));}

 console.log('PASS actual verified v1.4.11 SQLite: independent viewers, fixed/ordinary same room, off-air, identity, moderation, renewal, rate caps; 24h home-only reads:',reads,'renewals:',renewals);
}finally{store.close();rmSync(dir,{recursive:true,force:true});}
