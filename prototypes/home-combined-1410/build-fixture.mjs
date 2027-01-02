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
integration=replace(integration,"const b=JSON.parse(raw);assert.equal(b.version,'1.4.6');let s=b.files['live-stats.cjs'];","const b=JSON.parse(raw);assert.equal(b.version,'1.4.7');b.version='1.4.10';for(const f of ['server.cjs','dashboard.html'])b.files[f]=b.files[f].replaceAll('1.4.7','1.4.10');let s=b.files['live-stats.cjs'];");
integration=replace(integration,"version:'1.4.6',codeDir:__dirname","version:'1.4.10',codeDir:__dirname");
integration=replace(integration," if(!committedWriter921()||process.env.RANKING_BOARD_ENABLED!=="," if(!committedWriter921()||[process.env.TV_CHAT_HOME_LINK_SECRET,process.env.TV_CHAT_SECRET,process.env.REPORTER_HOME_LINK_SECRET,process.env.KICK_CLIENT_SECRET,process.env.KICK_ADMIN_PASSWORD].includes(process.env.BOARD_HOME_LINK_SECRET)||process.env.BOARD_HOME_LINK_SECRET?.length>256||process.env.RANKING_BOARD_ENABLED!==");
const build=path.join(out,'build-runtime-1410.cjs');fs.writeFileSync(build,integration);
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
const data=zlib.brotliCompressSync(Buffer.from(JSON.stringify(a)),{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:7}}),addonHash=hash(data),filename='home-v23-1410-'+addonHash.slice(0,16)+'.br';
assert.ok(data.length<=2097152);
let relay=fs.readFileSync(path.join(fileDir,'image-relay.cjs'),'utf8');relay=replace(replace(replace(relay,hash(oldAddon),addonHash),'home-v23-147-bb1e01f2c1b07b10.br',filename),'home-v23-147-[a-f0-9]{16}','home-v23-1410-[a-f0-9]{16}');
fs.writeFileSync(path.join(fileDir,'image-relay.cjs'),relay);fs.writeFileSync(path.join(out,filename),data);
const bundle={...original147,version:'1.4.10',files:{}};
for(const [f,s] of Object.entries(original147.files)){
 const v=fs.readFileSync(path.join(fileDir,f),'utf8');assert.ok(Buffer.byteLength(v)<=524288,f);if(f.endsWith('.cjs'))new Function('require','module','exports','__dirname','__filename',v);
 if(!['server.cjs','dashboard.html','image-relay.cjs','live-stats.cjs'].includes(f))assert.equal(v,s,f);bundle.files[f]=v;
}
const stored=Buffer.from(JSON.stringify(bundle,null,2)+'\n');assert.ok(stored.length<=2097152);
fs.writeFileSync(path.join(out,'v1.4.10-isolated.json'),stored);
const manifest={schema:1,version:'1.4.10',filename,sha256:addonHash,bundleSHA256:hash(stored),release:false};
fs.writeFileSync(path.join(out,'fixture-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('ISOLATED ONLY v1.4.10',manifest.bundleSHA256,stored.length,filename,data.length);
