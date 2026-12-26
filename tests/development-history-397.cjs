'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {render,japaneseSubject415}=require('../tools/build-development-history.cjs');
const html=fs.readFileSync('rankings/v23.html','utf8');
const manifest=JSON.parse(fs.readFileSync('live-ranking-updates/manifest.json','utf8'));
assert.match(html,/id="developmentHistory397"/);
assert.match(html,/PR #396<\/a><span>つりっくま12\/25/);
assert.match(html,/PR #395<\/a><span>公式イベント・累計支援ランキング/);
for(let version=194;version<=220;version++)assert.ok(html.includes('自宅版 v0.5.'+version+'</b>'),'missing release '+version);
const sha='a'.repeat(40),old='28cd5baa0bff8981d677adb2f83f3029fa953fb8';
const log=sha+'\t2026-12-26T09:30:00Z\t改善 <script> (#397)\n'+old+'\t2026-12-26T08:46:46Z\tDuplicate\n'+sha+'\t2026-12-26T09:30:00Z\tDuplicate';
assert.equal(japaneseSubject415('Accelerate listener gift ranking and retain verified gift authors (#414)','414'),'リスナーギフトランキングの更新短縮・公式確認済み制作者名を追加');
assert.match(japaneseSubject415('Future unknown fix (#999)','999'),/詳細はPRを参照/);
const built=render(html,log+'\n'+'b'.repeat(40)+'\t2026-12-26T09:30:00Z\tAccelerate listener gift ranking and retain verified gift authors (#414)','0.5.221');
assert.match(built,/2026\/12\/26 18:30/);
assert.match(built,/改善 &lt;script&gt;/);
assert.match(built,/id="developmentStable397">v0\.5\.221/);
assert.equal(built.split('data-development-sha="'+sha+'"').length,2);
assert.equal(built.split('data-development-sha="'+old+'"').length,2);
assert.match(built,/リスナーギフトランキングの更新短縮/);assert.doesNotMatch(built,/Accelerate listener gift ranking/);assert.equal(render(built,log+'\n'+'b'.repeat(40)+'\t2026-12-26T09:30:00Z\tAccelerate listener gift ranking and retain verified gift authors (#414)','0.5.221'),built);
assert.match(render(html,'',manifest.version),/PR #396/);
assert.match(fs.readFileSync('wrangler.jsonc','utf8'),/node tools\/build-development-history.cjs/);
console.log('Development history: 27 stable versions, static archive, current manifest, JST, recent commits, deduplication, and escaping OK');

// A real depth-one checkout (as used by production) has to reach the archived
// commit. Verify more than 100 revisions, including the >128 deepening fallback.
const {collectHistory401}=require('../tools/build-development-history.cjs');
const os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'development-history-401-'));
const source=path.join(dir,'source'),shallow=path.join(dir,'shallow');
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
try{
 fs.mkdirSync(source);git(source,'init','--quiet');git(source,'config','user.email','test@example.invalid');git(source,'config','user.name','History fixture');git(source,'config','commit.gpgsign','false');
 fs.mkdirSync(path.join(source,'rankings'));const record=path.join(source,'rankings','fixture.txt');
 const commit=i=>{fs.writeFileSync(record,String(i));git(source,'add','rankings/fixture.txt');git(source,'commit','-qm','履歴 '+i);return git(source,'rev-parse','HEAD');};
 const boundary=commit(0),oldest=commit(1);let latest;
 for(let i=2;i<=135;i++)latest=commit(i);
 git(dir,'clone','--quiet','--depth=1',pathToFileURL(source).href,shallow);
 assert.equal(git(shallow,'rev-parse','--is-shallow-repository'),'true');
 const history=collectHistory401(shallow,boundary,pathToFileURL(source).href);
 assert.equal(history.complete,true,'shallow deployment must recover the exact archive boundary');
 const records=history.log.trim().split('\n');
 assert.equal(records.length,135,'no latest-100 truncation');
 assert.ok(records[0].startsWith(latest+'\t'));
 assert.ok(records.at(-1).startsWith(oldest+'\t'));
 assert.equal(git(shallow,'rev-parse','HEAD'),latest,'must not change deployed revision');
 const all=render(html,history.log,manifest.version,history.complete);
 assert.ok(all.includes('data-development-sha="'+oldest+'"'));
 assert.ok(all.includes('data-development-sha="'+latest+'"'));
 assert.match(all,/id="developmentCoverage401" class="muted" hidden/);
 assert.match(render(html,'',manifest.version,false),/id="developmentCoverage401" class="muted">一部のGit履歴を取得できませんでした/);
 for(const pr of [398,399,400])assert.ok(all.includes('/pull/'+pr+'"'),'missing archived live update '+pr);
 console.log('Depth-one checkout: exact boundary, 135 generated commits, oldest/latest retained, partial fallback notice and prior PRs PASS');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
