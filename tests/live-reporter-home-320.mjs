import {strict as assert} from 'node:assert';
import {relayReporter320,reporterPath320,reporterSignature320,sealAgent321,openAgent321,reporterPublic321} from '../rankings/reporter-home-320.mjs';
import {reportRoute,agentRoute} from '../rankings/live-reporter.mjs';
import {spawn} from 'node:child_process';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
const secret='synthetic-only-320-test-secret',origin='http://127.0.0.1:31992',stage=process.env.REPORTER320_STAGE;
assert.ok(stage,'generated release stage required');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'reporter320-'));
const env={...process.env,RANKING_OFFLINE_TEST:'1',RANKING_PORT:'31992',RANKING_DATA_DIR:dir,KICK_CLIENT_SECRET:secret};
let p;
async function start(){p=spawn(process.execPath,[path.join(stage,'server.cjs')],{env,stdio:'ignore'});for(let i=0;i<40;i++){try{if((await fetch(origin+'/health')).ok)return;}catch{}await new Promise(r=>setTimeout(r,200));}throw Error('test server failed to start');}
async function stop(){if(!p)return;const ended=new Promise(r=>p.once('exit',r));p.kill();await ended;p=null;}
const store=(action,payload)=>relayReporter320(origin,secret,action,payload);
const reply=(body,status,headers)=>new Response(body,{status,headers});
const io={store,authorized:async()=>true,reply,list:async()=>[]};
const request=d=>new Request('https://test.example/admin/live-reporter',{method:'POST',headers:{origin:'https://test.example','x-live-reporter':'1','content-type':'application/json'},body:JSON.stringify(d)});
const device=d=>reportRoute(request(d),io);
const run=token=>agentRoute(new Request('https://test.example/api/live-reporter-agent',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({action:'list'})}),io);
try{
 await start();
 assert.equal((await fetch(origin+reporterPath320,{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status,401);
 await assert.rejects(relayReporter320(origin,'wrong-synthetic-secret','read',{}));
 assert.equal((await reportRoute(request({action:'agent-issue'}),{...io,authorized:async()=>false})).status,401);
 const issued=await(await device({action:'agent-issue'})).json();assert.match(issued.token,/^[a-f0-9]{64}$/);
 assert.deepEqual(await(await run(issued.token)).json(),{sessions:[],observedPrograms:0,mediaStatus:'authorized-local-material-required'});
 const body=JSON.stringify({action:'read',payload:{}}),at=String(Date.now()),nonce=crypto.randomUUID(),signature=await reporterSignature320(secret,body,at,nonce);
 const signed=()=>fetch(origin+reporterPath320,{method:'POST',headers:{'content-type':'application/json','x-report-time':at,'x-report-nonce':nonce,'x-report-signature':signature},body});
 assert.equal((await signed()).status,200);assert.equal((await signed()).status,409);
 const raw=fs.readFileSync(path.join(dir,'reporter-state-320.json'),'utf8');assert.ok(!raw.includes(issued.token));assert.ok(!raw.includes(secret));
 await stop();await start();assert.equal((await run(issued.token)).status,200);
 const next=await(await device({action:'agent-issue'})).json();assert.equal((await run(issued.token)).status,401);assert.equal((await run(next.token)).status,200);
 assert.equal((await device({action:'agent-revoke'})).status,200);assert.equal((await run(next.token)).status,401);
 assert.deepEqual(await store('read',{}),[]);
 assert.deepEqual(await store('article-list',{}),{rows:[]});
 assert.equal((await device({action:'article-remove',confirmed:true,p:'nico',id:'lv123456',start:Date.now()-6000,at:Date.now()-1000})).status,409);

 const link=fs.readFileSync(path.join(dir,'reporter-link-key.txt'),'utf8').trim();assert.match(link,/^[a-f0-9]{64}$/);
 const paired=(action,payload)=>relayReporter320(origin,link,action,payload);
 const third=await(await reportRoute(request({action:'agent-issue'}),{...io,store:paired})).json();
 const sealed=await sealAgent321(third.token,link,'synthetic-admin-secret');
 assert.ok(!sealed.includes(link)&&!sealed.includes(third.token));
 assert.equal(await openAgent321(sealed,'wrong-admin-password'),null);
 assert.equal(await openAgent321(sealed.slice(0,-2)+'xx','synthetic-admin-secret'),null);
 const opened=await openAgent321(sealed,'synthetic-admin-secret');assert.deepEqual(opened,{token:third.token,link});
 assert.equal((await run(opened.token)).status,200);
 assert.deepEqual(await(await fetch(origin+reporterPublic321)).json(),[]);
 assert.equal((await fetch(origin+reporterPublic321,{method:'GET'})).status,200);
 const keyBefore=link;await stop();await start();assert.equal(fs.readFileSync(path.join(dir,'reporter-link-key.txt'),'utf8').trim(),keyBefore);assert.equal((await run(opened.token)).status,200);
 console.log('Generated runtime: authenticated home relay, key issue/restart/rotation/revoke, unsigned/wrong-signature/replay rejection passed');
}finally{await stop();fs.rmSync(dir,{recursive:true,force:true});}
