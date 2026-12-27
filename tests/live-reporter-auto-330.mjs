import {strict as assert} from 'node:assert';
import {reportStore,reportRoute,agentRoute} from '../rankings/live-reporter.mjs';
import fs from 'node:fs';import vm from 'node:vm';
let now=Date.now();Date.now=()=>now;let storage=new Map();storage.put=(k,v)=>storage.set(k,structuredClone(v));const store=(action,payload)=>reportStore(storage,action,payload,now);
const show={p:'nico',id:'lv123456',start:now-200000,name:'検証',title:'検証番組'};
const reply=(body,status,headers)=>new Response(body,{status,headers});
let rows=[];const io={store,authorized:async()=>true,reply,list:async()=>[show],comments:async()=>rows};
const admin=async d=>reportRoute(new Request('https://test.local/admin/live-reporter',{method:'POST',headers:{origin:'https://test.local','content-type':'application/json','x-live-reporter':'1'},body:JSON.stringify(d)}),io);
const status=async()=> (await admin({action:'agent-status'})).json();
assert.equal((await status()).connection,'unregistered');const issued=await(await admin({action:'agent-issue'})).json();assert.equal((await status()).connection,'waiting');
const agent=async d=>agentRoute(new Request('https://test.local/api/live-reporter-agent',{method:'POST',headers:{authorization:'Bearer '+issued.token,'content-type':'application/json'},body:JSON.stringify(d)}),io);
assert.equal((await agent({action:'list',notice:'waiting'})).status,200);let t=await status();assert.equal(t.connection,'connected');assert.equal(t.stage,'list');assert.equal(t.attempts,0);assert.ok(!JSON.stringify(t).includes(issued.token));assert.ok(!JSON.stringify(t).includes('hash'));
const listed=await(await agent({action:'list'})).json();assert.deepEqual(listed.sessions,[]);assert.equal(listed.observedPrograms,1);assert.equal(listed.mediaStatus,'authorized-local-material-required');
for(const action of ['comments','report']){const r=await agent({action,...show,to:now,window:'adjacent'});assert.equal(r.status,409);assert.equal((await r.json()).error,'authorized-local-material-required');}
assert.equal((await store('read',{})).length,0);t=await status();assert.equal(t.published,0);assert.equal(t.attempts,0);
now+=130000;assert.equal((await status()).connection,'stale');await admin({action:'agent-revoke'});assert.equal((await status()).connection,'unregistered');assert.equal((await agent({action:'list'})).status,401);
const html=fs.readFileSync('rankings/live-reporter-auto-330.html','utf8');assert.match(html,/自動運用専用/);assert.doesNotMatch(html,/getDisplayMedia|id="share"|id="start"/);
console.log('Automatic reporter heartbeat, status, no raw key, external-media and comment requests denied, stale and revoke PASS');
