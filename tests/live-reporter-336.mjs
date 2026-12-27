import assert from 'node:assert/strict';
import {reportStore,agentRoute,reportRoute} from '../rankings/live-reporter.mjs';
import fs from 'node:fs';import vm from 'node:vm';
let now=Date.now();Date.now=()=>now;
const storage=new Map();storage.put=(k,v)=>storage.set(k,structuredClone(v));const store=(a,p)=>reportStore(storage,a,p,now);
const show={p:'nico',id:'lv123456',start:now-120000,name:'fixture',title:'fixture'},reply=(b,s,h)=>new Response(b,{status:s,headers:h});let comments=[{at:now-4000,body:'がんばれ'}];
const io={store,authorized:async()=>true,reply,list:async()=>[show],comments:async()=>comments};
const admin=d=>reportRoute(new Request('https://test.local/admin/live-reporter',{method:'POST',headers:{origin:'https://test.local','content-type':'application/json','x-live-reporter':'1'},body:JSON.stringify(d)}),io);
const token=(await(await admin({action:'agent-issue'})).json()).token;
const api=d=>agentRoute(new Request('https://test.local/api/live-reporter-agent',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(d)}),io);
assert.equal((await api({action:'comments',...show,to:now,window:'adjacent',sampleMs:24000})).status,409);
const codes={precision:'local-v2',frames:4,scene:'unknown',voice:'explain',chat:'cheer',claims:{audio:'野菜を小さく切る理由を説明'}};
const publication={action:'report',...show,to:now,codes};
for(let attempt=0;attempt<2;attempt++){const r=await api(publication);assert.equal(r.status,409);assert.equal((await r.json()).error,'authorized-local-material-required');}
assert.equal((await store('read',{})).length,0);
console.log('v5 legacy agent requests cannot publish media or comment reports, including replay.');
