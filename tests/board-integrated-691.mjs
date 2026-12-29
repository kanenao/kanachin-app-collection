import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import cp from 'node:child_process';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {boardApi600} from '../rankings/board-relay-600.mjs';
import {boardDeployment643} from '../rankings/board-deployment-643.mjs';
const require=createRequire(import.meta.url),{embedBoard600}=require('../tools/embed-board-home-600.cjs');
const exact='live-ranking-updates/v1.4.3.json',source='live-ranking-updates/v1.4.2.json',baseDir=path.resolve(process.env.BOARD600_ORIGINAL||'live-ranking-server-v0.4.7');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'board-integrated-')),root=path.join(tmp,'base'),data=path.join(tmp,'data');
fs.cpSync(baseDir,root,{recursive:true,filter:p=>!p.split(path.sep).includes('.updates')});
const u=require(path.join(root,'updater.cjs')),originalRaw=fs.readFileSync(source),original=JSON.parse(originalRaw),boardSource=fs.readFileSync('rankings/board-home-689.cjs','utf8'),next=exact?JSON.parse(fs.readFileSync(exact,'utf8')):embedBoard600(original,boardSource);if(exact){const {buildBoard143691}=require('../tools/build-board-harddelete-691.cjs');const digest=v=>crypto.createHash('sha256').update(v).digest('hex'),crlf=v=>v.replace(/\r?\n/g,'\r\n'),fixed='79088f9b1772ca024fb361a161a07ed223d8907aad756e89fe852f1281f761d7';assert.equal(digest(fs.readFileSync(exact)),fixed,'immutable candidate SHA');assert.equal(digest(buildBoard143691(originalRaw,boardSource,fs.readFileSync('rankings/board-home-691.cjs','utf8'))),fixed,'published candidate exact reproducibility');assert.equal(digest(buildBoard143691(originalRaw,crlf(boardSource),crlf(fs.readFileSync('rankings/board-home-691.cjs','utf8')))),fixed,'Windows CRLF checkout reproducibility');assert.equal(next.version,'1.4.3')}
assert.deepEqual(Object.keys(next.files),Object.keys(original.files));
for(const k of Object.keys(next.files))if(k!=='live-stats.cjs')assert.equal(next.files[k],exact?original.files[k].replaceAll('1.4.2','1.4.3'):original.files[k]);
const raw=exact?fs.readFileSync(exact):Buffer.from(JSON.stringify(next)+'\n'),m={version:next.version,sha256:crypto.createHash('sha256').update(raw).digest('hex')},stage=u.codeDir(root,m.version);
fs.mkdirSync(stage,{recursive:true});fs.mkdirSync(data,{recursive:true});for(const [k,v] of Object.entries(u.unpack(raw,m)))fs.writeFileSync(path.join(stage,k),v);u.testFiles(stage);
const secret='offline-test-board-link-key-not-real-secret',port=Number(process.env.BOARD600_PORT||31529),local='http://127.0.0.1:'+port,origin='https://board.test';
let app;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function start(enabled){
 const env={...process.env,RANKING_PORT:String(port),RANKING_OFFLINE_TEST:'1',RANKING_DATA_DIR:data,RANKING_BOARD_ENABLED:enabled?'1':'0',BOARD_HOME_LINK_SECRET:secret};delete env.KICK_CLIENT_ID;delete env.KICK_CLIENT_SECRET;
 app=cp.spawn(process.execPath,[path.join(stage,'server.cjs')],{cwd:stage,env,stdio:['ignore','ignore','pipe']});let error='';app.stderr.on('data',d=>error+=d);
 for(let i=0;i<80;i++){try{const r=await fetch(local+'/health?summary=1');assert.equal((await r.json()).mode,'hybrid-v'+next.version);assert.equal((await fetch(local+'/api/rankings/compact')).status,200);return}catch(e){if(app.exitCode!=null)throw Error(error||e.message);await sleep(200)}}
 throw Error('home not ready: '+error);
}
async function stop(){if(!app)return;if(app.exitCode==null){app.kill();await new Promise(r=>app.once('close',r))}app=null;}
let admin=false;
const cfg={enabled:true,homeOrigin:'https://home.test',secret,adminAuthorized:async()=>admin,fetcher:(_url,opt)=>fetch(local+'/api/internal/board-v1',opt)};
const route=(request)=>exact?boardDeployment643(request,{env:{BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:secret,KICK_ADMIN_PASSWORD:'offline-admin-password'},adminReady:true,homeOrigin:cfg.homeOrigin,adminAuthorized:cfg.adminAuthorized,fetcher:cfg.fetcher}):boardApi600(request,cfg);
const get=(p,headers={})=>route(new Request(origin+'/api/board/'+p,{headers}),cfg);
const post=(p,v,headers)=>route(new Request(origin+'/api/board/'+p,{method:'POST',headers:{'content-type':'application/json','origin':origin,'sec-fetch-site':'same-origin','cf-connecting-ip':'203.0.113.3',...headers},body:JSON.stringify(v)}),cfg);
try{
 await start(false);assert.equal((await get('health')).status,503);assert.ok(!fs.existsSync(path.join(data,'board-v1.sqlite')));await stop();
 await start(true);const health=await get('health');assert.equal(health.status,200);assert.deepEqual(await health.json(),{state:'ready',schema:1,perThread:1000,nextThreads:true,persistentPosterId:true,reversibleThreadRemoval:true,verifiedAdminPosting:true,hardThreadDeletion:true});
 assert.equal((await fetch(local+'/api/internal/board-v1',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status,401);
 const session=await get('session'),cookie=session.headers.get('set-cookie').split(';')[0],info=await session.json(),csrf=info.csrf,headers={cookie,'x-board-csrf':csrf};
 assert.equal((await post('new',{category:'nico',title:'実サーバー検証',body:'匿名のテスト投稿'},headers)).status,200);assert.equal((await (await get('list')).json()).threads.length,0);
 admin=true;const pending=await (await get('admin')).json();assert.equal(pending.pending.length,1);assert.equal((await post('admin',{action:'approve',id:pending.pending[0].id},headers)).status,200);
 const listed=(await (await get('list')).json()).threads;assert.equal(listed.length,1);assert.equal(listed[0].category,'talk');assert.equal(listed[0].perThread,1000);assert.equal(listed[0].maxNumber,1);assert.ok(fs.existsSync(path.join(data,'board-v1.sqlite')));
 const threadId=listed[0].id;assert.equal((await post('reply',{id:threadId,body:'管理者投稿テスト',adminPost:true},headers)).status,200);assert.equal((await (await get('thread?id='+threadId)).json()).posts.length,1);const officialPending=(await (await get('admin')).json()).pending[0];assert.equal(officialPending.author_role,'admin');assert.equal((await post('admin',{action:'approve',id:officialPending.id},headers)).status,200);assert.equal((await (await get('thread?id='+threadId)).json()).posts[1].authorRole,'admin');assert.equal((await (await get('thread?id='+threadId)).json()).posts[0].posterId,info.posterId);assert.equal((await post('admin',{action:'remove-thread',id:threadId},headers)).status,200);assert.equal((await get('thread?id='+threadId)).status,404);await stop();await start(true);assert.equal((await (await get('list')).json()).threads.length,0);assert.equal((await post('admin',{action:'restore-thread',id:threadId},headers)).status,200);assert.equal((await (await get('thread?id='+threadId)).json()).posts[0].posterId,info.posterId);assert.equal((await (await get('thread?id='+threadId)).json()).posts[1].authorRole,'admin');assert.equal((await post('admin',{action:'hard-delete-thread',id:threadId,confirm:'DELETE #999'},headers)).status,400);assert.equal((await post('admin',{action:'hard-delete-thread',id:threadId,confirm:'DELETE #'+threadId},headers)).status,200);assert.equal((await get('thread?id='+threadId)).status,404);await stop();await start(true);assert.equal((await get('thread?id='+threadId)).status,404);assert.equal((await fetch(local+'/api/rankings/compact')).status,200);
 console.log('board 1.4.3 integrated exact original home updater fixture: disabled, signed access, moderation, restart persistence, ranking health PASS');
}finally{await stop();fs.rmSync(tmp,{recursive:true,force:true})}
