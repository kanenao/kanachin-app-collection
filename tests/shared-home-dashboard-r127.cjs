const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const w=fs.readFileSync("worker.js","utf8"),h=fs.readFileSync("rankings/index.html","utf8");
const homeHtml=fs.readFileSync("index.html","utf8");
const {rankingPageResponse:f,homePageResponse:homeResponse,revision}=new Function("rankingPageHtml","homePageHtml",w.slice(w.indexOf("const sharedDashboardShell127="),w.indexOf("function adminRouteTarget("))+";return {rankingPageResponse,homePageResponse,revision:SITE_REVISION}")(h,homeHtml);
assert.match(revision,/^\d{4}\.\d{2}\.\d{2}-r\d+$/);
assert.ok(w.includes("revision:SITE_REVISION"));
assert.ok(w.includes('if(url.pathname==="/"||url.pathname==="/index.html")return homePageResponse(request);'));
assert.ok(homeHtml.includes("更新番号 __SITE_REVISION__"));
assert.ok(h.includes("更新番号 __SITE_REVISION__"));
const origin="https://kanachin-app-collection.kanenao0224.workers.dev",home="https://kane-nao.tail7d733c.ts.net";
(async()=>{
 for(const path of ["/","/index.html"]){const root=homeResponse(new Request(origin+path));const body=await root.text();assert.equal(root.status,200);assert.ok(body.includes("更新番号 "+revision));assert.ok(!body.includes("__SITE_REVISION__"));assert.equal(root.headers.get("x-site-revision"),revision);assert.match(root.headers.get("cache-control"),/no-store/);}
 assert.equal(await homeResponse(new Request(origin+"/",{method:"HEAD"})).text(),"");assert.equal(homeResponse(new Request(origin+"/",{method:"POST"})).status,405);
 const standby=f(new Request(origin+"/api/ranking-page?view=standby"));const standbyHtml=await standby.text();assert.equal(standby.headers.get("x-ranking-page-revision"),revision);assert.ok(standbyHtml.includes("更新番号 "+revision));assert.ok(standbyHtml.includes('const rankingRevision="'+revision+'"'));assert.ok(!standbyHtml.includes("__SITE_REVISION__"));
 console.log("r131 home, ranking and health revision consistency passed");
 const unified=f(new Request(origin+"/api/ranking-page"));const unifiedHtml=await unified.text();assert.equal(unifiedHtml,standbyHtml,"same renderer for home and standby data");assert.ok(unifiedHtml.includes("/api/home-ranking-data"));assert.ok(unifiedHtml.includes("function checkEnhanced"));assert.ok(unifiedHtml.includes("gift-scroll-fix297"));assert.ok(unifiedHtml.includes("rank-four-modes292"));assert.ok(unifiedHtml.includes("function renderKickRevenue295"));assert.ok(!unified.headers.get("content-security-policy")?.includes("frame-src"));
 const r=f(new Request(origin+"/api/ranking-page?view=home"));const html=await r.text();assert.equal(r.status,200);assert.ok(r.headers.get("content-security-policy").includes("frame-src 'self' "+home));assert.ok(html.includes("/dashboard?embed=1"));assert.ok((await f(new Request(origin+"/api/ranking-page?view=standby")).text()).includes("ranking-title"));assert.ok((await f(new Request(origin+"/embed/rankings")).text()).includes("ranking-title"));assert.equal((await f(new Request(origin+"/api/ranking-page",{method:"HEAD"})).text()),"");assert.equal(f(new Request(origin+"/api/ranking-page",{method:"POST"})).status,405);
 let now=100000,handler,tick,frames=[];const status={hidden:false,className:""},message={textContent:""},screen={append(x){frames.push(x);}},document={hidden:false,getElementById(id){return {status,message,screen}[id];},createElement(){return {style:{},contentWindow:{},setAttribute(k,v){this[k]=v;},remove(){frames=frames.filter(x=>x!==this);}};},addEventListener(){}};
 vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document,window:{addEventListener:(k,fn)=>{handler=fn;}},Date:{now:()=>now},setInterval:fn=>{tick=fn;},fetch:async()=>({ok:true,json:async()=>({status:"online"})}),AbortSignal});
 assert.equal(frames.length,1);const first=frames[0];assert.equal(first.src,home+"/dashboard?embed=1");assert.equal(first.style.visibility,"hidden");assert.ok(first.sandbox.includes("allow-same-origin"));
 handler({origin:"https://example.com",source:first.contentWindow,data:{type:"kanachin-ranking-ready"}});assert.equal(first.style.visibility,"hidden");
 handler({origin:home,source:{},data:{type:"kanachin-ranking-ready"}});assert.equal(first.style.visibility,"hidden");
 handler({origin:home,source:first.contentWindow,data:{type:"kanachin-ranking-ready"}});assert.equal(first.style.visibility,"visible");assert.equal(status.hidden,true);
 now+=35001;await tick();assert.equal(frames.length,1);assert.equal(frames[0].src,"/api/ranking-page?view=standby");assert.equal(status.hidden,false);
 now+=60001;await tick();assert.equal(frames.length,2);const second=frames[1];handler({origin:home,source:second.contentWindow,data:{type:"kanachin-ranking-ready"}});assert.equal(frames.length,1);assert.equal(frames[0],second);assert.equal(status.hidden,true);
 now+=35001;await tick();now+=60001;await tick();now+=18001;await tick();assert.equal(frames.length,1);assert.equal(frames[0].src,"/api/ranking-page?view=standby");
 console.log("r127 shared page routing, authenticated message origin, timeout and recovery passed");
})().catch(e=>{console.error(e);process.exitCode=1;});
