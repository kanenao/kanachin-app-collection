import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COPYRIGHT_TEXT916,COPYRIGHT_FOOTER916,appendSiteCopyright916,eligibleCopyright916,withSiteCopyright916} from '../rankings/site-copyright-916.mjs';
import {buildStaticPortal907} from '../tools/build-static-portal-907.mjs';
const marker='id="kanachinCopyright916"';
const count=s=>s.split(marker).length-1;
const visible=s=>s.replace(/<[^>]+>/g,'').trim();
const response=()=>new Response('<!doctype html><html><body><main>ページ</main></body></html>',{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'",'x-site-revision':'fixture','content-length':'66','etag':'old'}});
assert.equal(visible(COPYRIGHT_FOOTER916),COPYRIGHT_TEXT916);
const html='<!doctype html><html><body><main>ページ</main></body></html>';
const injected=appendSiteCopyright916(html);
assert.equal(count(injected),1);assert.ok(injected.indexOf(marker)<injected.indexOf('</body>'));
assert.equal(appendSiteCopyright916(injected),injected);
assert.equal(appendSiteCopyright916('<main>準備中</main>').endsWith(COPYRIGHT_FOOTER916),true);
assert.equal(count(appendSiteCopyright916('<HTML><BODY>HTML</BODY></HTML>')),1);
for(const old of ['© 2026-2027 KANACHINLIVE AI RANKING. All rights reserved.','&copy; 2026-2027 <strong>KANACHINLIVE AI RANKING</strong>. All rights reserved.','<footer id="rankingCopyright915">© 2026-2027 <strong>KANACHINLIVE AI RANKING</strong>. All rights reserved.</footer>'])assert.equal(appendSiteCopyright916(old),old);
for(const origin of ['https://kanachin-app-collection.kanenao0224.workers.dev','https://kane-nao.tail7d733c.ts.net']){
 for(const path of ['/','/rankings/next','/rankings/next?lite=1','/rankings/next/niconico','/rankings/next/kick','/rankings/next/combined','/rankings/creator','/rankings/nico-gift-encyclopedia?summon-ranking=1','/rankings/thumb-history','/rankings/kick-program-archive','/KANACHINTV','/KANACHINTV/multi','/KANACHINTV/creator/kick/example','/rankings/kick-walking-2026','/rankings/board','/rankings/board/admin','/admin','/admin/board-check']){
  const r=await withSiteCopyright916(new Request(origin+path),response());const body=await r.text();assert.equal(count(body),1,path);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('x-site-revision'),'fixture');assert.match(r.headers.get('content-security-policy'),/default-src/);assert.equal(r.headers.get('content-length'),null);assert.equal(r.headers.get('etag'),null);
 }
 for(const path of ['/api/rankings/nico','/api/ranking-page','/assets/test.html','/rankings/next?embed=1','/KANACHINTV?view=embed']){const r=response();assert.equal(await withSiteCopyright916(new Request(origin+path),r),r,path);}
 const framed=response();assert.equal(await withSiteCopyright916(new Request(origin+'/KANACHINTV',{headers:{'sec-fetch-dest':'iframe'}}),framed),framed);
 const head=response();assert.equal(await withSiteCopyright916(new Request(origin+'/rankings/next',{method:'HEAD'}),head),head);
 for(const type of ['application/json','application/javascript','text/css','image/webp','text/plain','text/event-stream','application/x-ndjson','application/octet-stream']){const r=new Response('fixture',{headers:{'content-type':type}});assert.equal(await withSiteCopyright916(new Request(origin+'/test'),r),r,type);}
}
const prep=new Response('<main>準備中</main>',{status:503,headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}});
const prepResponse=await withSiteCopyright916(new Request('https://fixture.test/rankings/board'),prep);assert.equal(prepResponse.status,503);assert.equal(count(await prepResponse.text()),1);
const admin=new Response(html,{status:401,headers:[['content-type','text/html'],['set-cookie','first=one; Secure; HttpOnly'],['set-cookie','second=two; Secure; HttpOnly'],['x-robots-tag','noindex']]});
const adminResponse=await withSiteCopyright916(new Request('https://fixture.test/admin',{method:'POST'}),admin);assert.equal(adminResponse.status,401);assert.equal(adminResponse.headers.getSetCookie().length,2);assert.equal(adminResponse.headers.get('x-robots-tag'),'noindex');
const redirect=new Response(null,{status:302,headers:{location:'/other'}});assert.equal(await withSiteCopyright916(new Request('https://fixture.test/admin'),redirect),redirect);
const compressed=new Response('fixture',{headers:{'content-type':'text/html','content-encoding':'gzip'}});assert.equal(eligibleCopyright916(new Request('https://fixture.test/admin'),compressed),false);
const file=p=>readFileSync(p,'utf8');
const worker=file('worker.js');
assert.match(worker,/import \{withSiteCopyright916\} from '\.\/rankings\/site-copyright-916\.mjs'/);
assert.match(worker,/\}\)\(\);return withSiteCopyright916\(request,routed916\);/);
const config=JSON.parse(file('wrangler.jsonc'));
for(const p of ['/index.html','/server-status.html','/ranking-failover.html']){assert.ok(config.assets.run_worker_first.includes('!'+p),p);const body=file(p.slice(1));assert.equal(count(body),1,p);assert.ok(body.includes(COPYRIGHT_FOOTER916));}
assert.equal(count(buildStaticPortal907(file('index.html'),worker,Date.parse('2027-01-02T00:00:00+09:00'))),1);
assert.match(file('ranking-failover-sw.js'),/kanachin-ranking-failover-907-v2/);
const browserCases=['index.html','server-status.html','ranking-failover.html','rankings/v23.html','rankings/board-600.html','rankings/nico-gift-encyclopedia.html'];
if(process.env.RUN_BROWSER==='1'){
 const {chromium}=await import('playwright'),browser=await chromium.launch({headless:true});
 try{
  for(const width of [1480,390,320]){
   const context=await browser.newContext({viewport:{width,height:860},javaScriptEnabled:false});
   await context.route('**/*',r=>r.abort());
   const page=await context.newPage();
   for(const p of browserCases){
    const body=file(p),full=appendSiteCopyright916(body);await page.setContent(full,{waitUntil:'domcontentloaded'});
    const footer=page.locator('footer#kanachinCopyright916,footer#rankingCopyright915');assert.equal(await footer.count(),1,p);assert.equal(await footer.innerText(),COPYRIGHT_TEXT916,p);
    const box=await footer.boundingBox();assert.ok(box&&box.width>0&&box.width<=width+1,JSON.stringify({p,width,box}));assert.equal(await footer.evaluate(e=>getComputedStyle(e).position),'static');
    assert.ok(await footer.evaluate(e=>e.scrollWidth<=e.clientWidth+1),p);
   }
   await context.close();
  }
 }finally{await browser.close();}
}
console.log('site copyright route, duplicate, header, static build and responsive fixtures PASS');
