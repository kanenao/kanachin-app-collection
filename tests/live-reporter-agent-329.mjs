import {strict as assert} from 'node:assert';
import {agentRoute} from '../rankings/live-reporter.mjs';
const token='a'.repeat(64),sealed='v2.'+'x'.repeat(16)+'.'+'x'.repeat(192);
const req=(authorization,body,origin)=>new Request('https://example.test/api/live-reporter-agent',{method:'POST',headers:{authorization:'Bearer '+authorization,'content-type':'application/json',...(origin?{origin}: {})},body:JSON.stringify(body)});
let checked=0;
const io={reply:(body,status,headers)=>new Response(body,{status,headers}),agentToken:token,store:async(a,p)=>{assert.equal(a,'device-check');assert.match(p.hash,/^[a-f0-9]{64}$/);checked++;return {ok:true}},list:async()=>[{id:'lv123456',p:'nico',start:123}]};
let r=await agentRoute(req(sealed,{action:'list'}),io);assert.equal(r.status,200);assert.deepEqual(await r.json(),{sessions:[],observedPrograms:1,mediaStatus:'authorized-local-material-required'});assert.equal(checked,1);
r=await agentRoute(req(sealed,{action:'list'}),{...io,agentToken:undefined});assert.equal(r.status,401);
r=await agentRoute(req(sealed,{action:'list'},'https://example.test'),io);assert.equal(r.status,401);
r=await agentRoute(req(token,{action:'invalid'}),io);assert.equal(r.status,400);
r=await agentRoute(req(token,{action:'list'}),{...io,agentToken:undefined});assert.equal(r.status,200);
for(const action of ['comments','report']){r=await agentRoute(req(token,{action}),io);assert.equal(r.status,409);assert.equal((await r.json()).error,'authorized-local-material-required');}
console.log('Sealed token, legacy key, denied origin, no external media targets or comment/report collection verified.');
