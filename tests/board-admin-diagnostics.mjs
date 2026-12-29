import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boardDiagnostic673,boardDeployment643} from '../rankings/board-deployment-643.mjs';
const req=(method='GET')=>new Request('https://fixture.test/admin/board-check',{method});
const env={BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:'fixture-only-dedicated-test-value-not-production',KICK_ADMIN_PASSWORD:'fixture-admin-only'};
const opts={env,homeOrigin:'https://fixture-home.test',adminReady:true,adminAuthorized:async()=>true};
let calls=0;
const mock=(status,body)=>async (_url,options)=>{calls++;assert.deepEqual(JSON.parse(options.body),{action:'health',payload:{}});return Response.json(body,{status});};
for(const config of [{...opts,adminAuthorized:async()=>false},{...opts,adminReady:false},{...opts,adminAuthorized:async()=>{throw Error('untrusted-detail')}}]){
 const r=await boardDiagnostic673(req(),{...config,fetcher:mock(200,{state:'ready',perThread:1000,nextThreads:true})});assert.equal(r.status,403);assert.match(r.headers.get('cache-control'),/no-store/);assert.doesNotMatch(await r.text(),/専用Secretの設定要件|untrusted-detail/);
}
assert.equal(calls,0);
assert.equal((await boardDiagnostic673(req('POST'),{...opts,fetcher:mock(200,{})})).status,405);assert.equal(calls,0);
for(const [over,expected] of [[{BOARD_ENABLED:'0'},'Worker公開設定'],[{BOARD_HOME_LINK_SECRET:undefined},'専用Secretの登録'],[{BOARD_HOME_LINK_SECRET:env.KICK_ADMIN_PASSWORD},'専用Secretの登録']]){
 const r=await boardDiagnostic673(req(),{...opts,env:{...env,...over},fetcher:mock(200,{})});assert.equal(r.status,200);assert.match(await r.text(),new RegExp(expected));}
assert.equal(calls,0);
for(const [status,body,expected] of [[200,{state:'ready',perThread:1000,nextThreads:true},'利用可能'],[200,{state:'ready',perThread:500,nextThreads:false},'1000レス・次スレ対応未確認'],[401,{error:'untrusted-detail'},'署名付き確認を自宅側が拒否'],[403,{error:'untrusted-detail'},'署名付き確認を自宅側が拒否'],[404,{},'1000レス・次スレ対応未確認'],[405,{},'1000レス・次スレ対応未確認'],[503,{error:'untrusted-detail'},'サービス利用不可'],[429,{error:'untrusted-detail'},'混雑'],[500,{error:'untrusted-detail'},'サーバーエラー'],[400,{error:'untrusted-detail'},'要求を拒否']]){
 const r=await boardDiagnostic673(req(),{...opts,fetcher:mock(status,body)}),html=await r.text();assert.equal(r.status,200);assert.match(html,new RegExp(expected));assert.doesNotMatch(html,/untrusted-detail|fixture-home|fixture-only|x-board-signature|\/api\/internal\/board-v1/);assert.match(r.headers.get('cache-control'),/no-store/);
}
const fail=await boardDiagnostic673(req(),{...opts,fetcher:async()=>{throw Error('untrusted-detail')}});assert.match(await fail.text(),/通信失敗/);
const pub=await boardDeployment643(new Request('https://fixture.test/api/board/health'),{...opts,fetcher:mock(403,{error:'untrusted-detail'})});assert.equal(pub.status,503);assert.doesNotMatch(await pub.text(),/untrusted-detail|署名付き確認/);
const timedOut=await boardDiagnostic673(req(),{...opts,fetcher:async()=>{throw new DOMException('untrusted-detail','TimeoutError')}});assert.match(await timedOut.text(),/最大12秒/);
const malformed=await boardDiagnostic673(req(),{...opts,fetcher:async()=>new Response('untrusted-detail',{status:200})});const malformedHtml=await malformed.text();assert.match(malformedHtml,/応答形式または受信が不正/);assert.doesNotMatch(malformedHtml,/untrusted-detail/);
// Instrument the actual timeout call, without waiting or writing to any server.
const {boardApi600}=await import('../rankings/board-relay-600.mjs');
const originalTimeout=AbortSignal.timeout,timeouts=[],actions=[];
AbortSignal.timeout=ms=>{timeouts.push(ms);return new AbortController().signal;};
try{
 const config={enabled:true,secret:env.BOARD_HOME_LINK_SECRET,homeOrigin:opts.homeOrigin,fetcher:async(_u,o)=>{actions.push(JSON.parse(o.body).action);return Response.json({state:'ready',perThread:1000,nextThreads:true});}};
 assert.equal((await boardApi600(new Request('https://fixture.test/api/board/health'),config)).status,200);
 assert.equal((await boardApi600(new Request('https://fixture.test/api/board/list'),config)).status,200);
 assert.deepEqual(timeouts,[12000,5000]);assert.deepEqual(actions,['health','list']);
}finally{AbortSignal.timeout=originalTimeout;}
// Simulate the old Workers runtime which rejects redirect:'error' before any network I/O.
let legacyCalls=0;
const oldWorkerFetch=async(target,options)=>{
 if(options.redirect==='error')throw TypeError('unsupported redirect mode');
 assert.equal(options.redirect,'manual');assert.equal(target,opts.homeOrigin+'/api/internal/board-v1');legacyCalls++;
 return Response.json({state:'ready',perThread:1000,nextThreads:true});
};
const readyOnOldWorker=await boardDiagnostic673(req(),{...opts,fetcher:oldWorkerFetch});assert.match(await readyOnOldWorker.text(),/利用可能/);assert.equal(legacyCalls,1);
const boardReady=await boardDeployment643(new Request('https://fixture.test/api/board/health'),{...opts,fetcher:oldWorkerFetch});assert.equal(boardReady.status,200);assert.equal(legacyCalls,2);
for(const status of [301,302,303,304,307,308]){
 let attempts=0,canceled=0;
 const redirect=async(target,options)=>{attempts++;assert.equal(options.redirect,'manual');assert.equal(target,opts.homeOrigin+'/api/internal/board-v1');
 const body=status===304?null:new ReadableStream({cancel(){canceled++;}});
 return new Response(body,{status,headers:{location:'https://untrusted-detail.invalid/another'}});};
 const diag=await boardDiagnostic673(req(),{...opts,fetcher:redirect});const text=await diag.text();assert.match(text,/転送応答を拒否/);assert.doesNotMatch(text,/untrusted-detail/);
 assert.equal(attempts,1);assert.equal(canceled,status===304?0:1);
 const publicHealth=await boardDeployment643(new Request('https://fixture.test/api/board/health'),{...opts,fetcher:redirect});assert.equal(publicHealth.status,503);assert.equal(attempts,2);
}
const worker=fs.readFileSync('worker.js','utf8');assert.match(worker,/if\(url\.pathname==="\/admin\/board-check"\)return boardDiagnostic673\(request,\{env,homeOrigin:HOME_RANKING_ORIGIN,adminReady:adminSecretReady\(env.KICK_ADMIN_PASSWORD\),adminAuthorized:\(\)=>kickAdminAuthorized\(request,env\)\}\)/);assert.match(worker,/href="\/admin\/board-check">掲示板の接続を診断する/);
console.log('Board diagnostics: authentication, read-only signed health, fixed categories, public generic and no disclosure PASS');
