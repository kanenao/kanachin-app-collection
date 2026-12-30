import assert from 'node:assert/strict';
import {sharedRoom763,sharedChatRequest763,sharedChatCleanup763} from '../rankings/tv-shared-chat-763.mjs';
import {fixtureDb763,fixtureProof763} from './tv-shared-store-fixture-763.mjs';
const db=fixtureDb763(),base='https://fixture.test',env={TV_SHARED_CHAT_ENABLED:'1',TV_CHAT_SECRET:'ab'.repeat(32),TV_CHAT_DB:db,KICK_GIFT_DB:{prepare(){throw Error('gift db must never be touched')}}};let now=Date.now(),live=false,uid='987',stale=false;
const cacheMap=new Map(),readCache={async match(r){return cacheMap.get(r.url)?.clone()||null;},async put(r,res){cacheMap.set(r.url,res.clone());},async delete(r){return cacheMap.delete(r.url);}};const adminReady=true;const make=(op,method,payload,session,ip='192.0.2.10',admin=false,origin=base)=>{const headers={'cf-connecting-ip':ip,'sec-fetch-site':origin===base?'same-origin':'cross-site'};if(method==='POST'){headers.origin=origin;headers['content-type']='application/json';}if(admin)headers['x-tv-chat-admin']='1';if(session){headers.cookie=session.cookie;headers['x-tv-chat-ticket']=session.ticket;}return new Request(base+'/api/tv-shared-chat/'+op,{method,headers,...(payload!==undefined?{body:JSON.stringify(payload)}:{})});};
async function call(op,method,payload,session,ip,admin=false,origin,override={}){const r=make(op,method,payload,session,ip,admin,origin);const res=await sharedChatRequest763(r,{env,adminReady,adminAuthorized:async()=>admin,readProof:async(_,t)=>fixtureProof763(t,stale?now-90000:now,live,uid),readCache,...override},now);return {status:res.status,d:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0],raw:res};}
async function session(platform,id,ip,old){let res=await call('session','POST',{platform,id},old,ip);assert.equal(res.status,200);assert.ok(res.d.ticket.length<220);return {cookie:res.cookie||old.cookie,ticket:res.d.ticket};}
try{
 env.TV_SHARED_CHAT_ENABLED='0';assert.equal((await call('session','POST',{platform:'nico',id:'u123'})).status,503);env.TV_SHARED_CHAT_ENABLED='1';
 assert.equal((await call('admin','POST',{action:'init',confirm:'TV_CHAT_DB'})).status,403);
 assert.equal((await call('admin','POST',{action:'init',confirm:'TV_CHAT_DB'},null,'192.0.2.1',true,'https://evil.test')).status,403);
 assert.equal((await call('session','POST',{platform:'nico',id:'u123'})).status,503);assert.equal((await call('admin','POST',{action:'init',confirm:'TV_CHAT_DB'},null,'192.0.2.1',true)).status,200);
 assert.equal((await call('session','POST',{platform:'nico',id:'u123'},null,'192.0.2.1',false,base,{adminReady:false})).status,503);
 stale=true;assert.equal((await call('session','POST',{platform:'nico',id:'u123'})).status,409);stale=false;
 assert.equal((await call('session','POST',{platform:'kick',id:'events'})).status,400);
 assert.equal(sharedRoom763({p:'nico',id:'u123'},{...fixtureProof763({p:'nico',id:'u123'},now),id:'u124'},now),null);
 const a=await session('nico','u123','192.0.2.1'),b=await session('nico','u123','192.0.2.2');
 assert.ok(a.cookie.startsWith('__Host-kanachin_tv_chat='));assert.notEqual(a.cookie,b.cookie);
 let r=await call('post','POST',{text:'<img src=x> fixture A'},a,'192.0.2.1');assert.equal(r.status,200);assert.equal(r.d.rows[0].body,'<img src=x> fixture A');assert.deepEqual(Object.keys(r.d.rows[0]).sort(),['alias','at','body','id']);const message=r.d.rows[0].id;
 assert.equal((await call('post','POST',{text:'rapid'},a,'192.0.2.1')).status,429);
 assert.equal((await call('post','POST',{text:'cross'},a,'192.0.2.1',false,'https://evil.test')).status,403);
 assert.equal((await call('post','POST',{text:'x'.repeat(3000)},a,'192.0.2.1')).status,400);
 assert.equal((await call('post','POST',{text:'fixture B'},b,'192.0.2.2')).status,200);
 r=await call('read','GET',undefined,b);assert.equal(r.d.rows.length,2);assert.notEqual(r.d.rows[0].alias,r.d.rows[1].alias);
 db.reopen();cacheMap.clear();assert.equal((await call('read','GET',undefined,a)).d.rows.length,2);
 assert.equal((await call('read','GET',undefined,{...a,ticket:a.ticket.slice(0,-1)+(a.ticket.endsWith('a')?'b':'a')})).status,401);
 assert.equal((await call('read','GET',undefined,{cookie:b.cookie,ticket:a.ticket})).status,401);
 const c=await session('nico','u124','192.0.2.2',b);assert.equal((await call('read','GET',undefined,c)).d.rows.length,0);assert.equal((await call('report','POST',{id:message,reason:'abuse'},c,'192.0.2.2')).status,409);
 assert.equal((await call('report','POST',{id:message,reason:'abuse'},b,'192.0.2.2')).status,200);assert.equal((await call('report','POST',{id:message,reason:'abuse'},b,'192.0.2.2')).status,409);
 assert.equal((await call('admin','GET')).status,403);r=await call('admin','GET',undefined,null,'192.0.2.1',true);assert.equal(r.d.rows.find(x=>x.id===message).reports,1);assert.ok(!JSON.stringify(r.d).includes(a.cookie));
 now+=6000;assert.equal((await call('admin','POST',{action:'block',id:message,confirm:'BLOCK '+message},null,'192.0.2.1',true)).status,200);assert.equal((await call('post','POST',{text:'blocked actor'},a,'192.0.2.1')).status,429);assert.equal((await call('post','POST',{text:'unblocked viewer'},b,'192.0.2.2')).status,200);assert.equal((await call('admin','POST',{action:'remove',id:message,confirm:'wrong'},null,'192.0.2.1',true)).status,400);
 assert.equal((await call('admin','POST',{action:'remove',id:message,confirm:'REMOVE '+message},null,'192.0.2.1',true)).status,200);
 assert.equal((await call('read','GET',undefined,a)).d.rows.length,2);r=await call('admin','GET',undefined,null,'192.0.2.1',true);assert.equal(r.d.rows.find(x=>x.id===message).body,'');
 now+=6000;live=true;const ka=await session('kick','sample','192.0.2.3');assert.equal((await call('post','POST',{text:'kick room'},ka,'192.0.2.3')).status,200);uid='988';const kb=await session('kick','sample','192.0.2.3',ka);assert.equal((await call('read','GET',undefined,kb)).d.rows.length,0);
 now+=1801000;assert.equal((await call('read','GET',undefined,a)).status,401);
 now+=86400000;assert.equal((await call('session','POST',{platform:'nico',id:'u123'})).status,200);env.TV_SHARED_CHAT_ENABLED='0';assert.equal(await sharedChatCleanup763(env,true,now),true);assert.equal(db.count('tv_chat_messages763'),0);assert.equal(db.count('tv_chat_reports763'),0);assert.equal(db.count('tv_chat_blocks763'),0);
 console.log('PASS dedicated SQLite fixture, signed separate rooms, origin/cookie/ticket, two viewers, restart, report/remove, rate, private fields, expiry and cleanup');
}finally{db.close();}
