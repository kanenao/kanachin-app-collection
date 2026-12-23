import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {unifiedAdminPage322} from '../rankings/unified-admin.mjs';
const worker=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const rankingAdminHtml=readFileSync(new URL('../rankings/ranking-admin.html',import.meta.url),'utf8');
const origin='https://admin.test',password='test-admin-synthetic-secret';
export async function adminFixture322({homePrimary=true,rankingEnabled=true}={}){
 const start=worker.indexOf('function adminSessionParts('),end=worker.indexOf('async function kickConnectionStatus(',start);
 assert.ok(start>=0&&end>start);
 const sandbox={Request,Response,URL,URLSearchParams,crypto,TextEncoder,TextDecoder,Date,AbortSignal,unifiedAdminPage322,rankingAdminHtml,
  SITE_REVISION:"fixture",cloudflareOwnsKickWebhook:()=>!homePrimary,rankingAnalyticsEnv:async()=>({RANKING_ADMIN_ENABLED:rankingEnabled?'1':'0'}),caches:{default:{match:async()=>null,delete:async()=>{},put:async()=>{}}}};
 const [route,sign,authorized,respond]=vm.runInNewContext(worker.slice(start,end)+'\n[kickAdminRoute,adminSign,kickAdminAuthorized,adminResponse]',sandbox);
 const env={KICK_ADMIN_PASSWORD:password};
 const message=(Math.floor(Date.now()/1000)+3000)+'.'+'0'.repeat(32),cookie='__Host-kick_admin='+message+'.'+await sign(message,password);
 const request=(path,auth=true,method='GET',headers={})=>new Request(origin+path,{method,headers:{...(auth?{cookie}:{}),...headers}});
 // Execute exact /rankings/admin branch with the same existing session check.
 const branch=worker.slice(worker.indexOf(' if(url.pathname==="/rankings/admin"){'),worker.indexOf('\n',worker.indexOf(' if(url.pathname==="/rankings/admin"){')));
 const alias=new Function('kickAdminAuthorized','adminResponse','return async(request,env)=>{const url=new URL(request.url);'+branch+'}')(authorized,respond);
 return {route,request,env,alias,cookie,html:await(await route(request('/admin'),env,'/admin',{})).text()};
}
async function run(){
 const home=await adminFixture322();
 const {route,request,env,alias,html}=home;
 const anon=await route(request('/admin',false),env,'/admin',{});
 assert.equal(anon.status,200);assert.match(await anon.text(),/管理者ログイン/);
 assert.equal((await alias(request('/rankings/admin',false),env)).headers.get('location'),'/admin');
 assert.equal((await alias(request('/rankings/admin'),env)).headers.get('location'),'/admin#ranking');
 assert.equal((await alias(request('/rankings/admin',true,'HEAD'),env)).status,303);
 assert.equal((await alias(request('/rankings/admin',true,'POST'),env)).status,405);
 const protectedPage=await route(request('/admin'),env,'/admin',{});
 assert.match(protectedPage.headers.get('cache-control'),/no-store/);
 assert.equal(protectedPage.headers.get('x-frame-options'),'DENY');
 assert.match(protectedPage.headers.get('content-security-policy'),/form-action 'self'/);
 for(const id of ['admin-nav322','operations313','updates313','history','sources','budget-refresh','kick-api-check','kick-registered-rows'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 for(const href of ['/admin/live-reporter','/admin/ranking-health','/admin/error-log'])assert.ok(html.includes('href="'+href+'"'));
 assert.match(html,/action="\/admin\/logout"/);assert.match(html,/data-readonly="1"/);
 assert.ok(!html.includes('action="/admin/subscribe"')); // home-managed mode cannot edit cloud subscriptions
 assert.ok(!html.includes('既存管理画面（ログアウト）'));
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);
 const cloud=await adminFixture322({homePrimary:false});
 assert.match(cloud.html,/action="\/admin\/subscribe"/);assert.match(cloud.html,/fetch\("\/admin\/unsubscribe"/);assert.ok(!cloud.html.includes('data-readonly="1"'));
 const disabled=await adminFixture322({rankingEnabled:false});
 assert.match(disabled.html,/アクセス統計は現在無効/);assert.ok(!disabled.html.includes("fetch('/api/ranking-admin'"));assert.ok(disabled.html.includes('id="budget-refresh"'));
 const postAnon=await route(request('/admin/subscribe',false,'POST',{origin}),env,'/admin/subscribe',{});assert.equal(postAnon.status,403);
 console.log('Unified administrator routing: shared cookie, existing login and logout, private CSP, home read-only/CF controls, disabled metrics and legacy redirects passed.');
}
if(import.meta.url===new URL(process.argv[1],'file:').href)await run();
