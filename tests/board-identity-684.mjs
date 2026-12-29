import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import crypto from 'node:crypto';
import {createRequire} from 'node:module';import {boardDeployment643} from '../rankings/board-deployment-643.mjs';
const require=createRequire(import.meta.url),old=require('../rankings/board-home-653.cjs'),mod=require('../rankings/board-home-684.cjs'),{DatabaseSync}=require('node:sqlite');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'board684-')),filename=path.join(tmp,'board.sqlite'),DAY=86400000,base=Date.now(),origin='https://board.test',secret='fixture-board-identity-only-not-real-secret';
let now=base,admin=false,store=old.createBoard600({filename,clock:()=>now}),accept;
const actor={actor:'1'.repeat(64),bucket:'2'.repeat(64)};
const open=(m)=>{store=m.createBoard600({filename,clock:()=>now});accept=m.createBoardRelay600({store,secret,clock:()=>now})};
const opts={env:{BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:secret,KICK_ADMIN_PASSWORD:'fixture-admin-password'},adminReady:true,homeOrigin:'https://home.test',adminAuthorized:async()=>admin,fetcher:async(_url,r)=>{try{return Response.json(accept(r.headers,r.body))}catch(e){return Response.json({error:e.message},{status:e.status||503})}}};
// The edge's clock remains ordinary Date.now: use boardApi600 with injected clock for cookie timing.
const {boardApi600}=await import('../rankings/board-relay-600.mjs');
const edge=(request)=>boardApi600(request,{enabled:true,secret,homeOrigin:opts.homeOrigin,adminAuthorized:opts.adminAuthorized,fetcher:opts.fetcher,clock:()=>now,require1000:request.method==='POST',newCategory:'talk'});
const get=(p,cookie='')=>edge(new Request(origin+'/api/board/'+p,{headers:{cookie}}));
const post=(p,v,s)=>edge(new Request(origin+'/api/board/'+p,{method:'POST',headers:{'content-type':'application/json',origin,'sec-fetch-site':'same-origin','cf-connecting-ip':'203.0.113.12',cookie:s.cookie,'x-board-csrf':s.csrf},body:JSON.stringify(v)}));
const session=async(cookie='')=>{const r=await get('session',cookie);assert.equal(r.status,200);const d=await r.json();return {...d,cookie:r.headers.get('set-cookie')?.split(';')[0]||cookie,set:r.headers.get('set-cookie')}};
try{
 store.handle('new',{category:'talk',title:'旧投稿',body:'旧本文',...actor});store.handle('admin',{admin:true,action:'approve',id:1});store.close();open(mod);
 assert.equal(store.handle('thread',{id:1}).posts[0].posterId,null);
 assert.equal(store.handle('health').persistentPosterId,true);assert.equal(store.handle('health').reversibleThreadRemoval,true);
 const s=await session(),other=await session();assert.match(s.set,/HttpOnly; Secure; SameSite=Strict; Max-Age=34560000/);assert.match(s.posterId,/^[a-f0-9]{16}$/);assert.notEqual(s.posterId,other.posterId);assert.equal((await session(s.cookie)).posterId,s.posterId);
 const forged=await session(s.cookie.slice(0,-1)+(s.cookie.endsWith('0')?'1':'0'));assert.notEqual(forged.posterId,s.posterId);
 const cross=new Request(origin+'/api/board/session',{headers:{'sec-fetch-site':'cross-site',cookie:s.cookie}});assert.equal((await edge(cross)).status,403);
 // Valid legacy session migrates to signed long-lived identity without preserving/printing the raw identifier.
 const uuid=crypto.randomUUID(),oldToken=uuid+'.'+(now+DAY),oldSig=crypto.createHmac('sha256','board-session-v1:'+secret).update(oldToken).digest('hex'),legacy=await session('__Host-kanachin-board='+oldToken+'.'+oldSig);assert.equal(legacy.posterId,crypto.createHmac('sha256','board-public-id-v1:'+secret).update(uuid).digest('hex').slice(0,16));assert.match(legacy.set,/Max-Age=34560000/);
 assert.equal((await post('reply',{id:1,body:'ID付き承認待ち',posterId:'0000000000000000'},s)).status,200);assert.equal((await (await get('thread?id=1')).json()).posts.length,1);
 assert.equal((await post('admin',{action:'remove-thread',id:1},s)).status,403);admin=true;
 const queue=await (await get('admin')).json();assert.equal(queue.pending.length,1);assert.ok(!JSON.stringify(queue).includes(s.posterId));
 assert.equal((await post('admin',{action:'approve',id:queue.pending[0].id},s)).status,200);
 let t=await (await get('thread?id=1')).json();assert.equal(t.posts[1].posterId,s.posterId);assert.equal(t.posts[0].posterId,null);
 assert.equal((await post('admin',{action:'lock',id:1},s)).status,200);
 assert.equal((await post('admin',{action:'remove-thread',id:1},s)).status,200);assert.equal((await get('thread?id=1')).status,404);assert.equal((await (await get('list?search='+encodeURIComponent('旧本文'))).json()).threads.length,0);assert.equal((await post('reply',{id:1,body:'禁止'},s)).status,404);assert.equal((await post('report',{id:1,reason:'other'},s)).status,404);
 store.close();open(old);assert.equal((await boardDeployment643(new Request(origin+'/api/board/health'),opts)).status,200);assert.throws(()=>store.handle('thread',{id:1}),e=>e.status===404);assert.equal(store.handle('list',{}).threads.length,0);assert.equal((await post('admin',{action:'restore-thread',id:1},s)).status,503,'old home rejects new operation without exposing hidden data');
 store.close();open(mod);assert.equal((await post('admin',{action:'restore-thread',id:1},s)).status,200);t=await (await get('thread?id=1')).json();assert.equal(t.thread.locked,true);assert.equal(t.posts[1].posterId,s.posterId);assert.equal(t.posts[1].body,'ID付き承認待ち');
 assert.equal((await post('admin',{action:'hide',id:queue.pending[0].id},s)).status,200);assert.deepEqual((await (await get('thread?id=1')).json()).posts[1],{number:2,state:'hidden'});
 // A removed successor stays reserved even while rolling back to 1.4.0. No hidden data reappears.
 store.close();const db=new DatabaseSync(filename);db.exec('UPDATE board_threads SET last_num=1000 WHERE id=1');db.close();open(mod);store.handle('new',{category:'talk',title:'次スレ',body:'次の本文',previousThreadId:1,...actor});const successor=store.handle('admin',{admin:true,action:'queue'}).pending[0];store.handle('admin',{admin:true,action:'approve',id:successor.id});store.handle('admin',{admin:true,action:'remove-thread',id:successor.thread_id});assert.equal(store.handle('thread',{id:1}).thread.nextBlocked,true);assert.throws(()=>store.handle('new',{category:'talk',title:'重複次スレ',body:'拒否',previousThreadId:1,...actor}),e=>e.status===409);store.close();open(old);assert.throws(()=>store.handle('new',{category:'talk',title:'旧版重複次スレ',body:'拒否',previousThreadId:1,...actor}));assert.equal(store.handle('list',{}).threads.length,1);store.close();open(mod);store.handle('admin',{admin:true,action:'restore-thread',id:successor.thread_id});assert.equal(store.handle('thread',{id:1}).thread.nextThreadId,successor.thread_id);
 now+=DAY;assert.equal((await post('new',{title:'旧CSRF',body:'拒否'},s)).status,403);const refreshed=await session(s.cookie);assert.equal(refreshed.posterId,s.posterId);assert.notEqual(refreshed.csrf,s.csrf);
 now+=11*DAY;const renewed=await session(refreshed.cookie);assert.ok(renewed.set);assert.equal(renewed.posterId,s.posterId);assert.notEqual(renewed.cookie,refreshed.cookie);
 now=base+401*DAY;assert.notEqual((await session(s.cookie)).posterId,s.posterId);
 console.log('Board 1.4.1: existing ID unknown, persistent anonymous first party cookie, CSRF day rotation, legacy migration, tamper/cross-site, approved-only ID, admin removal/restore and old-home rollback PASS');
}finally{store?.close();fs.rmSync(tmp,{recursive:true,force:true});}
