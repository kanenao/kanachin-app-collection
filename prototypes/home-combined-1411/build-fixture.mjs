import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import zlib from 'node:zlib';import {execFileSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]||'.'),inp=path.join(root,'inputs'),out=path.join(root,'out'),web=path.join(root,'web'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const pinned=JSON.parse(fs.readFileSync(path.join(inp,'manifest.json'),'utf8'));
for(const [file,v] of Object.entries(pinned)){const p=path.resolve(root,file);assert.ok(p.startsWith(root+path.sep));assert.equal(hash(fs.readFileSync(p)),v.sha256,file);}
const raw146=fs.readFileSync(path.join(inp,'v1.4.6.json')),raw147=fs.readFileSync(path.join(inp,'v1.4.7.json'));
assert.equal(hash(raw146),'e292f47bfe812993194908fa1e182345cc6f50d325c874c4219659410360dd06');
assert.equal(hash(raw147),'9a1532a96bdb5219e7e197af99fd2fdff9b68799d6c0f2278c143cee72b9bee7');
const original146=JSON.parse(raw146),original147=JSON.parse(raw147);assert.equal(original147.version,'1.4.7');assert.equal(original146.files['live-stats.cjs'],original147.files['live-stats.cjs']);
const stable=JSON.parse(fs.readFileSync(path.join(inp,'stable-manifest.json'),'utf8'));assert.equal(stable.version,'1.4.6');assert.equal(stable.sha256,hash(raw146));
const moduleDir=path.join(out,'modules'),fileDir=path.join(out,'core');
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(moduleDir,{recursive:true});
execFileSync(process.execPath,[path.join(inp,'build-isolated.cjs'),path.join(inp,'v1.4.6.json'),path.join(inp,'chat-fixture.cjs'),moduleDir],{stdio:'inherit'});
// Exact #920 source changes only its expected frozen base, candidate version,
// and board secret separation. Preserve the real protected initialization/IPC.
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'exact anchor '+a.slice(0,100));return s.replace(a,()=>b)};
let integration=fs.readFileSync(path.join(inp,'build-runtime-921.cjs'),'utf8');
integration=replace(integration,'e292f47bfe812993194908fa1e182345cc6f50d325c874c4219659410360dd06',hash(raw147));
integration=replace(integration,"const b=JSON.parse(raw);assert.equal(b.version,'1.4.6');let s=b.files['live-stats.cjs'];","const b=JSON.parse(raw);assert.equal(b.version,'1.4.7');b.version='1.4.11';for(const f of ['server.cjs','dashboard.html'])b.files[f]=b.files[f].replaceAll('1.4.7','1.4.11');let s=b.files['live-stats.cjs'];");
integration=replace(integration,"version:'1.4.6',codeDir:__dirname","version:'1.4.11',codeDir:__dirname");
integration=replace(integration," if(!committedWriter921()||process.env.RANKING_BOARD_ENABLED!=="," if(!committedWriter921()||[process.env.TV_CHAT_HOME_LINK_SECRET,process.env.TV_CHAT_SECRET,process.env.REPORTER_HOME_LINK_SECRET,process.env.KICK_CLIENT_SECRET,process.env.KICK_ADMIN_PASSWORD].includes(process.env.BOARD_HOME_LINK_SECRET)||process.env.BOARD_HOME_LINK_SECRET?.length>256||process.env.RANKING_BOARD_ENABLED!==");
const build=path.join(out,'build-runtime-1411.cjs');fs.writeFileSync(build,integration);
execFileSync(process.execPath,[build,path.join(inp,'v1.4.7.json'),path.join(moduleDir,'board-candidate.cjs'),path.join(moduleDir,'chat-candidate.cjs'),path.join(inp,'committed-gate-920.cjs'),fileDir],{stdio:'inherit'});
// Official Jan 2 twelve-member membership map only; old broadcaster records untouched.
const rosterHtml=fs.readFileSync(path.join(web,'rankings/v23.html'),'utf8'),roster=JSON.parse(rosterHtml.match(/const familiaRoster406=Object.freeze\((\{[^\n]+\})\);/)[1]);
assert.deepEqual(Object.keys(roster).sort(),['119219698','123514112','142531139','38207525','5426098','36591468','2214833','115929197','98454847','2633145','119467866','141891120'].sort());
assert.match(rosterHtml,/公式メンバー掲載・現アカウントID確認 2027\/01\/02/);
// Frozen read-only PC frontend: rebuild with the exact #917 Web dependency
// graph, preserving #921 adapter and old static badge assets. No real keys,
// Cloudflare bindings, or initialisation; protected Web features stay closed.
const oldAddon=fs.readFileSync(path.join(inp,'home-v23-147-bb1e01f2c1b07b10.br'));assert.equal(hash(oldAddon),'bb1e01f2c1b07b10aeddc28af206af7193c5168c7c91abeef6c82ee1323fa5b8');
const a=JSON.parse(zlib.brotliDecompressSync(oldAddon)),{buildSharedWorker902}=await import(pathToFileURL(path.join(web,'tools/home-web-905.mjs')).href);
assert.equal(a.schema,1);assert.match(a.adapter,/read-only home frontend/);
const source=fs.readFileSync(path.join(web,'worker.js'),'utf8');assert.match(source,/tv-shared-chat/);assert.match(source,/withSiteCopyright916/);
const wrangler=JSON.parse(fs.readFileSync(path.join(web,'wrangler.jsonc'),'utf8'));assert.ok(wrangler.assets.run_worker_first.includes('!/assets/tv-shared-chat-916.js'));assert.match(fs.readFileSync(path.join(web,'.assetsignore'),'utf8'),/tv-shared-chat-916\.js/);
a.worker=await buildSharedWorker902(web);
for(const marker of ['summonOfficialLink913','summonAuto914','rankingCopyright915','kanachinCopyright916','TV_SHARED_CHAT_ENABLED','autoPublishNewThreads','sharedChatBudgetReady924','TV_SHARED_CHAT_BUDGET_UNTIL'])assert.ok(a.worker.includes(marker),marker);
const data=zlib.brotliCompressSync(Buffer.from(JSON.stringify(a)),{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:7}}),addonHash=hash(data),filename='home-v23-1411-'+addonHash.slice(0,16)+'.br';
assert.ok(data.length<=2097152);
let relay=fs.readFileSync(path.join(fileDir,'image-relay.cjs'),'utf8');relay=replace(replace(replace(relay,hash(oldAddon),addonHash),'home-v23-147-bb1e01f2c1b07b10.br',filename),'home-v23-147-[a-f0-9]{16}','home-v23-1411-[a-f0-9]{16}');
// Home-only explicit portal: leave legacy root JSON route and public V23 HTML untouched.
assert.equal(rosterHtml.split('href="/" id="topPage308"').length,2);
relay=replace(relay,'return html.replace(', 'return html.replace(\'href="/" id="topPage308"\',\'href="/home" id="topPage308"\').replace(');
const routeAnchor=' return function managed(req,res,u){\n  if(!enabled())return false;';
const portalHtml="<!doctype html><html lang=\"ja\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>KANACHINLIVE AI RANKING｜自宅版トップ</title><style>body{font:16px/1.6 system-ui,-apple-system,\"Segoe UI\",sans-serif;color:#1b3047;background:#f3f7fb;margin:0}main{max-width:760px;margin:0 auto;padding:24px 16px}header{background:#fff;border:1px solid #cbdcee;border-radius:12px;padding:18px 20px}h1{font-size:clamp(20px,5vw,28px);margin:0 0 6px;color:#164c83}h2{font-size:18px;margin:24px 0 10px}.links{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}.links a{display:block;padding:13px;background:#fff;border:1px solid #cbdcee;border-radius:8px;color:#164c83;text-decoration:none;font-weight:700}.links a:focus,.links a:hover{border-color:#3378c2;outline-color:#3378c2}.links a.primary{background:#1a68ae;color:#fff;border-color:#1a68ae}small{display:block;line-height:1.5;font-weight:400;margin-top:4px}footer{margin-top:28px;text-align:center;color:#547087;font-size:12px}</style></head><body><main><header><h1>KANACHINLIVE AI RANKING</h1><p>自宅サーバー版トップページ</p><p>ランキングは自宅サーバーで表示し、視聴・掲示板は既存の公開サイトへ移動します。</p></header><h2>自宅サーバー</h2><nav class=\"links\" aria-label=\"自宅版\"><a class=\"primary\" href=\"/dashboard\">新ランキングへ<small>ニコニコ・Kick 最新ランキング</small></a><a href=\"/rankings/next/niconico\">ニコニコ生放送</a><a href=\"/rankings/next/kick\">Kick ランキング</a><a href=\"/rankings/creator-search\">配信者検索</a></nav><h2>公開サイトへのリンク</h2><nav class=\"links\" aria-label=\"公開サイト\"><a href=\"https://kanachin-app-collection.kanenao0224.workers.dev/KANACHINTV\">KANACHINTV<small>公開サイトへ</small></a><a href=\"https://kanachin-app-collection.kanenao0224.workers.dev/rankings/board\">かなちん掲示板<small>公開サイトへ</small></a><a href=\"https://kanachin-app-collection.kanenao0224.workers.dev/\">公開サイト トップ</a></nav><footer>© 2026-2027 KANACHINLIVE AI RANKING. All rights reserved.</footer></main></body></html>";
relay=replace(relay,routeAnchor,routeAnchor+"\n  if(u.pathname==='/home'){const method=req.method,headers={'cache-control':'no-store','x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer','content-security-policy':\"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'\"};if(!['GET','HEAD'].includes(method)){res.writeHead(405,{...headers,allow:'GET, HEAD','content-type':'text/plain; charset=utf-8'});res.end('Method not allowed');return true;}res.writeHead(200,{...headers,'content-type':'text/html; charset=utf-8'});res.end(method==='HEAD'?undefined:"+JSON.stringify(portalHtml)+");return true;}");
fs.writeFileSync(path.join(fileDir,'image-relay.cjs'),relay);fs.writeFileSync(path.join(out,filename),data);
const bundle={...original147,version:'1.4.11',files:{}};
for(const [f,s] of Object.entries(original147.files)){
 const v=fs.readFileSync(path.join(fileDir,f),'utf8');assert.ok(Buffer.byteLength(v)<=524288,f);if(f.endsWith('.cjs'))new Function('require','module','exports','__dirname','__filename',v);
 if(!['server.cjs','dashboard.html','image-relay.cjs','live-stats.cjs'].includes(f))assert.equal(v,s,f);bundle.files[f]=v;
}
const stored=Buffer.from(JSON.stringify(bundle,null,2)+'\n');assert.ok(stored.length<=2097152);
fs.writeFileSync(path.join(out,'v1.4.11-isolated.json'),stored);
const manifest={schema:1,version:'1.4.11',filename,sha256:addonHash,bundleSHA256:hash(stored),release:false};
fs.writeFileSync(path.join(out,'fixture-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('ISOLATED ONLY v1.4.11',manifest.bundleSHA256,stored.length,filename,data.length);
