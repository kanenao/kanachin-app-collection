import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boardDeployment643} from '../rankings/board-deployment-643.mjs';
const origin='https://board.test',secret='candidate-dedicated-forum-key-not-production';
const guard=async()=>false;
const checked={env:{BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:secret,KICK_ADMIN_PASSWORD:'test-admin-password'},adminReady:true,adminAuthorized:guard,homeOrigin:'https://home.test',html:'<html>Board test</html>',fetcher:()=>{throw Error('not configured')}};
const req=(path,method='GET',headers={})=>new Request(origin+path,{method,headers});
for(const config of [{},{...checked,env:{...checked.env,BOARD_ENABLED:'0'}},{...checked,adminReady:false},{...checked,env:{...checked.env,KICK_ADMIN_PASSWORD:secret}},{...checked,env:{...checked.env,KICK_CLIENT_SECRET:secret}},{...checked,adminAuthorized:undefined}]){
 const prep=await boardDeployment643(req('/rankings/board'),config);assert.equal(prep.status,503);assert.match(await prep.text(),/準備中/);assert.equal(prep.headers.get('cache-control'),'no-store');
 assert.equal((await boardDeployment643(req('/rankings/board/admin'),config)).status,404);
 for(const path of ['session','health','list','thread','admin'])assert.equal((await boardDeployment643(req('/api/board/'+path),config)).status,503,path);
 for(const path of ['new','reply','report','admin'])assert.equal((await boardDeployment643(req('/api/board/'+path,'POST'),config)).status,503,path);
}
const oldHome={...checked,fetcher:async()=>Response.json({state:'ready',schema:1})};
for(const config of [checked,oldHome]){assert.equal((await boardDeployment643(req('/rankings/board'),config)).status,503);assert.equal((await boardDeployment643(req('/rankings/board/admin'),config)).status,404);for(const path of ['health','session','list','thread','new','reply','report','admin'])assert.equal((await boardDeployment643(req('/api/board/'+path,['new','reply','report','admin'].includes(path)?'POST':'GET'),config)).status,['new','reply','report','admin'].includes(path)?403:503);}
const capable={...checked,fetcher:async()=>Response.json({state:'ready',schema:1,perThread:1000,nextThreads:true})};
assert.equal((await boardDeployment643(req('/rankings/board'),capable)).status,200);
assert.equal((await boardDeployment643(req('/api/board/admin'),capable)).status,403);
assert.equal((await boardDeployment643(req('/api/board/new','POST'),capable)).status,403);
assert.equal((await boardDeployment643(req('/api/board/health'),checked)).status,503);
assert.equal(await boardDeployment643(req('/rankings/next/niconico'),checked),null);
assert.equal(await boardDeployment643(req('/api/home-ranking-data'),checked),null);
let captured=null;const capture={...checked,fetcher:async(_u,o)=>{captured=JSON.parse(o.body);return Response.json(captured.action==='health'?{state:'ready',schema:1,perThread:1000,nextThreads:true}:{ok:true})}};
const session=await boardDeployment643(req('/api/board/session'),capture),cookie=session.headers.get('set-cookie').split(';')[0],csrf=(await session.json()).csrf;
const submission=new Request(origin+'/api/board/new',{method:'POST',headers:{'content-type':'application/json','origin':origin,'sec-fetch-site':'same-origin','cf-connecting-ip':'203.0.113.44','cookie':cookie,'x-board-csrf':csrf},body:JSON.stringify({category:'kick',title:'fixture',body:'fixture'})});
assert.equal((await boardDeployment643(submission,capture)).status,200);assert.equal(captured.payload.category,'talk','even old clients create only free-board threads');
const nextRequest=()=>new Request(origin+'/api/board/new',{method:'POST',headers:{'content-type':'application/json','origin':origin,'sec-fetch-site':'same-origin','cf-connecting-ip':'203.0.113.44','cookie':cookie,'x-board-csrf':csrf},body:JSON.stringify({category:'talk',previousThreadId:1,title:'fixture',body:'fixture'})});
let oldCalls=[];const oldCapture={...capture,fetcher:async(_u,o)=>{oldCalls.push(JSON.parse(o.body).action);return Response.json({state:'ready',schema:1})}};assert.equal((await boardDeployment643(nextRequest(),oldCapture)).status,503);assert.deepEqual(oldCalls,['health'],'old home capability blocks successor submission');oldCalls=[];const regularOld=new Request(origin+'/api/board/new',{method:'POST',headers:{'content-type':'application/json','origin':origin,'sec-fetch-site':'same-origin','cf-connecting-ip':'203.0.113.44','cookie':cookie,'x-board-csrf':csrf},body:JSON.stringify({category:'talk',title:'fixture',body:'fixture'})});assert.equal((await boardDeployment643(regularOld,oldCapture)).status,503);assert.deepEqual(oldCalls,['health'],'old home capability blocks ordinary submission too');
let actions=[];const supported={...capture,fetcher:async(_url,o)=>{const v=JSON.parse(o.body);actions.push(v);return Response.json(v.action==='health'?{state:'ready',schema:1,perThread:1000,nextThreads:true}:{ok:true})}};
assert.equal((await boardDeployment643(nextRequest(),supported)).status,200);assert.deepEqual(actions.map(x=>x.action),['health','new']);assert.equal(actions[1].payload.previousThreadId,1);
const worker=fs.readFileSync('worker.js','utf8');
assert.equal((worker.match(/const response=await boardDeployment643\(request,/g)||[]).length,1);
assert.match(worker,/adminReady:adminSecretReady\(env\.KICK_ADMIN_PASSWORD\),adminAuthorized:\(\)=>kickAdminAuthorized\(request,env\)/);
console.log('Board production gate: preparation-only, admin, dedicated secret, API blocked, route isolation PASS');
